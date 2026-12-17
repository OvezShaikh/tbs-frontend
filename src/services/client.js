import axios from "axios";

const root = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");
export const api = axios.create({ baseURL: `${root}/api` });
api.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

export const role = () => { try { return String(JSON.parse(localStorage.getItem("user"))?.role || "").toLowerCase(); } catch { return ""; } };
export const errorText = (e) => e.response?.data?.message || "Could not reach the server.";
export const money = (v) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(v) || 0);

export async function download(type, params, name) {
  const { data } = await api.get(`/data/export/${type}`, { params, responseType: "blob" });
  const url = URL.createObjectURL(data);
  const a = Object.assign(document.createElement("a"), { href: url, download: `${name}.${params.format || "xlsx"}` });
  a.click();
  URL.revokeObjectURL(url);
}
