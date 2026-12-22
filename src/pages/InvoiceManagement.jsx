import { useEffect, useMemo, useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Navbar from '../components/Navbar';
import { api, errorText } from '../services/client';

const today = () => new Date().toISOString().slice(0,10);
const money = value => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(Number(value)||0);
const num = value => Number(value)||0;
const templates = [
  ['kdrive-trip','Kdrive · Individual trip'],
  ['sujan-monthly','Sujan · Monthly consolidated'],
  ['sswl','SSWL · Transport + unloading'],
  ['warehouse','Warehouse · Quantity based'],
  ['standard','Standard tax invoice']
];
const amountWords = value => {
  const n=Math.round(Number(value)||0);
  if(!n)return 'Rupees Zero Only';
  const ones=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const tens=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const under=x=>x<20?ones[x]:tens[Math.floor(x/10)]+(x%10?' '+ones[x%10]:'');
  const chunk=x=>{let s='';if(x>=100){s+=ones[Math.floor(x/100)]+' Hundred ';x%=100;}return s+under(x);};
  let x=n, parts=[];
  for(const [base,label] of [[10000000,'Crore'],[100000,'Lakh'],[1000,'Thousand'],[1,'']]){const q=Math.floor(x/base);if(q){parts.push(chunk(q)+(label?' '+label:''));x%=base;}}
  return 'Rupees '+parts.join(' ')+' Only';
};
async function logoData() {
  const response=await fetch('/unostarlogo.png'); const blob=await response.blob();
  return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});
}

