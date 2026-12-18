import { useNavigate } from "react-router-dom";

export default function AdminDashboard() {
  const navigate = useNavigate();

  return (
    <div style={{ display: "flex" }}>
      {/* SIDEBAR MENU */}
      <div style={{ width: "200px", background: "#f0f0f0", padding: "10px" }}>
        <h3>Menu</h3>
        <button onClick={() => navigate("/admin")}>Dashboard</button>
        <br />
        <br />
        <button onClick={() => navigate("/info-gardu")}>
          Info Gardu / Data Trafo
        </button>
      </div>

      {/* ISI KONTEN */}
      <div style={{ padding: "20px" }}>
        <h2>Halaman Admin Dashboard</h2>
      </div>
    </div>
  );
}
