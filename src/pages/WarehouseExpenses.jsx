import { useEffect, useState } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
const API=(import.meta.env.VITE_API_URL||'http://localhost:5000').replace(/\/$/,'');
const monthNow=new Date().toISOString().slice(0,7);
const blank=()=>({project:'',customer:'',location:'',expenseMonth:monthNow,category:'Rent',amount:'',remarks:''});
const money=v=>Number(v||0).toLocaleString('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
export default function WarehouseExpenses(){
 const [rows,setRows]=useState([]),[form,setForm]=useState(blank()),[month,setMonth]=useState(monthNow),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const headers={Authorization:'Bearer '+localStorage.getItem('token')};
 const load=()=>axios.get(API+'/api/warehouse-expenses',{headers,params:{month}}).then(r=>setRows(r.data||[])).catch(e=>setError(e.response?.data?.message||'Unable to load expenses.'));
 useEffect(()=>{load()},[month]);
 const total=rows.reduce((s,x)=>s+Number(x.amount||0),0);
 const save=async e=>{e.preventDefault();setError('');setNotice('');try{await axios.post(API+'/api/warehouse-expenses',form,{headers});setForm(blank());setNotice('Expense recorded.');load()}catch(e){setError(e.response?.data?.message||'Unable to save expense.')}};
 return <><Navbar/><main className="mx-auto max-w-7xl px-4 py-6 md:px-7"><header className="mb-6"><p className="text-xs font-bold uppercase tracking-widest text-blue-700">Operations cost control</p><h1 className="mt-1 text-3xl font-bold">Warehouse & In-Plant Expenses</h1><p className="mt-1 text-sm text-slate-500">Flexible replacement for the WH Vishal sheet: track costs by project, customer, location and month.</p></header>
 {(error||notice)&&<div className={'mb-4 rounded-lg border p-3 text-sm '+(error?'border-red-200 bg-red-50 text-red-700':'border-emerald-200 bg-emerald-50 text-emerald-700')}>{error||notice}</div>}
 <form onSubmit={save} className="mb-6 rounded-xl border bg-white p-5 shadow-sm"><h2 className="mb-4 font-bold">Record monthly expense</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[['project','Project / warehouse'],['customer','Customer'],['location','Location'],['expenseMonth','Expense month','month'],['category','Expense category'],['amount','Amount (₹)','number'],['remarks','Remarks']].map(([k,l,t='text'])=><label key={k} className="text-xs font-semibold text-slate-600">{l}<input required={['project','expenseMonth','category','amount'].includes(k)} type={t} step={t==='number'?'0.01':undefined} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})} className="mt-1 w-full rounded-lg border p-2 text-sm font-normal"/></label>)}</div><button className="mt-4 rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white">Save expense</button></form>
 <section className="overflow-hidden rounded-xl border bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"><div><h2 className="font-bold">Monthly expense register</h2><p className="text-xs text-slate-500">{rows.length} items · total {money(total)}</p></div><input type="month" value={month} onChange={e=>setMonth(e.target.value)} className="rounded-lg border p-2 text-sm"/></div><div className="overflow-x-auto"><table className="w-full min-w-[750px] text-left text-sm"><thead className="bg-slate-100 text-xs uppercase text-slate-500"><tr>{['Project','Customer','Location','Month','Category','Amount','Remarks'].map(x=><th key={x} className="p-3">{x}</th>)}</tr></thead><tbody>{rows.map(x=><tr key={x.id} className="border-t"><td className="p-3 font-semibold">{x.project}</td><td className="p-3">{x.customer||'—'}</td><td className="p-3">{x.location||'—'}</td><td className="p-3">{x.expenseMonth}</td><td className="p-3">{x.category}</td><td className="p-3 font-semibold">{money(x.amount)}</td><td className="p-3">{x.remarks||'—'}</td></tr>)}</tbody></table></div></section>
 </main></>;
}