export default function InvoiceManagement(){
  const [invoices,setInvoices]=useState([]),[entries,setEntries]=useState([]),[selected,setSelected]=useState([]);
  const [customer,setCustomer]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState('');
  const [draft,setDraft]=useState(null),[invoiceNo,setInvoiceNo]=useState('');
  const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const refresh=async()=>{
    setLoading(true);setError('');
    try{const [a,b]=await Promise.all([api.get('/invoices'),api.get('/invoices/source-entries')]);setInvoices(a.data||[]);setEntries(b.data||[]);}
    catch(e){setError(errorText(e));}finally{setLoading(false);}
  };
  useEffect(()=>{refresh();},[]);
  const customers=useMemo(()=>[...new Set(entries.map(x=>x.customer).filter(Boolean))].sort(),[entries]);
  const filtered=useMemo(()=>entries.filter(x=>(!customer||x.customer===customer)&&(!from||x.date>=from)&&(!to||x.date<=to)),[entries,customer,from,to]);
  const totals=useMemo(()=>{
    const taxable=draft?.taxableOverride!==null&&draft?.taxableOverride!==undefined&&draft?.taxableOverride!==''?num(draft.taxableOverride):(draft?.lineItems||[]).reduce((s,x)=>s+num(x.taxableValue),0);
    const rate=num(draft?.taxRate??18),igst=draft?.taxMode==='IGST';
    const cgst=igst?0:Math.round(taxable*rate/200*100)/100,sgst=cgst,ig=igst?Math.round(taxable*rate*100)/10000:0;
    return {taxable,cgst,sgst,igst:ig,total:taxable+cgst+sgst+ig};
  },[draft]);
  const update=(key,value)=>setDraft(current=>({...current,[key]:value}));
  const updateLine=(index,key,value)=>setDraft(current=>({...current,lineItems:current.lineItems.map((line,i)=>i===index?{...line,[key]:value,...(key==='quantity'||key==='rate'?{taxableValue:Math.round((key==='quantity'?num(value):num(line.quantity))*(key==='rate'?num(value):num(line.rate))*100)/100}:{})}:line)}));
  const createDraft=async()=>{
    setSaving(true);setError('');setNotice('');
    try{
      const ids=selected.map(Number);
      const {data}=await api.post('/invoices/drafts',{entryIds:ids,invoiceDate:today(),periodFrom:from||null,periodTo:to||null,taxMode:'CGST_SGST',taxRate:18});
      setDraft(data);setInvoiceNo('');setSelected([]);setNotice('Draft created. Complete the customer and supplier invoice details before finalising.');
      await refresh();
    }catch(e){setError(errorText(e));}finally{setSaving(false);}
  };
  const createManualDraft=async()=>{
    const name=window.prompt('Enter the customer name for this manual / warehouse invoice:');
    if(!name?.trim())return;
    setSaving(true);setError('');setNotice('');
    try{
      const {data}=await api.post('/invoices/manual-drafts',{customer:name.trim(),invoiceDate:today(),billFormat:'warehouse',taxMode:'CGST_SGST',taxRate:18,lineItems:[{description:'Warehouse operation charges',hsnSac:'996511',quantity:1,rate:0,taxableValue:0}]});
      setDraft(data);setInvoiceNo('');setNotice('Manual invoice draft created. Enter the warehouse quantity, rate and customer details.');
      await refresh();
    }catch(e){setError(errorText(e));}finally{setSaving(false);}
  };
  const saveDraft=async()=>{
    if(!draft)return;setSaving(true);setError('');setNotice('');
    try{
      const payload={};
      ['invoiceDate','dueDate','periodFrom','periodTo','placeOfSupply','customerGstin','customerAddress','shipTo','supplierName','supplierGstin','supplierAddress','supplierPan','bankDetails','hsnSac','amountInWords','remarks','billFormat','taxMode','taxRate','taxableOverride','lineItems'].forEach(k=>payload[k]=draft[k]??null);
      const {data}=await api.patch('/invoices/'+draft.id,payload);setDraft(data);setNotice('Draft saved.');await refresh();
    }catch(e){setError(errorText(e));}finally{setSaving(false);}
  };
  const finalise=async()=>{
    if(!draft)return;
    if(!window.confirm('Finalise this invoice? Its linked transport entries will be locked against another invoice.'))return;
    setSaving(true);setError('');setNotice('');
    try{const {data}=await api.post('/invoices/'+draft.id+'/finalise',{invoiceNo});setDraft(data);setNotice('Invoice finalised successfully.');await refresh();}
    catch(e){setError(errorText(e));}finally{setSaving(false);}
  };
  const downloadXlsx=async invoice=>{
    try{const {data}=await api.get('/invoices/'+invoice.id+'/export.xlsx',{responseType:'blob'});const url=URL.createObjectURL(data);const a=document.createElement('a');a.href=url;a.download='Invoice-'+(invoice.invoiceNo||invoice.id)+'.xlsx';a.click();URL.revokeObjectURL(url);}
    catch(e){setError(errorText(e));}
  };
  const downloadPdf=async invoice=>{
    try{
      const doc=new jsPDF({unit:'mm',format:'a4'}), logo=await logoData();
      doc.addImage(logo,'PNG',14,9,48,11);
      doc.setFont('helvetica','bold');doc.setFontSize(15);doc.text(invoice.supplierName||'UNOSTAR VALUE CHAIN',68,16);
      doc.setFontSize(12);doc.text('TAX INVOICE',105,29,{align:'center'});
      doc.setFont('helvetica','normal');doc.setFontSize(9);
      doc.text('Invoice No.: '+(invoice.invoiceNo||'DRAFT'),14,39);doc.text('Invoice Date: '+(invoice.invoiceDate||''),125,39);
      doc.text('Bill To: '+(invoice.customer||''),14,47);doc.text('Due Date: '+(invoice.dueDate||'-'),125,47);
      doc.text('GSTIN: '+(invoice.customerGstin||'-'),14,54);doc.text('Place of Supply: '+(invoice.placeOfSupply||'-'),125,54);
      const address=doc.splitTextToSize('Billing Address: '+(invoice.customerAddress||'-'),85);
      doc.text(address,14,61);doc.text(doc.splitTextToSize('Ship To: '+(invoice.shipTo||'-'),85),110,61);
      const startY=61+Math.max(address.length,2)*4;
      autoTable(doc,{startY:startY+4,head:[['Description / LR details','HSN/SAC','Qty','Rate (₹)','Taxable (₹)']],body:(invoice.lineItems||[]).map(x=>[x.description,x.hsnSac||invoice.hsnSac,x.quantity,money(x.rate),money(x.taxableValue)]),styles:{fontSize:8,cellPadding:2},headStyles:{fillColor:[23,54,93]},columnStyles:{0:{cellWidth:76}}});
      let y=doc.lastAutoTable.finalY+8;const taxMode=invoice.taxMode||'CGST_SGST';
      const rows=[['Taxable Value',money(invoice.taxableValue)]];
      if(taxMode==='IGST')rows.push(['IGST '+invoice.taxRate+'%',money(invoice.igstAmount)]);else rows.push(['CGST '+num(invoice.taxRate)/2+'%',money(invoice.cgstAmount)],['SGST '+num(invoice.taxRate)/2+'%',money(invoice.sgstAmount)]);
      rows.push(['Invoice Total',money(invoice.totalAmount)]);
      autoTable(doc,{startY:y,body:rows,theme:'plain',styles:{fontSize:9,cellPadding:1.8},columnStyles:{0:{cellWidth:45,fontStyle:'bold'},1:{halign:'right',cellWidth:40}},margin:{left:110,right:14}});
      y=doc.lastAutoTable.finalY+7;
      doc.setFont('helvetica','bold');doc.text('Amount in words',14,y);doc.setFont('helvetica','normal');doc.text(doc.splitTextToSize(invoice.amountInWords||amountWords(invoice.totalAmount),175),14,y+5);
      y+=14;doc.setFont('helvetica','bold');doc.text('Bank Details',14,y);doc.setFont('helvetica','normal');doc.text(doc.splitTextToSize(invoice.bankDetails||'-',175),14,y+5);
      y+=14;doc.setFont('helvetica','bold');doc.text('Remarks',14,y);doc.setFont('helvetica','normal');doc.text(doc.splitTextToSize(invoice.remarks||'-',175),14,y+5);
      doc.setFont('helvetica','normal');doc.text('For '+(invoice.supplierName||'UNOSTAR VALUE CHAIN'),140,270);doc.text('Authorised Signatory',140,282);
      doc.save('Invoice-'+(invoice.invoiceNo||invoice.id)+'.pdf');
    }catch(e){setError('PDF export failed: '+e.message);}
  };
  return <div className="min-h-screen bg-slate-50"><Navbar/><main className="mx-auto max-w-[1500px] space-y-5 p-4 md:p-7">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-blue-700">Billing workspace</p><h1 className="text-3xl font-bold text-slate-900">Invoice Management</h1><p className="mt-1 text-sm text-slate-500">Create Unostar tax invoices from approved transport entries and export Excel or PDF.</p></div><img src="/unostarlogo.png" alt="Unostar" className="h-12 w-auto max-w-52 object-contain"/></header>
    {error&&<div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {notice&&<div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-bold text-slate-900">Create invoice from approved trips</h2><p className="text-xs text-slate-500">Only CMD-approved entries that have not already been invoiced are listed.</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{filtered.length} available</span></div>
      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        <label className="text-xs font-semibold text-slate-600">Customer<select value={customer} onChange={e=>setCustomer(e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"><option value="">All customers</option>{customers.map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">From date<input type="date" value={from} onChange={e=>setFrom(e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"/></label>
        <label className="text-xs font-semibold text-slate-600">To date<input type="date" value={to} onChange={e=>setTo(e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"/></label>
        <div className="flex items-end"><button disabled={!selected.length||saving} onClick={createDraft} className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-40">{saving?'Creating…':'Create draft ('+selected.length+')'}</button><button disabled={saving} onClick={createManualDraft} className="ml-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto">Manual / warehouse invoice</button></div>
      </div>
      <div className="max-h-80 overflow-auto rounded-lg border border-slate-200"><table className="w-full min-w-[850px] text-left text-sm"><thead className="sticky top-0 bg-slate-100 text-xs uppercase text-slate-500"><tr><th className="p-2"><input type="checkbox" checked={filtered.length>0&&filtered.every(x=>selected.includes(x.id))} onChange={e=>setSelected(e.target.checked?filtered.map(x=>x.id):[])}/></th>{['LR / Date','Customer','Vehicle','Route','Freight','LR charges','Total'].map(x=><th key={x} className="p-2">{x}</th>)}</tr></thead><tbody>{filtered.map(x=><tr key={x.id} className="border-t border-slate-100"><td className="p-2"><input type="checkbox" checked={selected.includes(x.id)} onChange={e=>setSelected(s=>e.target.checked?[...s,x.id]:s.filter(id=>id!==x.id))}/></td><td className="p-2 font-medium">{x.lrNo}<div className="text-xs text-slate-500">{x.date}</div></td><td className="p-2">{x.customer}</td><td className="p-2">{x.vehicleNo}<div className="text-xs text-slate-500">{x.vehicleType}</div></td><td className="p-2">{x.origin} → {x.destination}</td><td className="p-2 text-right">{money(x.freight??x.freightRate)}</td><td className="p-2 text-right">{money(x.lrCharges)}</td><td className="p-2 text-right font-semibold">{money(num(x.freight??x.freightRate)+num(x.lrCharges))}</td></tr>)}{!filtered.length&&<tr><td colSpan="8" className="p-8 text-center text-slate-500">No approved unbilled entries match these filters.</td></tr>}</tbody></table></div>
    </section>
    {draft&&<section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-bold uppercase tracking-widest text-blue-700">Invoice draft #{draft.id}</p><h2 className="text-xl font-bold text-slate-900">{draft.customer}</h2><p className="text-xs text-slate-500">Status: {draft.status} · {draft.sourceEntryIds?.length||0} linked transport entries</p></div><div className="flex flex-wrap gap-2"><button onClick={()=>downloadXlsx(draft)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold">Download Excel</button><button onClick={()=>downloadPdf(draft)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold">Download PDF</button></div></div>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {[['Invoice date','invoiceDate','date'],['Due date','dueDate','date'],['Billing period from','periodFrom','date'],['Billing period to','periodTo','date'],['Customer GSTIN','customerGstin','text'],['Place of supply','placeOfSupply','text'],['Supplier GSTIN','supplierGstin','text'],['Supplier PAN','supplierPan','text'],['HSN / SAC','hsnSac','text'],['GST rate %','taxRate','number']].map(([label,key,type])=><label key={key} className="text-xs font-semibold text-slate-600">{label}<input type={type} value={draft[key]??''} onChange={e=>update(key,type==='number'?e.target.value:e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"/></label>)}
        <label className="text-xs font-semibold text-slate-600">Tax calculation<select value={draft.taxMode||'CGST_SGST'} onChange={e=>update('taxMode',e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"><option value="CGST_SGST">CGST + SGST</option><option value="IGST">IGST</option></select></label>
        <label className="text-xs font-semibold text-slate-600">Bill format<select value={draft.billFormat||'standard'} onChange={e=>update('billFormat',e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm">{templates.map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-600">Customer billing address<textarea rows="2" value={draft.customerAddress||''} onChange={e=>update('customerAddress',e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"/></label><label className="text-xs font-semibold text-slate-600">Ship-to address<textarea rows="2" value={draft.shipTo||''} onChange={e=>update('shipTo',e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"/></label><label className="text-xs font-semibold text-slate-600">Supplier address<textarea rows="2" value={draft.supplierAddress||''} onChange={e=>update('supplierAddress',e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"/></label><label className="text-xs font-semibold text-slate-600">Bank details<textarea rows="2" value={draft.bankDetails||''} onChange={e=>update('bankDetails',e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"/></label></div>
      <div><div className="mb-2 flex items-center justify-between"><h3 className="font-bold text-slate-900">Invoice line items</h3><button onClick={()=>update('lineItems',[...(draft.lineItems||[]),{description:'Additional charges',hsnSac:draft.hsnSac||'996511',quantity:1,rate:0,taxableValue:0}])} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold">+ Add line</button></div><div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full min-w-[760px] text-sm"><thead className="bg-slate-100 text-xs uppercase text-slate-500"><tr>{['Description','HSN/SAC','Qty','Rate','Taxable value',''].map(x=><th className="p-2 text-left" key={x}>{x}</th>)}</tr></thead><tbody>{(draft.lineItems||[]).map((line,i)=><tr key={i} className="border-t"><td className="p-2"><input value={line.description} onChange={e=>updateLine(i,'description',e.target.value)} className="w-full min-w-64 rounded border p-1.5"/></td><td className="p-2"><input value={line.hsnSac||''} onChange={e=>updateLine(i,'hsnSac',e.target.value)} className="w-20 rounded border p-1.5"/></td><td className="p-2"><input type="number" value={line.quantity} onChange={e=>updateLine(i,'quantity',e.target.value)} className="w-20 rounded border p-1.5"/></td><td className="p-2"><input type="number" value={line.rate} onChange={e=>updateLine(i,'rate',e.target.value)} className="w-28 rounded border p-1.5"/></td><td className="p-2"><input type="number" value={line.taxableValue} onChange={e=>updateLine(i,'taxableValue',e.target.value)} className="w-28 rounded border p-1.5"/></td><td className="p-2"><button onClick={()=>update('lineItems',draft.lineItems.filter((_,j)=>j!==i))} className="text-rose-600">Remove</button></td></tr>)}</tbody></table></div></div>
      <div className="grid gap-4 md:grid-cols-2"><div className="space-y-2"><label className="block text-xs font-semibold text-slate-600">Manual taxable amount override (optional)<input type="number" value={draft.taxableOverride??''} onChange={e=>update('taxableOverride',e.target.value)} placeholder="Leave blank to use line totals" className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"/></label><label className="block text-xs font-semibold text-slate-600">Amount in words<input value={draft.amountInWords||''} onChange={e=>update('amountInWords',e.target.value)} placeholder={amountWords(totals.total)} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"/></label><label className="block text-xs font-semibold text-slate-600">Remarks<textarea rows="2" value={draft.remarks||''} onChange={e=>update('remarks',e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm"/></label></div>
        <div className="rounded-lg bg-slate-50 p-4"><h3 className="mb-3 font-bold text-slate-900">Invoice summary</h3>{[['Taxable value',totals.taxable],...(draft.taxMode==='IGST'?[['IGST',totals.igst]]:[['CGST',totals.cgst],['SGST',totals.sgst]]),['Grand total',totals.total]].map(([label,value])=><div key={label} className="flex justify-between border-b border-slate-200 py-2 text-sm"><span>{label}</span><b>{money(value)}</b></div>)}</div></div>
      {draft.status==='Draft'?<div className="flex flex-wrap items-center justify-end gap-2 border-t pt-4"><input value={invoiceNo} onChange={e=>setInvoiceNo(e.target.value)} placeholder="Enter invoice number to finalise" className="rounded-lg border border-slate-300 p-2 text-sm"/><button disabled={saving} onClick={saveDraft} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Save draft</button><button disabled={saving||!invoiceNo.trim()} onClick={finalise} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Finalise invoice</button></div>:<p className="rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">Finalised invoice · {draft.invoiceNo}</p>}
    </section>}
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="mb-3 flex items-center justify-between"><div><h2 className="font-bold text-slate-900">Invoice register</h2><p className="text-xs text-slate-500">Draft and finalised invoice history.</p></div><button onClick={refresh} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold">Refresh</button></div><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm"><thead className="bg-slate-100 text-xs uppercase text-slate-500"><tr>{['Invoice no.','Date','Customer','Status','Taxable','Total','Actions'].map(x=><th key={x} className="p-2 text-left">{x}</th>)}</tr></thead><tbody>{invoices.map(x=><tr key={x.id} className="border-t border-slate-100"><td className="p-2 font-semibold">{x.invoiceNo||'Draft #'+x.id}</td><td className="p-2">{x.invoiceDate}</td><td className="p-2">{x.customer}</td><td className="p-2">{x.status}</td><td className="p-2 text-right">{money(x.taxableValue)}</td><td className="p-2 text-right font-semibold">{money(x.totalAmount)}</td><td className="p-2"><div className="flex gap-2"><button onClick={async()=>{const {data}=await api.get('/invoices/'+x.id);setDraft(data);setInvoiceNo(data.invoiceNo||'');window.scrollTo({top:0,behavior:'smooth'});}} className="text-blue-700 underline">Open</button><button onClick={()=>downloadXlsx(x)} className="text-blue-700 underline">Excel</button><button onClick={()=>downloadPdf(x)} className="text-blue-700 underline">PDF</button></div></td></tr>)}{!invoices.length&&<tr><td colSpan="7" className="p-8 text-center text-slate-500">{loading?'Loading invoices…':'No invoices created yet.'}</td></tr>}</tbody></table></div></section>
  </main></div>;
}
