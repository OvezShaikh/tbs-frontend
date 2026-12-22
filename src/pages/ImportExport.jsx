import { useState } from "react";
import Page, { field, button, quiet } from "../components/Page";
import { api, role, errorText, download } from "../services/client";

export default function ImportExport() {
  const [file, setFile] = useState(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [range, setRange] = useState({ from: "", to: "" });

  const run = async (commit) => {
    setBusy(true); setError("");
    const body = new FormData();
    body.append("file", file);
    try { setReport((await api.post(`/data/import/entries?commit=${commit}`, body)).data); }
    catch (e) { setError(errorText(e)); setReport(e.response?.data?.errors ? e.response.data : null); }
    finally { setBusy(false); }
  };
  const get = (format) => download("entries", { format, from: range.from || undefined, to: range.to || undefined }, "transport-sheet").catch(() => setError("Export failed."));

  return <Page title="Import and export" error={error}>
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="font-semibold text-slate-800">Export the transport sheet</h2>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label>From <input type="date" className={field} value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></label>
        <label>To <input type="date" className={field} value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></label>
        <button className={button} onClick={() => get("xlsx")}>Download Excel</button>
        <button className={quiet} onClick={() => get("csv")}>Download CSV</button>
      </div>
    </section>
    {["admin", "transport"].includes(role()) && <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="font-semibold text-slate-800">Import entries</h2>
      <p className="text-sm text-slate-600">Use the same column headings as the export. Rows with a saved LR No are updated, others are added, and blank cells are left as they are.</p>
      <input type="file" accept=".xlsx,.csv" onChange={(e) => { setFile(e.target.files[0]); setReport(null); setError(""); }} />
      <div className="flex gap-2">
        <button className={quiet} disabled={!file || busy} onClick={() => run(false)}>Check file</button>
        <button className={button} disabled={!report || report.saved || report.errors.length > 0 || busy} onClick={() => run(true)}>Import</button>
      </div>
      {report && <div className="text-sm">
        <p className="font-semibold">{report.saved ? "Imported" : "Ready"}: {report.toCreate} new, {report.toUpdate} updated, {report.errors.length} with errors.</p>
        <ul className="text-red-700">{report.errors.slice(0, 50).map((e) => <li key={e.line}>Row {e.line}: {e.message}</li>)}</ul>
      </div>}
    </section>}
  </Page>;
}
