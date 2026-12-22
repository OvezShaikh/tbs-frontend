import { useCallback, useEffect, useState } from "react";
import Page, { Table, field, button, quiet } from "../components/Page";
import { api, role, errorText, download } from "../services/client";

const TYPES = ["Entry", "Vehicle", "PithampurEntry", "WarehouseExpense", "Rate", "LedgerVoucher", "BankAccount", "MasterData", "FormulaRule", "User"];
const show = (v) => (v == null || v === "" ? "blank" : typeof v === "object" ? JSON.stringify(v) : String(v));

export default function History() {
  const [model, setModel] = useState("Entry");
  const [recordId, setId] = useState("");
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const params = { model, recordId: recordId || undefined };
  const load = useCallback(() => api.get("/history", { params: { model, recordId: recordId || undefined } })
    .then(({ data }) => { setRows(data); setError(""); }).catch((e) => setError(errorText(e))), [model, recordId]);
  useEffect(() => { load(); }, [load]);
  const types = role() === "transport" ? TYPES.slice(0, 4) : TYPES;

  return <Page title="Change history" error={error}>
    <div className="flex flex-wrap gap-2">
      <select className={field} value={model} onChange={(e) => setModel(e.target.value)} aria-label="Record type">{types.map((t) => <option key={t}>{t}</option>)}</select>
      <input className={field} type="number" placeholder="Record ID (all)" value={recordId} onChange={(e) => setId(e.target.value)} />
      <button className={button} onClick={load}>Refresh</button>
      <button className={quiet} onClick={() => download("history", params, "history").catch(() => setError("Export failed."))}>Export to Excel</button>
    </div>
    <Table head={["When", "Who", "Action", "Record", "What changed"]} empty="No changes recorded for this selection."
      rows={rows.map((r) => [new Date(r.createdAt).toLocaleString("en-IN"), r.user, r.action, `${r.model} ${r.recordId ?? ""}`,
        <ul>{Object.entries(r.changes).map(([k, [a, b]]) => <li key={k} className="break-all"><b>{k}</b>: {r.action === "create" ? show(b) : `${show(a)} to ${show(b)}`}</li>)}</ul>])} />
  </Page>;
}
