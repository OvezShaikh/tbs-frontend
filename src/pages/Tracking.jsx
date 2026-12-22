import { useState } from "react";
import Page, { Table, field, button } from "../components/Page";
import { api, errorText } from "../services/client";

const KINDS = { fastag: ["FASTag location", "Vehicle number"], vehicle: ["Vahan vehicle details", "Vehicle number"], ewaybill: ["E-way bill", "12-digit e-way bill number"] };

function Map({ point }) {
  const { lat, lng } = point;
  const box = [lng - 0.2, lat - 0.15, lng + 0.2, lat + 0.15].join(",");
  return <iframe title="Last toll crossing" className="h-80 w-full rounded-xl border border-slate-200"
    src={`https://www.openstreetmap.org/export/embed.html?bbox=${box}&layer=mapnik&marker=${lat},${lng}`} />;
}

export default function Tracking() {
  const [kind, setKind] = useState("fastag");
  const [value, setValue] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const search = async (e) => {
    e.preventDefault(); setBusy(true); setError(""); setResult(null);
    try { setResult({ kind, ...(await api.get(`/integrations/${kind}/${encodeURIComponent(value.trim())}`)).data }); }
    catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  };

  return <Page title="Vehicle and e-way bill lookup" error={error}>
    <form onSubmit={search} className="flex flex-wrap gap-2">
      <select className={field} value={kind} onChange={(e) => { setKind(e.target.value); setResult(null); setValue(""); }} aria-label="Lookup type">
        {Object.entries(KINDS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
      </select>
      <input required className={field} placeholder={KINDS[kind][1]} value={value} onChange={(e) => setValue(e.target.value)} />
      <button className={button} disabled={busy}>{busy ? "Looking up" : "Look up"}</button>
    </form>
    {result?.kind === "fastag" && <>
      {result.lastSeen?.lat != null && <Map point={result.lastSeen} />}
      <Table head={["Time", "Toll plaza", "Direction"]} empty="No recent toll crossings for this vehicle." rows={result.crossings.map((c) => [c.time, c.plaza, c.direction])} />
      <p className="text-sm text-slate-500">This is the last toll plaza crossed, not live GPS.</p>
    </>}
    {result && result.kind !== "fastag" && <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-4 text-sm">
      {typeof result.record === "string" ? result.record : JSON.stringify(result.record, null, 2)}
    </pre>}
  </Page>;
}
