// ==========================================
// HELPERS
// ==========================================

// Toast Helper
export function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");

  const bgClass =
    type === "error"
      ? "border-red-500"
      : type === "info"
        ? "border-sky-500"
        : "border-emerald-500";

  toast.className = `flex items-center gap-3 px-4 py-3 rounded-lg shadow-2xl border-l-4 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium slide-in ${bgClass}`;
  toast.innerHTML = `
    <span>${message}</span>
    <button onclick="this.parentElement.remove()" class="ml-auto text-slate-400 hover:text-slate-600">&times;</button>
  `;

  container.appendChild(toast);
  setTimeout(() => {
    if (toast.parentElement) toast.remove();
  }, 4000);
}

// Modal Helper
export function closeModal() {
  const container = document.getElementById("modal-container");
  if (container) container.innerHTML = "";
}

// Format tanggal ke format Indonesia, mis. "26 Maret 2026"
export function formatTanggalIndo(tgl) {
  if (!tgl) return "-";
  const d = new Date(tgl);
  if (isNaN(d.getTime())) return tgl;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

// Total arus R/S/T/N dari 6 jurusan
export function hitungTotalBebanJurusan(jurusanArr) {
  return jurusanArr.reduce(
    (acc, j) => {
      acc.r += Number(j.r) || 0;
      acc.s += Number(j.s) || 0;
      acc.t += Number(j.t) || 0;
      acc.n += Number(j.n) || 0;
      return acc;
    },
    { r: 0, s: 0, t: 0, n: 0 },
  );
}

// Status satu fase berdasarkan persen terhadap Inominal & batas overload
export function statusBebanFase(persen, batasOverload) {
  if (persen > batasOverload) {
    return { label: "OVERLOAD", color: "text-red-600 dark:text-red-400" };
  }
  if (persen < 30) {
    return { label: "UNDERLOAD", color: "text-amber-500 dark:text-amber-400" };
  }
  return { label: "NORMAL", color: "text-emerald-600 dark:text-emerald-400" };
}

// Keseimbangan beban antar fase R-S-T (deviasi maksimum thd rata-rata)
export function hitungKeseimbangan(r, s, t) {
  const avg = (r + s + t) / 3;
  if (avg === 0) return { persen: 0, label: "SEIMBANG" };
  const maxDev = Math.max(
    Math.abs(r - avg),
    Math.abs(s - avg),
    Math.abs(t - avg),
  );
  const persen = Number(((maxDev / avg) * 100).toFixed(2));
  return { persen, label: persen > 20 ? "TIDAK SEIMBANG" : "SEIMBANG" };
}
