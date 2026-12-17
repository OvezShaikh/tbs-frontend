import Navbar from "./Navbar";

export const field = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
export const button = "rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50";
export const quiet = "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50";

export default function Page({ title, error, children }) {
  return <div className="min-h-screen bg-slate-50">
    <Navbar />
    <main className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {children}
    </main>
  </div>;
}

export function Table({ head, rows, empty }) {
  return <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
    <table className="w-full text-left text-sm">
      <thead className="bg-slate-100 text-slate-600"><tr>{head.map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
      <tbody>
        {rows.map((cells, i) => <tr key={i} className="border-t border-slate-100 align-top">{cells.map((c, j) => <td key={j} className="px-3 py-2">{c}</td>)}</tr>)}
        {!rows.length && <tr><td colSpan={head.length} className="px-3 py-6 text-center text-slate-500">{empty}</td></tr>}
      </tbody>
    </table>
  </div>;
}
