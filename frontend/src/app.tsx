import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
// 1. Import komponen DataTrafo yang sudah kamu buat di folder pages
import DataTrafo from "./pages/DataTrafo";

function Login() {
  return <h1>Halaman Login</h1>;
}

function AdminDashboard() {
  return <h1>Admin Dashboard</h1>;
}

function PetugasDashboard() {
  return <h1>Petugas Dashboard</h1>;
}

function SupervisorDashboard() {
  return <h1>Supervisor Dashboard</h1>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/petugas" element={<PetugasDashboard />} />
        <Route path="/supervisor" element={<SupervisorDashboard />} />

        {/* 2. Tambahkan rute baru untuk Info Gardu / Data Trafo */}
        <Route path="/info-gardu" element={<DataTrafo />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
