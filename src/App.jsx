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

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
        <Route path="/bulk-upload" element={<ProtectedRoute><VehicleBulkUpload /></ProtectedRoute>} />
        <Route path="/create" element={<ProtectedRoute><CreateEntry /></ProtectedRoute>} />
        <Route path="/view" element={<ProtectedRoute><ViewEntries /></ProtectedRoute>} />
        <Route path="/update/:id" element={<ProtectedRoute><UpdateEntry /></ProtectedRoute>} />
        <Route path="/rate-manager" element={<ProtectedRoute><RateManager /></ProtectedRoute>} />
        <Route path="/billing" element={<ProtectedRoute><BillingRegister /></ProtectedRoute>} />
        <Route path="/transport-approvals" element={<ProtectedRoute><TransportApprovals /></ProtectedRoute>} />
        <Route path="*" element={<h1 className="text-center text-2xl font-bold mt-20">404 - Page Not Found</h1>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
