import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';

const API=(import.meta.env.VITE_API_URL||'http://localhost:5000').replace(/\/$/,'');
const categories=[
  ['customer','Customers'],['plant','Plants'],['warehouse','Warehouses'],
  ['location','Locations'],['destination','Destinations'],['vehicleType','Vehicle types'],
  ['broker','Brokers'],['transporter','Transporters'],['route','Routes']
];
const empty={category:'destination',name:'',classification:'',aliases:'',active:true};
export default function TransportSetup(){
  const [items,setItems]=useState([]),[form,setForm]=useState(empty),[rules,setRules]=useState([]);
  const [rule,setRule]=useState({customer:'*',transactionType:'standard',billedAmountIncludesLrCharges:true,marginPercentBase:'billedAmount',marginMethod:'billedMinusHire'});
  const [error,setError]=useState(''),[notice,setNotice]=useState(''),[loading,setLoading]=useState(true);
  const user=useMemo(()=>{try{return JSON.parse(localStorage.getItem('user')||'null')}catch{return null}},[]);
  const admin=String(user?.role||'').toLowerCase()==='admin';
  const headers={Authorization:'Bearer '+localStorage.getItem('token')};
  const load=async()=>{setLoading(true);try{const [a,b]=await Promise.all([axios.get(API+'/api/setup?active=all',{headers}),axios.get(API+'/api/setup/formulas',{headers})]);setItems(a.data||[]);setRules(b.data||[])}catch(e){setError(e.response?.data?.message||'Unable to load setup data.')}finally{setLoading(false)}};
  useEffect(()=>{load()},[]);
  const saveMaster=async e=>{e.preventDefault();setError('');setNotice('');try{await axios.post(API+'/api/setup',{...form,aliases:form.aliases.split(',').map(x=>x.trim()).filter(Boolean)},{headers});setForm(empty);setNotice('Master data saved.');load()}catch(e){setError(e.response?.data?.message||'Unable to save master data.')}};
  const toggle=async item=>{try{await axios.patch(API+'/api/setup/'+item.id,{active:!item.active},{headers});load()}catch(e){setError(e.response?.data?.message||'Unable to update item.')}};
  const saveRule=async e=>{e.preventDefault();setError('');setNotice('');try{await axios.post(API+'/api/setup/formulas',rule,{headers});setNotice('Calculation rule saved.');load()}catch(e){setError(e.response?.data?.message||'Unable to save rule.')}};
  return <><Navbar/><main className="mx-auto max-w-7xl px-4 py-6 md:px-7">
    <header className="mb-6"><p className="text-xs font-bold uppercase tracking-widest text-blue-700">Administration · Value chain masters</p><h1 className="mt-1 text-3xl font-bold text-slate-900">Transport Setup</h1><p className="mt-1 text-sm text-slate-500">Manage plants, warehouses, destinations, customer names, fleet types, brokers and customer-specific calculations.</p></header>
    {(error||notice)&&<div role="status" className={'mb-4 rounded-lg border p-3 text-sm '+(error?'border-red-200 bg-red-50 text-red-700':'border-emerald-200 bg-emerald-50 text-emerald-800')}>{error||notice}</div>}
    <section className="mb-6 grid gap-5 xl:grid-cols-[360px_1fr]">
      <form onSubmit={saveMaster} className="h-fit rounded-xl border bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-bold">Add master item</h2>
        <label className="mb-1 block text-sm font-medium">Master type</label><select value={form.category} onChange={e=>setForm({...form,category:e.target.value})} className="mb-3 w-full rounded-lg border p-2">{categories.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
        <label className="mb-1 block text-sm font-medium">Name</label><input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="mb-3 w-full rounded-lg border p-2" placeholder="e.g. Supa / Chennai / 32 MXL"/>
        {['location','destination','plant','warehouse'].includes(form.category)&&<><label className="mb-1 block text-sm font-medium">Location classification</label><select value={form.classification} onChange={e=>setForm({...form,classification:e.target.value})} className="mb-3 w-full rounded-lg border p-2"><option value="">Select classification</option><option>Plant</option><option>Warehouse</option><option>Customer Destination</option><option>Supplier Location</option><option>Other</option></select></>}
        <label className="mb-1 block text-sm font-medium">Aliases (comma separated)</label><input value={form.aliases} onChange={e=>setForm({...form,aliases:e.target.value})} className="mb-4 w-full rounded-lg border p-2" placeholder="e.g. SHIRWAL, Shirwal MIDC"/>
        <button disabled={!admin} className="w-full rounded-lg bg-blue-700 px-4 py-2.5 font-semibold text-white disabled:bg-slate-400">{admin?'Save master item':'Admin access required'}</button>
      </form>
      <div className="rounded-xl border bg-white p-5 shadow-sm"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-bold">Master data directory</h2><p className="text-xs text-slate-500">Inactive records remain available for historical references but are excluded from dropdowns.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{items.length} items</span></div>
        {loading?<p className="py-8 text-center text-slate-400">Loading…</p>:<div className="max-h-[520px] overflow-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="sticky top-0 bg-slate-100 text-xs uppercase text-slate-500"><tr><th className="p-3">Type</th><th className="p-3">Name</th><th className="p-3">Classification / aliases</th><th className="p-3">Status</th><th className="p-3"></th></tr></thead><tbody>{items.map(item=><tr key={item.id} className="border-t"><td className="p-3 text-slate-500">{categories.find(x=>x[0]===item.category)?.[1]||item.category}</td><td className="p-3 font-semibold">{item.name}</td><td className="p-3 text-xs text-slate-500">{item.classification||'—'}{item.aliases?.length?' · '+item.aliases.join(', '):''}</td><td className="p-3">{item.active?'Active':'Inactive'}</td><td className="p-3"><button disabled={!admin} onClick={()=>toggle(item)} className="text-xs font-semibold text-blue-700 disabled:text-slate-400">{item.active?'Deactivate':'Activate'}</button></td></tr>)}</tbody></table></div>}
      </div>
    </section>
    <section className="rounded-xl border bg-white p-5 shadow-sm"><h2 className="text-lg font-bold">Customer-specific calculation rules</h2><p className="mb-4 text-sm text-slate-500">Workbook formulas differ between customer sheets. New transactions use the selected customer rule; historical imported values remain unchanged.</p>
      <form onSubmit={saveRule} className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <div><label className="mb-1 block text-xs font-semibold">Customer (* = default)</label><input value={rule.customer} onChange={e=>setRule({...rule,customer:e.target.value})} className="w-full rounded-lg border p-2"/></div>
        <div><label className="mb-1 block text-xs font-semibold">Transaction type</label><select value={rule.transactionType} onChange={e=>setRule({...rule,transactionType:e.target.value})} className="w-full rounded-lg border p-2"><option value="standard">Standard</option><option value="pithampur">Pithampur</option></select></div>
        <div><label className="mb-1 block text-xs font-semibold">Billed amount</label><select value={String(rule.billedAmountIncludesLrCharges)} onChange={e=>setRule({...rule,billedAmountIncludesLrCharges:e.target.value==='true'})} className="w-full rounded-lg border p-2"><option value="true">Freight + LR charges</option><option value="false">Freight only</option></select></div>
        <div><label className="mb-1 block text-xs font-semibold">Margin calculation</label><select value={rule.marginMethod} onChange={e=>setRule({...rule,marginMethod:e.target.value})} className="w-full rounded-lg border p-2"><option value="billedMinusHire">Billed amount − Lorry hire</option><option value="freightMinusHire">Freight − Lorry hire</option></select></div>
        <div><label className="mb-1 block text-xs font-semibold">M% denominator</label><select value={rule.marginPercentBase} onChange={e=>setRule({...rule,marginPercentBase:e.target.value})} className="w-full rounded-lg border p-2"><option value="billedAmount">Billed amount</option><option value="freight">Freight</option></select></div>
        <div className="md:col-span-2 xl:col-span-5"><button disabled={!admin} className="rounded-lg bg-slate-900 px-5 py-2.5 font-semibold text-white disabled:bg-slate-400">Save calculation rule</button></div>
      </form>
      <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-100 text-xs uppercase text-slate-500"><tr><th className="p-3">Customer</th><th className="p-3">Type</th><th className="p-3">Billed amount</th><th className="p-3">Margin</th><th className="p-3">M% base</th><th className="p-3">Status</th></tr></thead><tbody>{rules.map(x=><tr key={x.id} className="border-t"><td className="p-3 font-semibold">{x.customer}</td><td className="p-3">{x.transactionType}</td><td className="p-3">{x.billedAmountIncludesLrCharges?'Freight + LR':'Freight only'}</td><td className="p-3">{x.marginMethod==='freightMinusHire'?'Freight − Hire':'Billed − Hire'}</td><td className="p-3">{x.marginPercentBase}</td><td className="p-3">{x.active?'Active':'Inactive'}</td></tr>)}</tbody></table></div>
    </section>
  </main></>;
}
