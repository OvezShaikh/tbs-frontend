import { useEffect, useState } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const moneyFields = ['freight', 'lrCharges'];

export default function BillingRegister() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState('');
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    if (!['admin', 'billing'].includes(String(user?.role || '').toLowerCase())) {
      setError('Billing access is available to Billing and Admin users only.');
      setLoading(false);
      return;
    }
    axios.get(`${API_URL}/api/billing`, { headers })
      .then(({ data }) => setRows(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load billing records.'))
      .finally(() => setLoading(false));
  }, []);

  const change = (id, field, value) => {
    setRows((current) => current.map((row) => row.id === id ? { ...row, [field]: value } : row));
  };

  const approved = (row) => {
    const status = String(row.approvalStatus || '').toLowerCase();
    const legacy = String(row.approvalByCMD || '').toLowerCase();
    return status === 'approved' || legacy === 'yes' || legacy === 'approved';
  };

  const save = async (row) => {
    setSavingId(row.id);
    setError('');
    try {
      const payload = Object.fromEntries([
        ...moneyFields.map((field) => [field, row[field] ?? '']),
        ...['billNo', 'pod', 'paymentStatus', 'paymentDate', 'billingRemarks'].map((field) => [field, row[field] ?? '']),
      ]);
      const { data } = await axios.patch(`${API_URL}/api/billing/${row.id}`, payload, { headers });
      setRows((current) => current.map((item) => item.id === row.id ? data.entry : item));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save billing record.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-[1600px] p-4 md:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Billing team</p>
            <h1 className="text-2xl font-bold text-slate-900">Billing Register</h1>
            <p className="mt-1 text-sm text-slate-500">Prepare bills only after Transport has approved CMD.</p>
          </div>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">{rows.length} records</span>
        </div>
        {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        {loading ? <p className="py-10 text-center text-slate-500">Loading billing records…</p> : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-[1500px] w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>{['LR / Date','Vehicle','Route','CMD approval','Lorry hire','Advance','Freight','LR charges','Billed amount','Bill no.','POD','Payment','Payment date','Billing remarks','Action'].map((label) => <th key={label} className="px-3 py-3">{label}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const canEdit = approved(row);
                  return (
                    <tr key={row.id} className="align-top hover:bg-slate-50/70">
                      <td className="px-3 py-3 font-medium text-slate-800">{row.lrNo || '—'}<div className="text-xs font-normal text-slate-500">{row.date || ''}</div></td>
                      <td className="px-3 py-3">{row.vehicleNo || '—'}<div className="text-xs text-slate-500">{row.vehicleType || ''}</div></td>
                      <td className="px-3 py-3">{row.origin || '—'} → {row.destination || '—'}</td>
                      <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs ${canEdit ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-800'}`}>{row.approvalStatus || row.approvalByCMD || 'Pending'}</span></td>
                      <td className="px-2 py-3 text-right tabular-nums">{Number(row.lorryHire || 0).toLocaleString('en-IN')}</td>
                      <td className="px-2 py-3 text-right tabular-nums">{Number(row.advance || 0).toLocaleString('en-IN')}</td>
                      {moneyFields.map((field) => <td key={field} className="px-2 py-3"><input aria-label={field} disabled={!canEdit} type="number" min="0" step="0.01" value={row[field] ?? ''} onChange={(e) => change(row.id, field, e.target.value)} className="w-28 rounded border border-slate-200 px-2 py-1 disabled:bg-slate-100" /></td>)}
                      <td className="px-2 py-3 text-right font-semibold tabular-nums">{(Number(row.freight || 0) + Number(row.lrCharges || 0)).toLocaleString('en-IN')}</td>
                      <td className="px-2 py-3"><input aria-label="Bill number" disabled={!canEdit} value={row.billNo || ''} onChange={(e) => change(row.id, 'billNo', e.target.value)} className="w-28 rounded border border-slate-200 px-2 py-1 disabled:bg-slate-100" /></td>
                      <td className="px-2 py-3"><input aria-label="POD" disabled={!canEdit} value={row.pod || ''} onChange={(e) => change(row.id, 'pod', e.target.value)} className="w-24 rounded border border-slate-200 px-2 py-1 disabled:bg-slate-100" /></td>
                      <td className="px-2 py-3"><select aria-label="Payment status" disabled={!canEdit} value={row.paymentStatus || 'Pending'} onChange={(e) => change(row.id, 'paymentStatus', e.target.value)} className="rounded border border-slate-200 px-2 py-1 disabled:bg-slate-100"><option>Pending</option><option>Partially Paid</option><option>Paid</option></select></td>
                      <td className="px-2 py-3"><input aria-label="Payment date" disabled={!canEdit} type="date" value={row.paymentDate || ''} onChange={(e) => change(row.id, 'paymentDate', e.target.value)} className="rounded border border-slate-200 px-2 py-1 disabled:bg-slate-100" /></td>
                      <td className="px-2 py-3"><input aria-label="Billing remarks" disabled={!canEdit} value={row.billingRemarks || ''} onChange={(e) => change(row.id, 'billingRemarks', e.target.value)} className="w-36 rounded border border-slate-200 px-2 py-1 disabled:bg-slate-100" /></td>
                      <td className="px-3 py-3"><button disabled={!canEdit || savingId === row.id} onClick={() => save(row)} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300">{savingId === row.id ? 'Saving…' : canEdit ? 'Save' : 'Locked'}</button></td>
                    </tr>
                  );
                })}
                {!rows.length && <tr><td colSpan="15" className="px-4 py-12 text-center text-slate-500">No billing records found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
