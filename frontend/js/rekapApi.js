const API_BASE_URL = "/api";
const getToken = () => localStorage.getItem("token");
function getAuthHeaders() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    if (response.status === 403) {
      throw new Error("Kamu tidak punya izin untuk aksi ini");
    }
    throw new Error(result.message || `Request gagal (${response.status})`);
  }

  return result;
}

// resource: "rekap-semester" | "gardu-rekap" | "trafo-rekap" | "gardu-lwl-rekap"

export function fetchRekap(resource) {
  return request(`/${resource}`);
}

export function createRekap(resource, payload) {
  return request(`/${resource}`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateRekap(resource, id, payload) {
  return request(`/${resource}/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteRekap(resource, id) {
  return request(`/${resource}/${id}`, { method: "DELETE" });
}
