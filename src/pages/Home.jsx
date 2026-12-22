import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';

const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);
const dateOf = row => {
  const value = row.date || row.createdAt;
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};
const statusOf = row => String(row.approvalStatus || row.approvalByCMD || 'Pending').toLowerCase();

function BarChart({ data }) {
  const max = Math.max(1, ...data.map(x => x.value));
  return <div className="flex h-56 items-end gap-3 border-b border-l border-slate-200 px-3 pb-0 pt-5 sm:gap-5">
    {data.map(item => <div key={item.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
      <span className="text-xs font-semibold text-slate-600">{item.value}</span>
      <div className="flex w-full flex-1 items-end justify-center">
        <div title={item.label + ': ' + item.value} className="w-full max-w-12 rounded-t-md bg-blue-600 transition-all hover:bg-blue-700" style={{ height: Math.max(3, item.value / max * 100) + '%' }} />
      </div>
      <span className="mb-2 text-[11px] text-slate-500">{item.label}</span>
    </div>)}
  </div>;
}
function ProgressRow({ label, value, total, color }) {
  const pct = total ? Math.round(value / total * 100) : 0;
  return <div className="mb-4 last:mb-0">
    <div className="mb-1.5 flex justify-between gap-3 text-sm"><span className="text-slate-600">{label}</span><b className="text-slate-800">{value} <span className="font-normal text-slate-400">({pct}%)</span></b></div>
    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className={'h-full rounded-full ' + color} style={{ width: pct + '%' }} /></div>
  </div>;
}
export default function Home() {
  const navigate = useNavigate();
  const user = useMemo(() => { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } }, []);
  const role = String(user?.role || '').toLowerCase();
  const [entries, setEntries] = useState([]);
  const [billingCount, setBillingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const headers = { Authorization: 'Bearer ' + localStorage.getItem('token') };
    const requests = [axios.get(API + '/api/entries', { headers })];
    if (['admin', 'billing'].includes(role)) requests.push(axios.get(API + '/api/billing', { headers }));
    Promise.all(requests).then(([entryResponse, billingResponse]) => {
      if (!active) return;
      setEntries(Array.isArray(entryResponse.data) ? entryResponse.data : []);
      setBillingCount(Array.isArray(billingResponse?.data) ? billingResponse.data.length : 0);
    }).catch(e => { if (active) setError(e.response?.data?.message || 'Dashboard data could not be loaded.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [role]);

  const stats = useMemo(() => {
    const pending = entries.filter(x => !['approved', 'rejected', 'yes'].includes(statusOf(x))).length;
    const approved = entries.filter(x => ['approved', 'yes'].includes(statusOf(x))).length;
    const rejected = entries.filter(x => statusOf(x) === 'rejected').length;
    const freight = entries.reduce((sum, x) => sum + (Number(x.freight ?? x.freightRate) || 0) + (Number(x.lrCharges) || 0), 0);
    const margin = entries.reduce((sum, x) => sum + (Number(x.margin) || ((Number(x.freight ?? x.freightRate) || 0) + (Number(x.lrCharges) || 0) - (Number(x.lorryHire) || 0))), 0);
    return { total: entries.length, pending, approved, rejected, freight, margin };
  }, [entries]);

  const monthly = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1));
    return months.map(month => {
      const count = entries.filter(row => { const d = dateOf(row); return d && d.getFullYear() === month.getFullYear() && d.getMonth() === month.getMonth(); }).length;
      return { label: month.toLocaleDateString('en-IN', { month: 'short' }), value: count };
    });
  }, [entries]);

  const recent = useMemo(() => [...entries].sort((a, b) => (dateOf(b)?.getTime() || 0) - (dateOf(a)?.getTime() || 0)).slice(0, 6), [entries]);
  const transport = ['admin', 'transport'].includes(role);
  const bill = ['admin', 'billing'].includes(role);
  const canView = ['admin', 'transport', 'billing'].includes(role);
  const workspaces = [
    ...(transport ? [
      ['Transport team', 'Create transport entries', 'Excel-style LR sheet with formulas, paste and bulk save.', 'Open spreadsheet', '/create'],
      ['Transport team', 'CMD approval queue', 'Record CMD decisions; billing stays locked until approval.', 'Open approvals', '/transport-approvals'],
      ['Transport setup', 'Rate manager', 'Maintain vehicle and route freight rates.', 'Manage rates', '/rate-manager']
    ] : []),
    ...(bill ? [['Billing team', 'Billing register', 'Complete freight, charges, bill and payment details for approved entries.', 'Open billing', '/billing'], ['Billing team', 'Invoice management', 'Generate Unostar tax invoices from approved entries and download Excel or PDF.', 'Create invoices', '/invoices']] : []),
    ...(canView ? [['Shared workspace', 'Transport register', 'Review and search transport history.', 'View register', '/view']] : []),
    ...(role === 'admin' ? [['Administration', 'Transport setup', 'Manage destinations, plants, customers, vehicle types, brokers and formula rules.', 'Open transport setup', '/transport-setup'], ['Reports', 'Reports & summary', 'Customer contribution, destination activity and monthly billing.', 'Open reports', '/reports'], ['Operations', 'Warehouse & in-plant expenses', 'Track project and monthly warehouse costs.', 'Open expenses', '/warehouse-expenses'], ['Special workflow', 'Pithampur billing', 'Separate Pithampur register with the workbook 4% Unostar margin.', 'Open Pithampur', '/pithampur'], ['Administration', 'Vehicle bulk upload', 'Import and maintain vehicle master data.', 'Open vehicle upload', '/bulk-upload']] : [['Reports', 'Reports & summary', 'Customer contribution, destination activity and monthly billing.', 'Open reports', '/reports'], ['Special workflow', 'Pithampur billing', 'Separate Pithampur register with the workbook 4% Unostar margin.', 'Open Pithampur', '/pithampur'], ['Operations', 'Warehouse & in-plant expenses', 'Track project and monthly warehouse costs.', 'Open expenses', '/warehouse-expenses']])
  ];
  const cards = [
    ['Total transport entries', stats.total, 'All recorded LR entries', 'text-slate-900'],
    ['Pending CMD approval', stats.pending, 'Awaiting Transport decision', 'text-amber-600'],
    ['CMD approved', stats.approved, 'Ready for Billing workflow', 'text-emerald-600'],
    ['Freight + LR charges', money(stats.freight), 'Recorded billing value', 'text-blue-700']
  ];

  return <div className="min-h-screen bg-slate-50"><Navbar />
    <main className="mx-auto max-w-[1500px] px-4 py-7 md:px-7">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-widest text-blue-700">Unostar · Operations overview</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Transport & Billing Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Welcome{user?.username ? ', ' + user.username : ''}. Live overview of transport and billing activity.</p>
        </div>
        <span className="rounded-full bg-blue-100 px-3 py-1.5 text-xs font-bold uppercase text-blue-800">{role || 'user'} workspace</span>
      </header>

      {error && <div role="alert" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{error}</div>}

      <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value, note, color]) => <article key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">{label}</p><p className={'mt-2 text-3xl font-bold ' + color}>{loading ? '—' : value}</p><p className="mt-1 text-xs text-slate-400">{note}</p>
        </article>)}
      </section>

      <section className="mb-6 grid gap-5 xl:grid-cols-5">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-bold text-slate-900">Monthly transport entries</h2><p className="text-xs text-slate-500">Number of LR entries by transport date · last six months</p></div><span className="rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">6-month trend</span></div>
          {loading ? <div className="flex h-56 items-center justify-center text-sm text-slate-400">Loading chart…</div> : <BarChart data={monthly} />}
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <h2 className="font-bold text-slate-900">CMD approval breakdown</h2><p className="mb-6 text-xs text-slate-500">Current status across all transport entries</p>
          {loading ? <div className="h-40 animate-pulse rounded bg-slate-100" /> : <div className="pt-2"><ProgressRow label="Approved" value={stats.approved} total={stats.total} color="bg-emerald-500" /><ProgressRow label="Pending" value={stats.pending} total={stats.total} color="bg-amber-400" /><ProgressRow label="Rejected" value={stats.rejected} total={stats.total} color="bg-rose-500" /></div>}
          <div className="mt-6 border-t border-slate-100 pt-4"><p className="text-xs text-slate-500">Estimated margin from recorded entries</p><p className="mt-1 text-2xl font-bold text-slate-900">{loading ? '—' : money(stats.margin)}</p></div>
        </article>
      </section>

      <section className="mb-7 grid gap-5 xl:grid-cols-5">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="font-bold text-slate-900">Recent transport entries</h2><p className="text-xs text-slate-500">Latest six records from the transport register</p></div><button onClick={() => navigate('/view')} className="text-sm font-semibold text-blue-700 hover:underline">View all</button></div>
          {loading ? <p className="py-8 text-center text-sm text-slate-400">Loading entries…</p> : recent.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">No transport entries recorded yet.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-400"><th className="pb-2 font-medium">LR No.</th><th className="pb-2 font-medium">Vehicle</th><th className="pb-2 font-medium">Date</th><th className="pb-2 font-medium">CMD status</th></tr></thead><tbody>{recent.map((row, i) => { const s = statusOf(row); const label = s === 'yes' ? 'Approved' : s.charAt(0).toUpperCase() + s.slice(1); return <tr key={row.id || row.lrNo || i} className="border-b last:border-0"><td className="py-3 font-semibold text-slate-800">{row.lrNo || '—'}</td><td className="py-3 text-slate-600">{row.vehicleNo || '—'}</td><td className="py-3 text-slate-600">{dateOf(row)?.toLocaleDateString('en-IN') || '—'}</td><td className="py-3"><span className={'rounded-full px-2 py-1 text-xs font-semibold ' + (['approved', 'yes'].includes(s) ? 'bg-emerald-50 text-emerald-700' : s === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700')}>{label}</span></td></tr>; })}</tbody></table></div>}
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <h2 className="font-bold text-slate-900">Billing snapshot</h2><p className="text-xs text-slate-500">Values calculated from transport entries</p>
          <div className="mt-5 space-y-4"><div><p className="text-xs text-slate-500">Freight + LR charges</p><p className="mt-1 text-2xl font-bold text-blue-700">{loading ? '—' : money(stats.freight)}</p></div><div className="border-t pt-4"><p className="text-xs text-slate-500">Estimated margin</p><p className="mt-1 text-2xl font-bold text-emerald-700">{loading ? '—' : money(stats.margin)}</p></div><div className="border-t pt-4"><p className="text-xs text-slate-500">Billing records</p><p className="mt-1 text-2xl font-bold text-slate-900">{loading ? '—' : (bill ? billingCount : '—')}</p></div></div>
        </article>
      </section>

      <div className="mb-3 flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">Team workspaces</h2><p className="text-xs text-slate-500">Quick access based on your assigned role</p></div></div>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{workspaces.map(([team, title, desc, label, path]) => <article key={path} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-blue-700">{team}</p><h3 className="mt-2 text-lg font-semibold text-slate-900">{title}</h3><p className="mt-1 text-sm text-slate-500">{desc}</p><button className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800" onClick={() => navigate(path)}>{label}</button></article>)}</section>
      <div className="mt-7 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600"><b className="text-slate-800">Workflow:</b> Transport creates LR entries → Transport records CMD approval → Billing completes billing and payment details.</div>
    </main>
  </div>;
}
