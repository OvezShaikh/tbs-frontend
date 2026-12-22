import { useEffect, useState } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export default function TransportApprovals() {
  const [rows, setRows] = useState([]);
  const [statusById, setStatusById] = useState({});
  const [remarksById, setRemarksById] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    if (!['admin', 'transport'].includes(String(user?.role || '').toLowerCase())) {
      setError('CMD approval is managed by Transport and Admin users only.');
      setLoading(false);
      return;
    }
    axios.get(`${API_URL}/api/entries`, { headers })
      .then(({ data }) => setRows(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load transport entries.'))
      .finally(() => setLoading(false));
  }, []);

  const updateApproval = async (row) => {
    setBusyId(row.id);
    setError('');
    try {
      const { data } = await axios.patch(`${API_URL}/api/billing/${row.id}/approval`, {
        status: statusById[row.id] || row.approvalStatus || 'Pending',
        remarks: remarksById[row.id] ?? row.approvalRemarks ?? '',
      }, { headers });
      setRows((current) => current.map((item) => item.id === row.id ? data.entry : item));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update CMD approval.');
    } finally {
      setBusyId(null);
    }
  };

  const pending = rows.filter((row) => !['approved', 'rejected'].includes(String(row.approvalStatus || '').toLowerCase()));

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl p-4 md:p-8">
        <div className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Transport team</p>
          <h1 className="text-2xl font-bold text-slate-900">CMD Approval Queue</h1>
          <p className="mt-1 text-sm text-slate-500">Transport owns the approval decision. Billing remains locked until approval is granted.</p>
        </div>
        {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        {loading ? <p className="py-10 text-center text-slate-500">Loading entries…</p> : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['LR No.','Date','Vehicle','Route','Current status','Decision','Remarks','Action'].map((x) => <th key={x} className="px-4 py-3">{x}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => <tr key={row.id} className="align-top">
                  <td className="px-4 py-3 font-medium">{row.lrNo || '—'}</td><td className="px-4 py-3">{row.date || '—'}</td><td className="px-4 py-3">{row.vehicleNo || '—'}</td><td className="px-4 py-3">{row.origin || '—'} → {row.destination || '—'}</td>
                  <td className="px-4 py-3">{row.approvalStatus || row.approvalByCMD || 'Pending'}</td>
                  <td className="px-4 py-3"><select value={statusById[row.id] || row.approvalStatus || 'Pending'} onChange={(e) => setStatusById((v) => ({ ...v, [row.id]: e.target.value }))} className="rounded border border-slate-200 px-2 py-2"><option>Pending</option><option>Approved</option><option>Rejected</option></select></td>
                  <td className="px-4 py-3"><input value={remarksById[row.id] ?? row.approvalRemarks ?? ''} onChange={(e) => setRemarksById((v) => ({ ...v, [row.id]: e.target.value }))} placeholder="Optional remarks" className="w-48 rounded border border-slate-200 px-2 py-2" /></td>
                  <td className="px-4 py-3"><button onClick={() => updateApproval(row)} disabled={busyId === row.id} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:bg-slate-300">{busyId === row.id ? 'Saving…' : 'Update'}</button></td>
                </tr>)}
                {!rows.length && <tr><td colSpan="8" className="px-4 py-12 text-center text-slate-500">No transport entries found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-slate-500">{pending.length} entries are pending a final CMD decision.</p>
      </main>
    </>
  );
}
