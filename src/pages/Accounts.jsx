import { useEffect, useState } from "react";
import Page, { Table, field, button, quiet } from "../components/Page";
import { api, errorText } from "../services/client";

const empty = { partyType: "broker", party: "", holderName: "", accountNumber: "", ifsc: "" };
const LABELS = { party: "Party name", holderName: "Account holder", accountNumber: "Account number", ifsc: "IFSC" };

export default function Accounts() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(empty);
  const [refs, setRefs] = useState({});
  const [error, setError] = useState("");
  const load = () => api.get("/accounts").then(({ data }) => setRows(data)).catch((e) => setError(errorText(e)));
  useEffect(() => { load(); }, []);
  const act = (request, done) => request.then(() => { setError(""); done?.(); load(); }).catch((e) => setError(errorText(e)));

  return <Page title="Bank account verification" error={error}>
    <p className="text-sm text-slate-600">The IFSC is checked automatically. The holder&rsquo;s name is not: confirm it with a small test transfer or a cancelled cheque, then record the reference.</p>
    <form onSubmit={(e) => { e.preventDefault(); act(api.post("/accounts", form), () => setForm(empty)); }} className="flex flex-wrap gap-2">
      <select className={field} value={form.partyType} onChange={(e) => setForm({ ...form, partyType: e.target.value })} aria-label="Party type">
        <option value="broker">Broker</option><option value="customer">Customer</option>
      </select>
      {Object.entries(LABELS).map(([k, label]) => <input key={k} required placeholder={label} className={field} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />)}
      <button className={button}>Add account</button>
    </form>
    <Table head={["Party", "Holder", "Account", "Bank", "Status", "Verify"]} empty="No bank accounts added yet."
      rows={rows.map((r) => [r.party, r.holderName, `${r.accountNumber} / ${r.ifsc}`, [r.bankName, r.branch].filter(Boolean).join(", ") || "Not looked up",
        r.status === "unverified" ? r.status : `${r.status} (${r.verificationReference})`,
        <div className="flex gap-2">
          <input className={field} placeholder="UTR or cheque ref" value={refs[r.id] || ""} onChange={(e) => setRefs({ ...refs, [r.id]: e.target.value })} />
          {["verified", "rejected"].map((status) => <button key={status} className={quiet} onClick={() => act(api.patch(`/accounts/${r.id}/verification`, { status, reference: refs[r.id] }))}>{status === "verified" ? "Verify" : "Reject"}</button>)}
        </div>])} />
  </Page>;
}
