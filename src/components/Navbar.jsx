import { useNavigate, Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";

export default function Navbar() {
  const navigate=useNavigate(), location=useLocation();
  const [username,setUsername]=useState("");
  useEffect(()=>{try{const stored=JSON.parse(localStorage.getItem("user")||"null");if(stored?.username)setUsername(stored.username)}catch{}},[]);
  const handleLogout=()=>{localStorage.removeItem("token");localStorage.removeItem("user");navigate("/")};
  return <nav className="flex w-full items-center justify-between gap-3 bg-blue-800 px-4 py-3 text-white shadow-sm md:px-6">
    <div className="flex min-w-0 items-center gap-4">
      {location.pathname!=='/'&&location.pathname!=='/home'&&<button onClick={()=>navigate(-1)} className="shrink-0 rounded-lg border border-white/30 px-3 py-1.5 text-sm font-semibold hover:bg-white/10" aria-label="Go back">← Back</button>}
      <Link to="/home" className="flex items-center gap-2 font-bold text-white"><img src="/unostarlogo.png" alt="Unostar" className="inline-block h-8 max-w-36 object-contain"/> <span className="hidden sm:inline">Transport Management</span></Link>
      {username&&<span className="hidden text-sm text-blue-100 md:inline">Welcome, <b className="text-white">{username}</b></span>}
    </div>
    <button onClick={handleLogout} className="shrink-0 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-50">Logout</button>
  </nav>;
}
