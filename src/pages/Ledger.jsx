import { useCallback, useEffect, useState } from "react";
import Page, { Table, field, button, quiet } from "../components/Page";
import { api, money, errorText, download } from "../services/client";

const today = () => new Date().toLocaleDateString("en-CA");

export default function Ledger() {
  const [partyType, setType] = useState("customer");
  const [party, setParty] = useState("");
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ date: today(), amount: "", reference: "", direction: "credit" });

  const load = useCallback(() => api.get("/ledger", { params: { partyType, party: party || undefined } })
    .then(({ data }) => { setRows(data); setError(""); }).catch((e) => { setRows([]); setError(errorText(e)); }), [partyType, party]);
  useEffect(() => { setRows([]); load(); }, [load]);

  const pick = (type) => { setType(type); setParty(""); setForm((f) => ({ ...f, direction: type === "customer" ? "credit" : "debit" })); };
  const save = async (e) => {
    e.preventDefault();
    try { await api.post("/ledger/vouchers", { ...form, partyType, party }); setForm((f) => ({ ...f, amount: "", reference: "" })); load(); }
    catch (err) { setError(errorText(err)); }
  };
  // While switching views, rows may still hold the previous shape.
  const shown = rows.filter((r) => Boolean(party) === ("particulars" in r));

  return <Page title={party ? `Ledger: ${party}` : "Ledger"} error={error}>
    <div className="flex flex-wrap gap-2">
      {["customer", "broker"].map((t) => <button key={t} onClick={() => pick(t)} className={partyType === t ? button : quiet}>{t === "customer" ? "Customers" : "Brokers"}</button>)}
      {party && <button onClick={() => setParty("")} className={quiet}>All parties</button>}
      <button onClick={() => download("ledger", { partyType, party: party || undefined }, "ledger").catch(() => setError("Export failed."))} className={quiet}>Export to Excel</button>
    </div>
    {party && <form onSubmit={save} className="flex flex-wrap gap-2">
      <input type="date" required className={field} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} aria-label="Date" />
      <select className={field} value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value })} aria-label="Type">
        <option value="credit">{partyType === "customer" ? "Money received (credit)" : "Charge owed to broker (credit)"}</option>
        <option value="debit">{partyType === "customer" ? "Charge to customer (debit)" : "Money paid (debit)"}</option>
      </select>
      <input type="number" min="0.01" step="0.01" required placeholder="Amount" className={field} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
      <input placeholder="Reference or UTR" className={field} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
      <button className={button}>Add voucher</button>
    </form>}
    {party
      ? <Table head={["Date", "Particulars", "Debit", "Credit", "Balance"]} empty="No transactions for this party."
          rows={shown.map((r) => [r.date, r.particulars, r.debit ? money(r.debit) : "", r.credit ? money(r.credit) : "", money(r.balance)])} />
      : <Table head={["Party", "Debit", "Credit", "Balance"]} empty="No CMD-approved trips or vouchers yet."
          rows={shown.map((r) => [<button className="font-semibold text-blue-700 underline" onClick={() => setParty(r.party)}>{r.party}</button>, money(r.debit), money(r.credit), money(r.balance)])} />}
    <p className="text-sm text-slate-500">Balance is debit minus credit. A negative broker balance means you owe the broker.</p>
  </Page>;
}
