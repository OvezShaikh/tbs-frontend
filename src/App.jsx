import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import CreateEntry from './pages/CreateEntry';
import ViewEntries from './pages/ViewEntries';
import ProtectedRoute from "./components/ProtectedRoute";
import UpdateEntry from './pages/UpdateEntry';
import VehicleBulkUpload from './pages/VehicleBulkUpload';
import RateManager from './pages/RateManager';
import BillingRegister from './pages/BillingRegister';
import TransportApprovals from './pages/TransportApprovals';
import TransportSetup from './pages/TransportSetup';
import PithampurRegister from './pages/PithampurRegister';
import WarehouseExpenses from './pages/WarehouseExpenses';
import Reports from './pages/Reports';
import Ledger from './pages/Ledger';
import History from './pages/History';
import ImportExport from './pages/ImportExport';
import Tracking from './pages/Tracking';
import Accounts from './pages/Accounts';
import InvoiceManagement from './pages/InvoiceManagement';

function App() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/home" element={<ProtectedRoute><Home /></ProtectedRoute>} />
    <Route path="/bulk-upload" element={<ProtectedRoute><VehicleBulkUpload /></ProtectedRoute>} />
    <Route path="/create" element={<ProtectedRoute><CreateEntry /></ProtectedRoute>} />
    <Route path="/view" element={<ProtectedRoute><ViewEntries /></ProtectedRoute>} />
    <Route path="/update/:id" element={<ProtectedRoute><UpdateEntry /></ProtectedRoute>} />
    <Route path="/rate-manager" element={<ProtectedRoute><RateManager /></ProtectedRoute>} />
    <Route path="/billing" element={<ProtectedRoute><BillingRegister /></ProtectedRoute>} />
    <Route path="/invoices" element={<ProtectedRoute><InvoiceManagement /></ProtectedRoute>} />
    <Route path="/transport-approvals" element={<ProtectedRoute><TransportApprovals /></ProtectedRoute>} />
    <Route path="/transport-setup" element={<ProtectedRoute><TransportSetup /></ProtectedRoute>} />
    <Route path="/pithampur" element={<ProtectedRoute><PithampurRegister /></ProtectedRoute>} />
    <Route path="/warehouse-expenses" element={<ProtectedRoute><WarehouseExpenses /></ProtectedRoute>} />
    <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
    <Route path="/ledger" element={<ProtectedRoute><Ledger /></ProtectedRoute>} />
    <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
    <Route path="/import-export" element={<ProtectedRoute><ImportExport /></ProtectedRoute>} />
    <Route path="/tracking" element={<ProtectedRoute><Tracking /></ProtectedRoute>} />
    <Route path="/accounts" element={<ProtectedRoute><Accounts /></ProtectedRoute>} />
    <Route path="*" element={<h1 className="mt-20 text-center text-2xl font-bold">404 - Page Not Found</h1>} />
  </Routes></BrowserRouter>;
}
export default App;
