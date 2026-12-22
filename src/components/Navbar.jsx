import { useNavigate, Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";

const LINKS=[["/invoices","Invoices",["admin","billing"]],["/ledger","Ledger",["admin","billing"]],["/accounts","Accounts",["admin","billing"]],["/tracking","Tracking"],["/import-export","Import/Export"],["/history","History"]];

export default function Navbar() {
  const navigate=useNavigate(), location=useLocation();
  const [username,setUsername]=useState("");
  let role="";try{role=String(JSON.parse(localStorage.getItem("user")||"null")?.role||"").toLowerCase()}catch{}
  useEffect(()=>{try{const stored=JSON.parse(localStorage.getItem("user")||"null");if(stored?.username)setUsername(stored.username)}catch{}},[]);
  const handleLogout=()=>{localStorage.removeItem("token");localStorage.removeItem("user");navigate("/")};
  return <header><nav className="flex w-full items-center justify-between gap-3 bg-blue-800 px-4 py-3 text-white shadow-sm md:px-6">
    <div className="flex min-w-0 items-center gap-4">
      {location.pathname!=='/'&&location.pathname!=='/home'&&<button onClick={()=>navigate(-1)} className="shrink-0 rounded-lg border border-white/30 px-3 py-1.5 text-sm font-semibold hover:bg-white/10" aria-label="Go back">← Back</button>}
      <Link to="/home" className="flex items-center gap-2 font-bold text-white"><img src="/unostarlogo.png" alt="Unostar" className="inline-block h-8 max-w-36 object-contain"/> <span className="hidden sm:inline">Transport Management</span></Link>
      {username&&<span className="hidden text-sm text-blue-100 md:inline">Welcome, <b className="text-white">{username}</b></span>}
    </div>
    <button onClick={handleLogout} className="shrink-0 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-50">Logout</button>
  </nav>
    {location.pathname!=='/'&&<nav aria-label="Tools" className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:px-6">
      {LINKS.filter(([,,roles])=>!roles||roles.includes(role)).map(([to,label])=><Link key={to} to={to} className={"shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold "+(location.pathname===to?"bg-blue-100 text-blue-800":"text-slate-600 hover:bg-slate-100")}>{label}</Link>)}
    </nav>}
  </header>;
}
