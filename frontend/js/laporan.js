import {
  pengukuranList,
  garduList,
  pengukuranSiangList,
  pengukuranMalamList,
  kubikelList,
} from "./data.js";
import { showToast, closeModal } from "./helpers.js";
import { createKubikel, updateKubikel, deleteKubikelApi } from "./api.js";
import {
  fetchRekap,
  createRekap,
  updateRekap,
  deleteRekap,
} from "./rekapApi.js";
import { loadExcelJS, tambahSheetTabel } from "./master-gardu.js";

export let laporanMainTab = "rekap"; // 'rekap' | 'beban' | 'trafo' | 'kubikel' | 'gardu_lwl'
export let reportSubTab = "rekap"; // 'rekap' | 'bermasalah' | 'tertinggi'
export let reportSearch = "";
export let reportPenyulang = "Semua";

// ==========================================
// DAFTAR DATA REKAP (diisi dari backend)
// PENTING: jangan di-reassign pakai "=", selalu push()/splice()/edit index.
// ==========================================

export const rekapSemesterExtraList = [];
export const garduRekapList = [];
export const trafoRekapList = [];
export const garduLwlRekapList = [];
export const rekapLaporanGabunganList = [];
// Array yang SAMA dengan kubikelList di data.js (diisi dari main.js)
export let kubikelRekapList = kubikelList;

// ==========================================
// TAHUN REKAP AKTIF
// ==========================================

const TAHUN_STORAGE_KEY = "pln_daftar_tahun_dibuat";

function muatDaftarTahun(tahunDefault) {
  try {
    const saved = JSON.parse(localStorage.getItem(TAHUN_STORAGE_KEY));
    if (Array.isArray(saved) && saved.length) {
      return Array.from(new Set([...saved, tahunDefault]));
    }
  } catch (e) {}
  return [tahunDefault];
}

function simpanDaftarTahun() {
  localStorage.setItem(TAHUN_STORAGE_KEY, JSON.stringify(daftarTahunDibuat));
}

export let laporanTahunAktif = new Date().getFullYear();
export const TAHUN_SEMUA = "semua";
export let daftarTahunDibuat = muatDaftarTahun(laporanTahunAktif);
function tahunAktifNumerik() {
  return typeof laporanTahunAktif === "number"
    ? laporanTahunAktif
    : new Date().getFullYear();
}

function labelTahunAktif() {
  return laporanTahunAktif === TAHUN_SEMUA ? "Semua Tahun" : laporanTahunAktif;
}

function ambilSemuaTahunRekap() {
  const tahunSet = new Set(daftarTahunDibuat);
  if (typeof laporanTahunAktif === "number") tahunSet.add(laporanTahunAktif);
  const kumpulkan = (list) =>
    (list || []).forEach((item) => {
      if (item && item.tahun) tahunSet.add(Number(item.tahun));
    });

  kumpulkan(rekapSemesterExtraList);
  kumpulkan(garduRekapList);
  kumpulkan(trafoRekapList);
  kumpulkan(kubikelRekapList);
  kumpulkan(garduLwlRekapList);
  kumpulkan(rekapLaporanGabunganList);

  return Array.from(tahunSet).sort((a, b) => b - a);
}

function cocokTahunAktif(item) {
  if (laporanTahunAktif === TAHUN_SEMUA) return true;
  // Data lama yang belum punya tahun (NULL) dianggap tahun 2026 (default),
  // BUKAN ikut tahun yang lagi aktif — biar gak numpang ke semua tahun.
  const tahunItem = Number(item.tahun) || 2026;
  return tahunItem === laporanTahunAktif;
}
function filterBySearch(list, search) {
  if (!search) return list;
  const q = search.toLowerCase();
  return list.filter(
    (item) =>
      (item.garduInduk && item.garduInduk.toLowerCase().includes(q)) ||
      (item.penyulang && item.penyulang.toLowerCase().includes(q)) ||
      (item.id && String(item.id).toLowerCase().includes(q)),
  );
}

function filterByTahunDanSearch(list, search) {
  return filterBySearch(list.filter(cocokTahunAktif), search);
}

const samaId = (a, b) => String(a) === String(b);

// ==========================================
// RE-RENDER
// ==========================================

function rerenderLaporan() {
  if (window.render) {
    window.render();
    return;
  }
  const laporanContent = document.getElementById("laporan-content");
  if (laporanContent) {
    laporanContent.innerHTML = renderLaporanContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

export function setLaporanTahun(tahun) {
  laporanTahunAktif = tahun === TAHUN_SEMUA ? TAHUN_SEMUA : Number(tahun);
  if (
    typeof laporanTahunAktif === "number" &&
    !daftarTahunDibuat.includes(laporanTahunAktif)
  ) {
    daftarTahunDibuat.push(laporanTahunAktif);
    simpanDaftarTahun();
  }
  rerenderLaporan();
}

export function tambahTahunLaporan() {
  const usulan = tahunAktifNumerik() + 1;
  const input = window.prompt(
    "Buat halaman rekap untuk tahun berapa?",
    String(usulan),
  );
  if (!input) return;

  const tahunBaru = parseInt(input, 10);
  if (!tahunBaru || tahunBaru < 2000 || tahunBaru > 2100) {
    showToast("Tahun tidak valid.", "error");
    return;
  }

  laporanTahunAktif = tahunBaru;
  if (!daftarTahunDibuat.includes(tahunBaru)) {
    daftarTahunDibuat.push(tahunBaru);
    simpanDaftarTahun();
  }
  showToast(
    `Berpindah ke halaman rekap tahun ${tahunBaru}. Data tahun sebelumnya tetap tersimpan.`,
    "success",
  );
  rerenderLaporan();
}

// ==========================================
// SINKRONISASI DENGAN BACKEND
// ==========================================

const REKAP_LISTS = {
  "rekap-semester": rekapSemesterExtraList,
  "gardu-rekap": garduRekapList,
  "trafo-rekap": trafoRekapList,
  "gardu-lwl-rekap": garduLwlRekapList,
  "rekap-laporan-gabungan": rekapLaporanGabunganList,
};

export async function loadRekapData() {
  const keys = Object.keys(REKAP_LISTS);
  const hasil = await Promise.allSettled(keys.map((r) => fetchRekap(r)));
  const gagal = [];

  hasil.forEach((h, i) => {
    if (h.status === "fulfilled") {
      const list = REKAP_LISTS[keys[i]];
      list.splice(0, list.length, ...(h.value.data || []));
    } else {
      console.error("Gagal memuat", keys[i], h.reason);
      gagal.push(keys[i]);
    }
  });

  if (gagal.length) {
    showToast(`Gagal memuat data: ${gagal.join(", ")}`, "error");
  }
  rerenderLaporan();
}

let rekapMulaiDimuat = false;
function pastikanRekapTermuat() {
  if (rekapMulaiDimuat) return;
  rekapMulaiDimuat = true;
  loadRekapData();
}

async function simpanRekap({ resource, item, isEdit, payload, label }) {
  const list = REKAP_LISTS[resource];
  try {
    if (isEdit) {
      const result = await updateRekap(resource, item.id, payload);
      const idx = list.findIndex((r) => samaId(r.id, item.id));
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...(result.data || payload) };
      }
      showToast(`Data ${label} berhasil diperbarui!`, "success");
    } else {
      const result = await createRekap(resource, payload);
      list.push(result.data);
      showToast(`Data ${label} berhasil ditambahkan!`, "success");
    }
  } catch (err) {
    showToast("Gagal menyimpan data: " + err.message, "error");
    return;
  }
  closeModal();
  rerenderLaporan();
}

async function hapusRekap({ resource, id, label, konfirmasi }) {
  const list = REKAP_LISTS[resource];
  if (!list.some((r) => samaId(r.id, id))) return;
  if (!window.confirm(konfirmasi)) return;

  try {
    await deleteRekap(resource, id);
  } catch (err) {
    showToast("Gagal menghapus data: " + err.message, "error");
    return;
  }

  const idx = list.findIndex((r) => samaId(r.id, id));
  if (idx !== -1) list.splice(idx, 1);
  showToast(`Data ${label} dihapus.`, "success");
  rerenderLaporan();
}

// ==========================================
// KOMPONEN UI KECIL (biar modal tidak berulang-ulang)
// ==========================================

const INPUT_CLS =
  "w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100";
const SMALL_CLS =
  "w-full px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100";
const LABEL_CLS =
  "block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5";
const LABEL_SM_CLS =
  "block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1";

const nilai = (val) => (val === undefined || val === null ? "" : val);

function fieldHTML({
  label,
  id,
  type = "text",
  value = "",
  placeholder = "",
  extra = "",
}) {
  return `
    <div>
      <label class="${LABEL_CLS}">${label}</label>
      <input required id="${id}" type="${type}" ${extra} value="${nilai(value)}" placeholder="${placeholder}" class="${INPUT_CLS}" />
    </div>
  `;
}

function fieldTahunHTML(id, item, isEdit) {
  const v = isEdit ? item.tahun || tahunAktifNumerik() : tahunAktifNumerik();
  return fieldHTML({
    label: "Tahun",
    id,
    type: "number",
    value: v,
    extra: 'min="2000" max="2100"',
  });
}

function smallFieldHTML(label, id, value) {
  return `
    <div>
      <label class="${LABEL_SM_CLS}">${label}</label>
      <input id="${id}" type="number" min="0" value="${nilai(value)}" class="${SMALL_CLS}" />
    </div>
  `;
}

function modalShellHTML({ title, formId, maxW, isEdit, body }) {
  return `
    <div class="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4" onclick="if(event.target===this) closeModal()">
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full ${maxW} max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
          <h3 class="font-bold text-slate-800 dark:text-white">${title}</h3>
          <button onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>
        <form id="${formId}" class="p-5 space-y-4">
          ${body}
          <div class="flex items-center justify-end gap-3 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">Batal</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-sky-700 hover:bg-sky-800 text-white shadow-sm transition-colors">${isEdit ? "Simpan Perubahan" : "Tambah Data"}</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

// Pasang modal ke halaman & daftarkan handler submit.
function pasangModal(html, formId, onSubmit) {
  const container = document.getElementById("modal-container");
  if (!container) return;
  container.innerHTML = html;
  if (window.lucide) window.lucide.createIcons();
  document.getElementById(formId).addEventListener("submit", async (e) => {
    e.preventDefault();
    await onSubmit();
  });
}

const angka = (id) => Number(document.getElementById(id).value) || 0;
const teks = (id) => document.getElementById(id).value.trim();
const tahunDari = (id) =>
  Number(document.getElementById(id).value) || tahunAktifNumerik();

// Selector tahun yang dipasang di atas semua tab rekap
function renderTahunSelector() {
  const daftarTahun = ambilSemuaTahunRekap();

  return `
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-sky-900 text-white rounded-2xl px-4 sm:px-5 py-3.5 shadow-sm">
      <div class="flex items-center gap-2">
        <i data-lucide="calendar-days" class="w-4 h-4 text-sky-200 shrink-0"></i>
        <span class="text-xs font-semibold text-sky-200 whitespace-nowrap">Halaman Rekap Tahun:</span>
        <select
          onchange="setLaporanTahun(this.value)"
          class="px-3 py-1.5 rounded-lg text-sm font-black bg-white text-sky-900 focus:outline-none focus:ring-2 focus:ring-sky-300 cursor-pointer"
        >
          ${daftarTahun
            .map(
              (t) =>
                `<option value="${t}" ${t === laporanTahunAktif ? "selected" : ""}>${t}</option>`,
            )
            .join("")}
        </select>
      </div>
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <button
          onclick="exportRekapLaporanToExcel()"
          class="flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition-all shadow-sm w-full sm:w-auto"
          title="Export Gardu Rekap, Trafo Rekap, Kubikel Rekap, dan Gardu LWL Rekap dalam satu file Excel"
        >
          <i data-lucide="file-spreadsheet" class="w-3.5 h-3.5 shrink-0"></i>
          <span class="sm:hidden">Export Excel</span>
          <span class="hidden sm:inline">Export Rekap Laporan (Gardu/Trafo/Kubikel/LWL)</span>
        </button>
        <button
          onclick="tambahTahunLaporan()"
          class="flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 bg-sky-700 hover:bg-sky-600 text-white rounded-xl text-xs font-semibold transition-all shadow-sm w-full sm:w-auto"
        >
          <i data-lucide="calendar-plus" class="w-3.5 h-3.5 shrink-0"></i>
          <span class="sm:hidden">Tahun Baru</span>
          <span class="hidden sm:inline">Buat Halaman Tahun Baru</span>
        </button>
      </div>
    </div>
  `;
}
export function setLaporanMainTab(tab) {
  laporanMainTab = tab;
  if (window.render) window.render();
}

export function setReportSubTab(tab) {
  reportSubTab = tab;
  if (window.render) window.render();
}

export function handleReportSearch(val) {
  reportSearch = val;
  if (window.render) window.render();
}

export function handlePenyulangFilter(val) {
  reportPenyulang = val;
  if (window.render) window.render();
}

export function tinjauLaporan(id) {
  showToast(`Membuka detail pengukuran ID: ${id}`, "info");
}

function downloadCSV(filenamePrefix, csv) {
  const blob = new Blob([csv], { type: "text/csv" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.setAttribute("href", url);
  a.setAttribute(
    "download",
    `${filenamePrefix}_${new Date().toISOString().slice(0, 10)}.csv`,
  );
  a.click();
  showToast("File Excel/CSV berhasil diunduh!", "success");
}

// ==========================================
// EXPORT EXCEL REKAP PENGUKURAN (satu file, beberapa sheet)
// Tampilan sama seperti export Data Gardu (pakai tambahSheetTabel).
// Isi mengikuti tahun yang dipilih di atas.
// ==========================================

export async function exportRekapPengukuranToExcel() {
  const tglPendek = (val) => (val ? String(val).slice(0, 10) : "");
  const jamPendek = (val) => {
    if (!val) return "";
    const m = String(val).match(/T(\d{2}:\d{2})/);
    return m ? m[1] : String(val).slice(0, 5);
  };
  const persenAngka = (realisasi, total) => (total ? realisasi / total : 0);

  const semester = rekapSemesterExtraList.filter(cocokTahunAktif);
  const semua = pengukuranList.filter(
    (item) =>
      laporanTahunAktif === TAHUN_SEMUA ||
      getTahunFromTanggal(item.tanggal) === laporanTahunAktif,
  );
  const bermasalah = semua.filter((item) => item.status === "Bermasalah");
  const tertinggi = [...semua].sort(
    (a, b) => (b.bebanKva || 0) - (a.bebanKva || 0),
  );

  if (!semester.length && !semua.length) {
    showToast(
      `Tidak ada data rekap pengukuran tahun ${labelTahunAktif()} untuk diexport.`,
      "error",
    );
    return;
  }

  try {
    await loadExcelJS();
  } catch (err) {
    showToast(err.message, "error");
    return;
  }

  const tahunLabel = labelTahunAktif();
  const wb = new window.ExcelJS.Workbook();
  const PCT = "0.00%";

  // ===== SHEET 1: REKAP LAPORAN (per penyulang, semester) =====
  tambahSheetTabel(wb, {
    nama: "Rekap Laporan",
    judul: `ANALISIS REALISASI PENGUKURAN BEBAN GARDU — TAHUN ${tahunLabel}`,
    headerColor: "FF0C4A6E",
    columns: [
      { header: "No", width: 6 },
      { header: "Penyulang", width: 24, align: "left" },
      { header: "Jumlah Gardu", width: 12 },
      { header: "Siang Sem I Realisasi", width: 13 },
      { header: "Siang Sem I (%)", width: 12, numFmt: PCT },
      { header: "Siang Sem II Realisasi", width: 13 },
      { header: "Siang Sem II (%)", width: 12, numFmt: PCT },
      { header: "Malam Sem I Realisasi", width: 13 },
      { header: "Malam Sem I (%)", width: 12, numFmt: PCT },
      { header: "Malam Sem II Realisasi", width: 13 },
      { header: "Malam Sem II (%)", width: 12, numFmt: PCT },
    ],
    rows: semester.map((r, i) => [
      i + 1,
      r.penyulang ?? "",
      r.jumlahGardu ?? 0,
      r.siangS1 ?? 0,
      persenAngka(r.siangS1, r.jumlahGardu),
      r.siangS2 ?? 0,
      persenAngka(r.siangS2, r.jumlahGardu),
      r.malamS1 ?? 0,
      persenAngka(r.malamS1, r.jumlahGardu),
      r.malamS2 ?? 0,
      persenAngka(r.malamS2, r.jumlahGardu),
    ]),
  });

  // ===== SHEET 2-4: DATA PENGUKURAN (semua / bermasalah / beban tertinggi) =====
  const kolomPengukuran = [
    { header: "ID", width: 12 },
    { header: "No Gardu", width: 16 },
    { header: "Nama Gardu", width: 26, align: "left" },
    { header: "Penyulang", width: 18, align: "left" },
    { header: "Tanggal", width: 12 },
    { header: "Waktu", width: 8 },
    { header: "Tegangan (V)", width: 12 },
    { header: "Arus R (A)", width: 10 },
    { header: "Arus S (A)", width: 10 },
    { header: "Arus T (A)", width: 10 },
    { header: "Beban (kVA)", width: 11 },
    { header: "Kapasitas (%)", width: 12, numFmt: "0.0" },
    { header: "Status", width: 13 },
  ];
  const barisPengukuran = (p) => [
    String(p.id ?? ""),
    p.noGardu ?? "",
    p.namaGardu ?? "",
    p.penyulang ?? "",
    tglPendek(p.tanggal),
    jamPendek(p.waktu),
    p.tegangan ?? 0,
    p.arusR ?? 0,
    p.arusS ?? 0,
    p.arusT ?? 0,
    p.bebanKva ?? 0,
    p.bebanPersen ?? 0,
    p.status ?? "",
  ];

  tambahSheetTabel(wb, {
    nama: "Semua Pengukuran",
    judul: `REKAP DATA PENGUKURAN BEBAN GARDU — TAHUN ${tahunLabel}`,
    headerColor: "FF0369A1",
    columns: kolomPengukuran,
    rows: semua.map(barisPengukuran),
  });

  tambahSheetTabel(wb, {
    nama: "Gardu Bermasalah",
    judul: `GARDU BERMASALAH — TAHUN ${tahunLabel}`,
    headerColor: "FFB91C1C",
    columns: kolomPengukuran,
    rows: bermasalah.map(barisPengukuran),
  });

  tambahSheetTabel(wb, {
    nama: "Beban Tertinggi",
    judul: `BEBAN TERTINGGI — TAHUN ${tahunLabel}`,
    headerColor: "FFD97706",
    columns: kolomPengukuran,
    rows: tertinggi.map(barisPengukuran),
  });

  // Download
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `rekap-pengukuran-${tahunLabel}-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast(
    `Rekap pengukuran tahun ${tahunLabel} berhasil diexport.`,
    "success",
  );
}

// ==========================================
// EXPORT EXCEL REKAP LAPORAN GABUNGAN
// (Semester, Gardu, Trafo, Kubikel, Gardu LWL — 5 sheet dalam 1 file)
// PERBAIKAN: blok ini sebelumnya "yatim" (tanpa deklarasi function),
// memakai await di luar async function, dan memakai variabel
// gardu/trafo/kubikel/lwl yang tidak pernah didefinisikan.
// Sekarang dibungkus jadi fungsi sendiri dengan variabel yang benar.
// ==========================================

export async function exportRekapLaporanToExcel() {
  const tglPendek = (val) => (val ? String(val).slice(0, 10) : "");
  const jamPendek = (val) => {
    if (!val) return "";
    const m = String(val).match(/T(\d{2}:\d{2})/);
    return m ? m[1] : String(val).slice(0, 5);
  };
  const persenAngka = (realisasi, total) => (total ? realisasi / total : 0);

  const semester = rekapSemesterExtraList.filter(cocokTahunAktif);
  const gardu = garduRekapList.filter(cocokTahunAktif);
  const trafo = trafoRekapList.filter(cocokTahunAktif);
  const kubikel = kubikelRekapList.filter(cocokTahunAktif);
  const lwl = garduLwlRekapList.filter(cocokTahunAktif);

  if (
    !semester.length &&
    !gardu.length &&
    !trafo.length &&
    !kubikel.length &&
    !lwl.length
  ) {
    showToast(
      `Tidak ada data rekap laporan tahun ${labelTahunAktif()} untuk diexport.`,
      "error",
    );
    return;
  }

  try {
    await loadExcelJS();
  } catch (err) {
    showToast(err.message, "error");
    return;
  }

  const tahunLabel = labelTahunAktif();
  const wb = new window.ExcelJS.Workbook();
  const PCT = "0.00%";

  // ===== SHEET 1: REKAP SEMESTER PER PENYULANG =====
  tambahSheetTabel(wb, {
    nama: "Rekap Semester",
    judul: `ANALISIS REALISASI PENGUKURAN BEBAN GARDU — TAHUN ${tahunLabel}`,
    headerColor: "FF0C4A6E",
    columns: [
      { header: "No", width: 6 },
      { header: "Penyulang", width: 24, align: "left" },
      { header: "Jumlah Gardu", width: 12 },
      { header: "Siang Sem I Realisasi", width: 13 },
      { header: "Siang Sem I (%)", width: 12, numFmt: PCT },
      { header: "Siang Sem II Realisasi", width: 13 },
      { header: "Siang Sem II (%)", width: 12, numFmt: PCT },
      { header: "Malam Sem I Realisasi", width: 13 },
      { header: "Malam Sem I (%)", width: 12, numFmt: PCT },
      { header: "Malam Sem II Realisasi", width: 13 },
      { header: "Malam Sem II (%)", width: 12, numFmt: PCT },
    ],
    rows: semester.map((r, i) => [
      i + 1,
      r.penyulang ?? "",
      r.jumlahGardu ?? 0,
      r.siangS1 ?? 0,
      persenAngka(r.siangS1, r.jumlahGardu),
      r.siangS2 ?? 0,
      persenAngka(r.siangS2, r.jumlahGardu),
      r.malamS1 ?? 0,
      persenAngka(r.malamS1, r.jumlahGardu),
      r.malamS2 ?? 0,
      persenAngka(r.malamS2, r.jumlahGardu),
    ]),
  });

  // ===== SHEET 2: GARDU REKAP =====
  const tg = hitungTotalSemuaGardu(gardu);
  tambahSheetTabel(wb, {
    nama: "Gardu Rekap",
    judul: `GARDU REKAP — TAHUN ${tahunLabel}`,
    headerColor: "FF1D4ED8",
    columns: [
      { header: "No", width: 6 },
      { header: "Tahun", width: 8 },
      { header: "Gardu Induk", width: 24, align: "left" },
      { header: "Trafo", width: 8 },
      { header: "Daya", width: 9 },
      { header: "Penyulang", width: 20, align: "left" },
      { header: "Tembok", width: 9 },
      { header: "Portal", width: 9 },
      { header: "Cantol", width: 9 },
      { header: "Kios", width: 9 },
      { header: "Garkom", width: 9 },
      { header: "Garpor", width: 9 },
      { header: "Total", width: 9 },
    ],
    rows: gardu.map((r, i) => [
      toRomawi(i + 1),
      r.tahun || tahunAktifNumerik(),
      r.garduInduk ?? "",
      r.trafo ?? 0,
      r.daya ?? 0,
      r.penyulang ?? "",
      r.tembok ?? 0,
      r.portal ?? 0,
      r.cantol ?? 0,
      r.kios ?? 0,
      r.garkom ?? 0,
      r.garpor ?? 0,
      hitungTotalKonstruksi(r),
    ]),
    footer: gardu.length
      ? [
          "JUMLAH TOTAL",
          "",
          "",
          "",
          "",
          "",
          tg.tembok,
          tg.portal,
          tg.cantol,
          tg.kios,
          tg.garkom,
          tg.garpor,
          tg.total,
        ]
      : null,
  });

  // ===== SHEET 3: TRAFO REKAP =====
  const tt = hitungTotalSemuaTrafoRekap(trafo);
  tambahSheetTabel(wb, {
    nama: "Trafo Rekap",
    judul: `TRAFO REKAP — TAHUN ${tahunLabel}`,
    headerColor: "FF047857",
    columns: [
      { header: "No", width: 6 },
      { header: "Tahun", width: 8 },
      { header: "Gardu Induk", width: 24, align: "left" },
      { header: "Trafo", width: 8 },
      { header: "Daya", width: 9 },
      { header: "Penyulang", width: 20, align: "left" },
      { header: "630 kVA", width: 9 },
      { header: "500 kVA", width: 9 },
      { header: "400 kVA", width: 9 },
      { header: "315 kVA", width: 9 },
      { header: "250 kVA", width: 9 },
      { header: "200 kVA", width: 9 },
      { header: "160 kVA", width: 9 },
      { header: "100 kVA", width: 9 },
      { header: "50 kVA", width: 9 },
      { header: "25 kVA", width: 9 },
      { header: "Total Trafo (Unit)", width: 12 },
      { header: "KVA Total", width: 14, numFmt: "#,##0.0" },
    ],
    rows: trafo.map((r, i) => [
      toRomawi(i + 1),
      r.tahun || tahunAktifNumerik(),
      r.garduInduk ?? "",
      r.trafo ?? 0,
      r.daya ?? 0,
      r.penyulang ?? "",
      r.kap630 ?? 0,
      r.kap500 ?? 0,
      r.kap400 ?? 0,
      r.kap315 ?? 0,
      r.kap250 ?? 0,
      r.kap200 ?? 0,
      r.kap160 ?? 0,
      r.kap100 ?? 0,
      r.kap50 ?? 0,
      r.kap25 ?? 0,
      hitungTotalUnitTrafo(r),
      hitungTotalDayaTrafo(r),
    ]),
    footer: trafo.length
      ? [
          "JUMLAH TOTAL",
          "",
          "",
          "",
          "",
          "",
          tt.kap630,
          tt.kap500,
          tt.kap400,
          tt.kap315,
          tt.kap250,
          tt.kap200,
          tt.kap160,
          tt.kap100,
          tt.kap50,
          tt.kap25,
          tt.totalUnit,
          tt.totalDaya,
        ]
      : null,
  });

  // ===== SHEET 4: KUBIKEL REKAP =====
  const tk = hitungTotalSemuaKubikel(kubikel);
  tambahSheetTabel(wb, {
    nama: "Kubikel Rekap",
    judul: `KUBIKEL REKAP — TAHUN ${tahunLabel}`,
    headerColor: "FF1E3A8A",
    columns: [
      { header: "No", width: 6 },
      { header: "Tahun", width: 8 },
      { header: "Gardu Induk", width: 24, align: "left" },
      { header: "Trafo", width: 8 },
      { header: "Daya", width: 9 },
      { header: "Penyulang", width: 20, align: "left" },
      { header: "IM/LBS", width: 9 },
      { header: "CM/VT", width: 9 },
      { header: "PB", width: 8 },
      { header: "PGDB / DM1A", width: 12 },
      { header: "Total", width: 9 },
    ],
    rows: kubikel.map((r, i) => [
      toRomawi(i + 1),
      r.tahun || tahunAktifNumerik(),
      r.garduInduk ?? "",
      r.trafo ?? 0,
      r.daya ?? 0,
      r.penyulang ?? "",
      r.imLbs ?? 0,
      r.cmVt ?? 0,
      r.pb ?? 0,
      r.pgdbDm1a ?? 0,
      hitungTotalKubikel(r),
    ]),
    footer: kubikel.length
      ? [
          "JUMLAH TOTAL",
          "",
          "",
          "",
          "",
          "",
          tk.imLbs,
          tk.cmVt,
          tk.pb,
          tk.pgdbDm1a,
          tk.total,
        ]
      : null,
  });

  // ===== SHEET 5: GARDU LWL REKAP =====
  const tl = hitungTotalSemuaGarduLwl(lwl);
  tambahSheetTabel(wb, {
    nama: "Gardu LWL Rekap",
    judul: `GARDU LWL REKAP — TAHUN ${tahunLabel}`,
    headerColor: "FF334155",
    columns: [
      { header: "No", width: 6 },
      { header: "Tahun", width: 8 },
      { header: "Nama", width: 22, align: "left" },
      { header: "Uraian Nama Gardu", width: 30, align: "left" },
      { header: "Jenis", width: 10 },
      { header: "Alamat", width: 28, align: "left" },
      { header: "Kab", width: 12 },
      { header: "Kap (kVA)", width: 10 },
      { header: "Nomor", width: 14 },
      { header: "Merk", width: 14 },
      { header: "THN Pembuatan", width: 12 },
      { header: "Tanggal", width: 12 },
      { header: "Jam", width: 8 },
      { header: "Penyulang", width: 16, align: "left" },
      { header: "Jml Gardu", width: 10 },
      { header: "Jml Trafo", width: 10 },
      { header: "LBS Manual", width: 10 },
      { header: "LBS Motorized", width: 11 },
      { header: "Recloser", width: 10 },
      { header: "Fuse Cut Out", width: 11 },
      { header: "Status Rekap", width: 18 },
    ],
    rows: lwl.map((r, i) => [
      toRomawi(i + 1),
      r.tahun || tahunAktifNumerik(),
      r.nama ?? "",
      r.uraianNamaGardu ?? "",
      r.jenis ?? "",
      r.alamat ?? "",
      r.kab ?? "",
      r.kap ?? 0,
      String(r.nomor ?? ""),
      r.merk ?? "",
      String(r.thnPembuatan ?? ""),
      tglPendek(r.tanggal),
      jamPendek(r.jam),
      r.penyulang ?? "",
      r.jmlGardu ?? 0,
      r.jmlTrafo ?? 0,
      r.lbsManual ?? 0,
      r.lbsMotorized ?? 0,
      r.recloser ?? 0,
      r.fuseCutOut ?? 0,
      r.statusRekap ?? "",
    ]),
    footer: lwl.length
      ? [
          "JUMLAH TOTAL",
          ...Array(13).fill(""),
          tl.jmlGardu,
          tl.jmlTrafo,
          tl.lbsManual,
          tl.lbsMotorized,
          tl.recloser,
          tl.fuseCutOut,
          "",
        ]
      : null,
  });

  // ===== SHEET 6: REKAP LAPORAN GABUNGAN (JTM + Gardu + Trafo) =====
  const gabungan = rekapLaporanGabunganList.filter(cocokTahunAktif);
  const tg2 = hitungTotalSemuaRekapGabungan(gabungan);

  tambahSheetTabel(wb, {
    nama: "Rekap Laporan Gabungan",
    judul: `REKAP LAPORAN GABUNGAN (JTM/GARDU/TRAFO) — TAHUN ${tahunLabel}`,
    headerColor: "FF15803D",
    columns: [
      { header: "No", width: 6 },
      { header: "Gardu Induk", width: 24, align: "left" },
      { header: "Trafo", width: 8 },
      { header: "Daya (MW)", width: 10 },
      { header: "Penyulang", width: 18, align: "left" },
      // JTM
      ...RG_JTM_KOLOM.map((k) => ({
        header: k.label,
        width: 12,
        numFmt: "0.000",
      })),
      { header: "JTM Total", width: 12, numFmt: "0.000" },
      // Gardu
      ...RG_GARDU_KOLOM.map((k) => ({ header: k.label, width: 9 })),
      { header: "Gardu Total", width: 11 },
      // Trafo
      ...RG_TRAFO_KOLOM.map((k) => ({ header: `${k.label} kVA`, width: 9 })),
      { header: "Trafo Total", width: 11 },
    ],
    rows: gabungan.map((r, i) => [
      i + 1,
      r.garduInduk ?? "",
      r.trafo ?? 0,
      r.daya ?? 0,
      r.penyulang ?? "",
      ...RG_JTM_KOLOM.map((k) => Number(r[k.key]) || 0),
      hitungTotalJTM(r),
      ...RG_GARDU_KOLOM.map((k) => r[k.key] || 0),
      hitungTotalGarduGab(r),
      ...RG_TRAFO_KOLOM.map((k) => r[k.key] || 0),
      hitungTotalTrafoGab(r),
    ]),
    footer: gabungan.length
      ? [
          "JUMLAH TOTAL",
          "",
          "",
          "",
          "",
          ...RG_JTM_KOLOM.map((k) => tg2[k.key]),
          tg2.jtmTotal,
          ...RG_GARDU_KOLOM.map((k) => tg2[k.key]),
          tg2.garduTotal,
          ...RG_TRAFO_KOLOM.map((k) => tg2[k.key]),
          tg2.trafoTotal,
        ]
      : null,
  });

  // Download
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `rekap-laporan-${tahunLabel}-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast(`Rekap laporan tahun ${tahunLabel} berhasil diexport.`, "success");
}

export function exportToCSV() {
  let csv =
    "ID Pengukuran,No Gardu,Nama Gardu,Penyulang,Tanggal,Waktu,Tegangan(V),Arus R,Arus S,Arus T,Beban(kVA),Kapasitas(%),Status\n";

  pengukuranList.forEach((item) => {
    csv += `${item.id},"${item.noGardu}","${item.namaGardu}","${item.penyulang}",${item.tanggal},${item.waktu || ""},${item.tegangan},${item.arusR},${item.arusS},${item.arusT},${item.bebanKva},${item.bebanPersen},${item.status}\n`;
  });

  downloadCSV("Laporan_Rekap_PLN", csv);
}

export function getFilteredPengukuranHTML() {
  let list = [...pengukuranList];

  if (laporanTahunAktif !== TAHUN_SEMUA) {
    list = list.filter(
      (item) => getTahunFromTanggal(item.tanggal) === laporanTahunAktif,
    );
  }

  if (reportSubTab === "bermasalah") {
    list = list.filter((item) => item.status === "Bermasalah");
  } else if (reportSubTab === "tertinggi") {
    list.sort((a, b) => b.bebanKva - a.bebanKva);
  }

  if (reportSearch) {
    const q = reportSearch.toLowerCase();
    list = list.filter(
      (item) =>
        String(item.id).toLowerCase().includes(q) ||
        item.noGardu.toLowerCase().includes(q) ||
        item.namaGardu.toLowerCase().includes(q) ||
        (item.petugas && item.petugas.toLowerCase().includes(q)),
    );
  }

  if (reportPenyulang !== "Semua") {
    list = list.filter((item) => item.penyulang.includes(reportPenyulang));
  }

  if (list.length === 0) {
    return `
      <tr>
        <td colspan="8" class="p-6 text-center text-slate-400 italic">
          Data laporan tidak ditemukan.
        </td>
      </tr>
    `;
  }

  return list
    .map((item) => {
      const isOverload = item.status === "Bermasalah";
      const statusBadge = isOverload
        ? `<span class="px-3 py-1 rounded-full text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400">Bermasalah</span>`
        : `<span class="px-3 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">Normal</span>`;

      return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
        <td class="p-3.5 font-medium text-slate-500">${item.id}</td>
        <td class="p-3.5">
          <div class="font-bold text-sky-700 dark:text-sky-400">${item.noGardu} - ${item.namaGardu}</div>
          <div class="text-[11px] text-slate-400">${item.penyulang}</div>
        </td>
        <td class="p-3.5">${item.tanggal} <span class="text-slate-400">(${item.waktu || "00:00"})</span></td>
        <td class="p-3.5 font-semibold">${item.tegangan} V</td>
        <td class="p-3.5">
          <span class="text-red-600 font-bold">${item.arusR}</span> /
          <span class="text-amber-600 font-bold">${item.arusS}</span> /
          <span class="text-sky-600 font-bold">${item.arusT}</span>
        </td>
        <td class="p-3.5">
          <div class="font-bold">${item.bebanKva} kVA</div>
          <div class="text-[11px] ${isOverload ? "text-red-600 font-bold" : "text-slate-400"}">${item.bebanPersen}% Capacity</div>
        </td>
        <td class="p-3.5">${statusBadge}</td>
        <td class="p-3.5 text-center">
          <button onclick="tinjauLaporan('${item.id}')" class="px-3 py-1.5 bg-sky-50 dark:bg-slate-700 text-sky-600 dark:text-sky-300 hover:bg-sky-100 text-xs font-semibold rounded-lg transition-all">
            Tinjau
          </button>
        </td>
      </tr>
    `;
    })
    .join("");
}

// ==========================================
// REKAP SEMESTER PER PENYULANG (SIANG/MALAM)
// ==========================================

function getSemesterFromTanggal(tanggal) {
  if (!tanggal) return null;
  const bulan = parseInt(String(tanggal).split("-")[1], 10);
  if (!bulan) return null;
  return bulan <= 6 ? 1 : 2;
}

function getTahunFromTanggal(tanggal) {
  if (!tanggal) return null;
  const tahun = parseInt(String(tanggal).split("-")[0], 10);
  return tahun || null;
}

function formatPersen(realisasi, total) {
  if (!total) return "0,00%";
  return ((realisasi / total) * 100).toFixed(2).replace(".", ",") + "%";
}

function recordMasukPenyulang(record, group) {
  if (record.penyulang) return record.penyulang === group.penyulang;
  return group.gardus.some(
    (g) =>
      g.id === record.noGardu ||
      g.idNama === record.noGardu ||
      g.kepanjangan === record.noGardu,
  );
}

function getPenyulangGroups() {
  let groups = rekapSemesterExtraList.filter(cocokTahunAktif).map((extra) => ({
    penyulang: extra.penyulang,
    gardus: [],
    isManual: true,
    manualId: extra.id,
    manualJumlahGardu: extra.jumlahGardu,
    manualSiangS1: extra.siangS1,
    manualSiangS2: extra.siangS2,
    manualMalamS1: extra.malamS1,
    manualMalamS2: extra.malamS2,
  }));

  if (reportPenyulang !== "Semua") {
    groups = groups.filter((grp) => grp.penyulang.includes(reportPenyulang));
  }
  if (reportSearch) {
    const q = reportSearch.toLowerCase();
    groups = groups.filter((grp) => grp.penyulang.toLowerCase().includes(q));
  }

  return groups.map((grp) => {
    if (grp.isManual) {
      return {
        penyulang: grp.penyulang,
        jumlahGardu: grp.manualJumlahGardu,
        siangS1: grp.manualSiangS1,
        siangS2: grp.manualSiangS2,
        malamS1: grp.manualMalamS1,
        malamS2: grp.manualMalamS2,
        isManual: true,
        manualId: grp.manualId,
      };
    }

    const jumlahGardu = grp.gardus.length;

    const hitung = (list, semester) =>
      list.filter(
        (r) =>
          recordMasukPenyulang(r, grp) &&
          (laporanTahunAktif === TAHUN_SEMUA ||
            getTahunFromTanggal(r.tanggal) === laporanTahunAktif) &&
          getSemesterFromTanggal(r.tanggal) === semester,
      ).length;

    return {
      penyulang: grp.penyulang,
      jumlahGardu,
      siangS1: hitung(pengukuranSiangList, 1),
      siangS2: hitung(pengukuranSiangList, 2),
      malamS1: hitung(pengukuranMalamList, 1),
      malamS2: hitung(pengukuranMalamList, 2),
      isManual: false,
    };
  });
}

function getRekapSemesterHTML() {
  const groups = getPenyulangGroups();

  if (groups.length === 0) {
    return `
      <tr>
        <td colspan="9" class="p-6 text-center text-slate-400 italic">
          Data penyulang tidak ditemukan.
        </td>
      </tr>
    `;
  }

  const CELL = "p-2.5 border border-slate-200 dark:border-slate-700";

  return groups
    .map((grp, idx) => {
      const aksiCell = `
  <button onclick="editRekapSemester('${grp.manualId}')" class="text-sky-600 hover:text-sky-800 dark:text-sky-400" title="Edit">
    <i data-lucide="pencil" class="w-4 h-4"></i>
  </button>
  <button onclick="hapusRekapSemester('${grp.manualId}')" class="text-red-500 hover:text-red-700 dark:text-red-400" title="Hapus">
    <i data-lucide="trash-2" class="w-4 h-4"></i>
  </button>
`;
      return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30">
        <td rowspan="2" class="${CELL} text-center font-semibold align-middle">${idx + 1}</td>
        <td rowspan="2" class="${CELL} font-bold text-sky-700 dark:text-sky-400 align-middle">${grp.penyulang}</td>
        <td class="${CELL} text-center font-bold bg-cyan-300 text-slate-900">SIANG</td>
        <td rowspan="2" class="${CELL} text-center font-bold align-middle">${grp.jumlahGardu}</td>
        <td class="${CELL} text-center">${grp.siangS1}</td>
        <td class="${CELL} text-center">${formatPersen(grp.siangS1, grp.jumlahGardu)}</td>
        <td class="${CELL} text-center">${grp.siangS2}</td>
        <td class="${CELL} text-center">${formatPersen(grp.siangS2, grp.jumlahGardu)}</td>
        <td rowspan="2" class="${CELL} text-center align-middle">
          <div class="flex items-center justify-center gap-2">${aksiCell}</div>
        </td>
      </tr>
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30">
        <td class="${CELL} text-center font-bold bg-orange-400 text-slate-900">MALAM</td>
        <td class="${CELL} text-center">${grp.malamS1}</td>
        <td class="${CELL} text-center">${formatPersen(grp.malamS1, grp.jumlahGardu)}</td>
        <td class="${CELL} text-center">${grp.malamS2}</td>
        <td class="${CELL} text-center">${formatPersen(grp.malamS2, grp.jumlahGardu)}</td>
      </tr>
    `;
    })
    .join("");
}

function renderRekapSemesterTable() {
  return `
    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse border border-slate-200 dark:border-slate-700">
        <thead>
          <tr class="bg-sky-900 text-white text-[11px] uppercase tracking-wider">
            <th rowspan="2" class="p-3 border border-sky-800 align-middle">NO</th>
            <th rowspan="2" class="p-3 border border-sky-800 align-middle">PENYULANG</th>
            <th rowspan="2" class="p-3 border border-sky-800 align-middle">SIANG/MALAM</th>
            <th rowspan="2" class="p-3 border border-sky-800 align-middle">JUMLAH GARDU</th>
            <th colspan="2" class="p-3 border border-sky-800 text-center">SEMESTER I (JAN - JUNI)</th>
            <th colspan="2" class="p-3 border border-sky-800 text-center">SEMESTER II (JULI - DES)</th>
            <th rowspan="2" class="p-3 border border-sky-800 align-middle">AKSI</th>
          </tr>
          <tr class="bg-sky-800 text-white text-[10px] uppercase tracking-wider">
            <th class="p-2 border border-sky-700 text-center">REALISASI</th>
            <th class="p-2 border border-sky-700 text-center">PERSENTASE</th>
            <th class="p-2 border border-sky-700 text-center">REALISASI</th>
            <th class="p-2 border border-sky-700 text-center">PERSENTASE</th>
          </tr>
        </thead>
        <tbody class="text-xs text-slate-700 dark:text-slate-200">
          ${getRekapSemesterHTML()}
        </tbody>
      </table>
    </div>
  `;
}

export function openAddRekapSemesterModal() {
  renderRekapSemesterModal(null);
}

export function editRekapSemester(id) {
  const item = rekapSemesterExtraList.find((r) => samaId(r.id, id));
  if (!item) {
    showToast("Data Rekap Laporan tidak ditemukan.", "error");
    return;
  }
  renderRekapSemesterModal(item);
}

export function renderRekapSemesterModal(item) {
  const isEdit = !!item;

  const body = `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      ${fieldHTML({ label: "Penyulang", id: "rs-penyulang", value: isEdit ? item.penyulang : "", placeholder: "GADA" })}
      ${fieldTahunHTML("rs-tahun", item, isEdit)}
    </div>
    ${fieldHTML({ label: "Jumlah Gardu", id: "rs-jumlahGardu", type: "number", value: isEdit ? item.jumlahGardu : "", placeholder: "10", extra: 'min="0"' })}
    <div>
      <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Realisasi Siang</p>
      <div class="grid grid-cols-2 gap-2">
        ${smallFieldHTML("Semester I", "rs-siangS1", isEdit ? item.siangS1 : 0)}
        ${smallFieldHTML("Semester II", "rs-siangS2", isEdit ? item.siangS2 : 0)}
      </div>
    </div>
    <div>
      <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Realisasi Malam</p>
      <div class="grid grid-cols-2 gap-2">
        ${smallFieldHTML("Semester I", "rs-malamS1", isEdit ? item.malamS1 : 0)}
        ${smallFieldHTML("Semester II", "rs-malamS2", isEdit ? item.malamS2 : 0)}
      </div>
    </div>
  `;

  pasangModal(
    modalShellHTML({
      title: isEdit ? "Edit Rekap Laporan" : "Tambah Rekap Laporan",
      formId: "form-rekap-semester",
      maxW: "max-w-lg",
      isEdit,
      body,
    }),
    "form-rekap-semester",
    async () => {
      const payload = {
        penyulang: teks("rs-penyulang"),
        tahun: tahunDari("rs-tahun"),
        jumlahGardu: angka("rs-jumlahGardu"),
        siangS1: angka("rs-siangS1"),
        siangS2: angka("rs-siangS2"),
        malamS1: angka("rs-malamS1"),
        malamS2: angka("rs-malamS2"),
      };

      await simpanRekap({
        resource: "rekap-semester",
        item,
        isEdit,
        payload,
        label: `Rekap Laporan ${payload.penyulang}`,
      });
    },
  );
}

export function hapusRekapSemester(id) {
  const item = rekapSemesterExtraList.find((r) => samaId(r.id, id));
  if (!item) return;
  return hapusRekap({
    resource: "rekap-semester",
    id,
    label: "Rekap Laporan",
    konfirmasi: `Hapus data rekap "${item.penyulang}"?`,
  });
}

// ==========================================
// TOOLBAR & UTIL BERSAMA
// ==========================================

function toRomawi(num) {
  const romanMap = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let sisa = num;
  let hasil = "";
  for (const [value, simbol] of romanMap) {
    while (sisa >= value) {
      hasil += simbol;
      sisa -= value;
    }
  }
  return hasil;
}

function renderExportSearchToolbar({
  searchValue,
  searchHandler,
  searchPlaceholder,
  exportHandler,
  addHandler,
  addLabel,
}) {
  return `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="relative w-full sm:max-w-xl">
        <i data-lucide="search" class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
        <input
          type="text"
          value="${searchValue}"
          oninput="${searchHandler}(this.value)"
          placeholder="${searchPlaceholder}"
          class="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100"
        />
      </div>
      <div class="flex items-center gap-2 flex-wrap justify-end">
        <button onclick="${exportHandler}()" class="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-all shadow-sm whitespace-nowrap">
          <i data-lucide="file-spreadsheet" class="w-4 h-4"></i>
          Export Excel
        </button>
        <button onclick="${addHandler}()" class="flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-700 hover:bg-sky-800 text-white rounded-xl text-sm font-semibold transition-all shadow-sm whitespace-nowrap">
          <i data-lucide="plus" class="w-4 h-4"></i>
          ${addLabel}
        </button>
      </div>
    </div>
  `;
}

function aksiButtonsHTML(editFn, hapusFn, id) {
  return `
    <div class="flex items-center justify-center gap-2">
      <button onclick="${editFn}('${id}')" class="text-sky-600 hover:text-sky-800 dark:text-sky-400" title="Edit">
        <i data-lucide="pencil" class="w-4 h-4"></i>
      </button>
      <button onclick="${hapusFn}('${id}')" class="text-red-500 hover:text-red-700 dark:text-red-400" title="Hapus">
        <i data-lucide="trash-2" class="w-4 h-4"></i>
      </button>
    </div>
  `;
}

function kosongRowHTML(colspan, teksKosong) {
  return `
    <tr>
      <td colspan="${colspan}" class="p-6 text-center text-slate-400 italic">
        ${teksKosong} tahun ${labelTahunAktif()} tidak ditemukan.
      </td>
    </tr>
  `;
}

// Field umum: Gardu Induk, Penyulang, Trafo, Daya, Tahun (dipakai Gardu/Trafo/Kubikel)
function fieldUmumGarduHTML(prefix, item, isEdit) {
  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      ${fieldHTML({ label: "Gardu Induk", id: `${prefix}-garduInduk`, value: isEdit ? item.garduInduk : "", placeholder: "BOGOR BARU" })}
      ${fieldHTML({ label: "Penyulang", id: `${prefix}-penyulang`, value: isEdit ? item.penyulang : "", placeholder: "GADA" })}
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      ${fieldHTML({ label: "Trafo", id: `${prefix}-trafo`, type: "number", value: isEdit ? item.trafo : "", placeholder: "4", extra: 'min="0"' })}
      ${fieldHTML({ label: "Daya (kVA)", id: `${prefix}-daya`, type: "number", value: isEdit ? item.daya : "", placeholder: "60", extra: 'min="0"' })}
      ${fieldTahunHTML(`${prefix}-tahun`, item, isEdit)}
    </div>
  `;
}

function payloadUmumGardu(prefix) {
  return {
    garduInduk: teks(`${prefix}-garduInduk`),
    trafo: angka(`${prefix}-trafo`),
    daya: angka(`${prefix}-daya`),
    penyulang: teks(`${prefix}-penyulang`),
    tahun: tahunDari(`${prefix}-tahun`),
  };
}

// ==========================================
// GARDU REKAP (Gardu Induk x Konstruksi)
// ==========================================

export let garduRekapSearch = "";
export let garduRekapWilayah = "LEUWILIANG";

export function handleGarduRekapSearch(val) {
  garduRekapSearch = val;
  rerenderLaporan();
}

function hitungTotalKonstruksi(item) {
  return (
    (item.tembok || 0) +
    (item.portal || 0) +
    (item.cantol || 0) +
    (item.kios || 0) +
    (item.garkom || 0) +
    (item.garpor || 0)
  );
}

export function exportGarduRekapToCSV() {
  let csv =
    "No,Tahun,Gardu Induk,Trafo,Daya,Penyulang,Tembok,Portal,Cantol,Kios,Garkom,Garpor,Total\n";
  filterByTahunDanSearch(garduRekapList, garduRekapSearch).forEach(
    (item, idx) => {
      csv += `${idx + 1},${item.tahun || tahunAktifNumerik()},"${item.garduInduk}",${item.trafo},${item.daya},"${item.penyulang}",${item.tembok},${item.portal},${item.cantol},${item.kios},${item.garkom},${item.garpor},${hitungTotalKonstruksi(item)}\n`;
    },
  );
  downloadCSV(`Gardu_Rekap_PLN_${labelTahunAktif()}`, csv);
}

function hitungTotalSemuaGardu(list) {
  return (list || garduRekapList).reduce(
    (acc, item) => {
      acc.tembok += item.tembok || 0;
      acc.portal += item.portal || 0;
      acc.cantol += item.cantol || 0;
      acc.kios += item.kios || 0;
      acc.garkom += item.garkom || 0;
      acc.garpor += item.garpor || 0;
      acc.total += hitungTotalKonstruksi(item);
      return acc;
    },
    {
      tembok: 0,
      portal: 0,
      cantol: 0,
      kios: 0,
      garkom: 0,
      garpor: 0,
      total: 0,
    },
  );
}

export function openAddGarduRekapModal() {
  renderGarduRekapModal(null);
}

export function editGarduRekap(id) {
  const item = garduRekapList.find((g) => samaId(g.id, id));
  if (!item) {
    showToast("Data Gardu Rekap tidak ditemukan.", "error");
    return;
  }
  renderGarduRekapModal(item);
}

export function renderGarduRekapModal(item) {
  const isEdit = !!item;
  const g = (k) => (isEdit ? item[k] : 0);

  const body = `
    ${fieldUmumGarduHTML("gr", item, isEdit)}
    <div>
      <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Jumlah Konstruksi</p>
      <div class="grid grid-cols-3 sm:grid-cols-6 gap-2">
        ${smallFieldHTML("Tembok", "gr-tembok", g("tembok"))}
        ${smallFieldHTML("Portal", "gr-portal", g("portal"))}
        ${smallFieldHTML("Cantol", "gr-cantol", g("cantol"))}
        ${smallFieldHTML("Kios", "gr-kios", g("kios"))}
        ${smallFieldHTML("Garkom", "gr-garkom", g("garkom"))}
        ${smallFieldHTML("Garpor", "gr-garpor", g("garpor"))}
      </div>
    </div>
  `;

  pasangModal(
    modalShellHTML({
      title: isEdit ? "Edit Gardu Rekap" : "Tambah Gardu Rekap",
      formId: "form-gardu-rekap",
      maxW: "max-w-2xl",
      isEdit,
      body,
    }),
    "form-gardu-rekap",
    async () => {
      const payload = {
        ...payloadUmumGardu("gr"),
        tembok: angka("gr-tembok"),
        portal: angka("gr-portal"),
        cantol: angka("gr-cantol"),
        kios: angka("gr-kios"),
        garkom: angka("gr-garkom"),
        garpor: angka("gr-garpor"),
      };

      await simpanRekap({
        resource: "gardu-rekap",
        item,
        isEdit,
        payload,
        label: `Gardu Rekap ${payload.garduInduk}`,
      });
    },
  );
}

export function hapusGarduRekap(id) {
  const item = garduRekapList.find((g) => samaId(g.id, id));
  if (!item) return;
  return hapusRekap({
    resource: "gardu-rekap",
    id,
    label: "Gardu Rekap",
    konfirmasi: `Hapus data rekap "${item.garduInduk} - ${item.penyulang}"?`,
  });
}

function getGarduRekapRowsHTML() {
  const list = filterByTahunDanSearch(garduRekapList, garduRekapSearch);
  if (list.length === 0) return kosongRowHTML(14, "Data Gardu Rekap");

  const td = "p-3.5 text-center text-slate-600 dark:text-slate-300";

  return list
    .map((item, idx) => {
      return `
      <tr class="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
        <td class="p-3.5 text-center font-semibold text-slate-500">${toRomawi(idx + 1)}</td>
        <td class="p-3.5 text-center text-slate-500 dark:text-slate-400">${item.tahun || tahunAktifNumerik()}</td>
        <td class="p-3.5 font-bold text-slate-800 dark:text-slate-100">${item.garduInduk}</td>
        <td class="p-3.5 text-center text-amber-600 font-bold">${item.trafo}</td>
        <td class="p-3.5 text-center text-slate-700 dark:text-slate-200">${item.daya}</td>
        <td class="p-3.5 font-bold text-sky-700 dark:text-sky-400">${item.penyulang}</td>
        <td class="${td}">${item.tembok}</td>
        <td class="${td}">${item.portal}</td>
        <td class="${td}">${item.cantol}</td>
        <td class="${td}">${item.kios}</td>
        <td class="${td}">${item.garkom}</td>
        <td class="${td}">${item.garpor}</td>
        <td class="p-3.5 text-center font-black text-sky-700 dark:text-sky-400 bg-slate-50 dark:bg-slate-700/40">${hitungTotalKonstruksi(item)}</td>
        <td class="p-3.5 text-center">${aksiButtonsHTML("editGarduRekap", "hapusGarduRekap", item.id)}</td>
      </tr>
    `;
    })
    .join("");
}

function getGarduRekapFooterHTML() {
  const list = filterByTahunDanSearch(garduRekapList, garduRekapSearch);
  if (list.length === 0) return "";

  const t = hitungTotalSemuaGardu(list);
  const td = "p-3.5 text-center text-slate-800 dark:text-slate-100";

  return `
    <tr class="bg-yellow-100 dark:bg-yellow-900/30 font-bold">
      <td colspan="6" class="p-3.5 text-right text-slate-700 dark:text-slate-100">JUMLAH TOTAL:</td>
      <td class="${td}">${t.tembok}</td>
      <td class="${td}">${t.portal}</td>
      <td class="${td}">${t.cantol}</td>
      <td class="${td}">${t.kios}</td>
      <td class="${td}">${t.garkom}</td>
      <td class="${td}">${t.garpor}</td>
      <td class="p-3.5 text-center text-sky-800 dark:text-sky-300">${t.total}</td>
      <td class="p-3.5"></td>
    </tr>
  `;
}

function renderGarduRekapContent() {
  return `
    <div class="space-y-4 pt-4">
      ${renderExportSearchToolbar({
        searchValue: garduRekapSearch,
        searchHandler: "handleGarduRekapSearch",
        searchPlaceholder: "Cari Gardu Induk / Penyulang...",
        exportHandler: "exportGarduRekapToCSV",
        addHandler: "openAddGarduRekapModal",
        addLabel: "Tambah Gardu Rekap",
      })}
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-300 text-[11px] uppercase tracking-wider">
                <th rowspan="2" class="p-3.5 align-middle">NO</th>
                <th rowspan="2" class="p-3.5 align-middle">TAHUN</th>
                <th rowspan="2" class="p-3.5 align-middle">GARDU INDUK</th>
                <th rowspan="2" class="p-3.5 align-middle">TRAFO</th>
                <th rowspan="2" class="p-3.5 align-middle">DAYA</th>
                <th rowspan="2" class="p-3.5 align-middle">PENYULANG</th>
                <th colspan="6" class="p-3.5 text-center bg-blue-700 text-white text-sm tracking-wide">${garduRekapWilayah}</th>
                <th rowspan="2" class="p-3.5 align-middle bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-white">TOTAL</th>
                <th rowspan="2" class="p-3.5 align-middle">AKSI</th>
              </tr>
              <tr class="bg-blue-700 text-white text-[10px] uppercase tracking-wider">
                <th class="p-2 text-center">TEMBOK</th>
                <th class="p-2 text-center">PORTAL</th>
                <th class="p-2 text-center">CANTOL</th>
                <th class="p-2 text-center">KIOS</th>
                <th class="p-2 text-center">GARKOM</th>
                <th class="p-2 text-center">GARPOR</th>
              </tr>
            </thead>
            <tbody class="text-xs text-slate-700 dark:text-slate-200">
              ${getGarduRekapRowsHTML()}
            </tbody>
            <tfoot class="text-xs">
              ${getGarduRekapFooterHTML()}
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  `;
}

// ==========================================
// TRAFO REKAP
// ==========================================

const TRAFO_KVA_PER_UNIT = {
  kap630: 630,
  kap500: 500,
  kap400: 400,
  kap315: 315,
  kap250: 250,
  kap200: 200,
  kap160: 160,
  kap100: 100,
  kap50: 50,
  kap25: 25,
};

const TRAFO_KAP_KOLOM = [
  { key: "kap630", label: "630" },
  { key: "kap500", label: "500" },
  { key: "kap400", label: "400" },
  { key: "kap315", label: "315" },
  { key: "kap250", label: "250" },
  { key: "kap200", label: "200" },
  { key: "kap160", label: "160" },
  { key: "kap100", label: "100" },
  { key: "kap50", label: "50" },
  { key: "kap25", label: "25" },
];

export let trafoRekapSearch = "";

export function handleTrafoRekapSearch(val) {
  trafoRekapSearch = val;
  rerenderLaporan();
}

function hitungTotalUnitTrafo(item) {
  return TRAFO_KAP_KOLOM.reduce((tot, k) => tot + (item[k.key] || 0), 0);
}

function hitungTotalDayaTrafo(item) {
  return TRAFO_KAP_KOLOM.reduce(
    (tot, k) => tot + (item[k.key] || 0) * TRAFO_KVA_PER_UNIT[k.key],
    0,
  );
}

function formatKva(n) {
  const angkaKva = Number(n) || 0;
  const adaDesimal = Math.abs(angkaKva % 1) > 0.001;
  return angkaKva.toLocaleString("id-ID", {
    minimumFractionDigits: adaDesimal ? 1 : 0,
    maximumFractionDigits: 1,
  });
}

export function exportTrafoRekapToCSV() {
  let csv =
    "No,Tahun,Gardu Induk,Trafo,Daya,Penyulang,630 kVA,500 kVA,400 kVA,315 kVA,250 kVA,200 kVA,160 kVA,100 kVA,50 kVA,25 kVA,Total Unit,KVA Total\n";
  filterByTahunDanSearch(trafoRekapList, trafoRekapSearch).forEach(
    (item, idx) => {
      const kapValues = TRAFO_KAP_KOLOM.map((k) => item[k.key] || 0).join(",");
      csv += `${idx + 1},${item.tahun || tahunAktifNumerik()},"${item.garduInduk}",${item.trafo},${item.daya},"${item.penyulang}",${kapValues},${hitungTotalUnitTrafo(item)},${hitungTotalDayaTrafo(item)}\n`;
    },
  );
  downloadCSV(`Trafo_Rekap_PLN_${labelTahunAktif()}`, csv);
}

function hitungTotalSemuaTrafoRekap(list) {
  const awal = { totalUnit: 0, totalDaya: 0 };
  TRAFO_KAP_KOLOM.forEach((k) => (awal[k.key] = 0));

  return (list || trafoRekapList).reduce((acc, item) => {
    TRAFO_KAP_KOLOM.forEach((k) => {
      acc[k.key] += item[k.key] || 0;
    });
    acc.totalUnit += hitungTotalUnitTrafo(item);
    acc.totalDaya += hitungTotalDayaTrafo(item);
    return acc;
  }, awal);
}

export function openAddTrafoRekapModal() {
  renderTrafoRekapModal(null);
}

export function editTrafoRekap(id) {
  const item = trafoRekapList.find((t) => samaId(t.id, id));
  if (!item) {
    showToast("Data Trafo Rekap tidak ditemukan.", "error");
    return;
  }
  renderTrafoRekapModal(item);
}

export function renderTrafoRekapModal(item) {
  const isEdit = !!item;
  const g = (k) => (isEdit ? item[k] : 0);

  const body = `
    ${fieldUmumGarduHTML("tr", item, isEdit)}
    <div>
      <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Kapasitas Trafo Distribusi (Unit)</p>
      <div class="grid grid-cols-5 gap-2">
        ${TRAFO_KAP_KOLOM.map((k) =>
          smallFieldHTML(`${k.label} kVA`, `tr-${k.key}`, g(k.key)),
        ).join("")}
      </div>
      <p class="text-[10px] text-slate-400 mt-1.5">Total Trafo (Unit) &amp; KVA Total dihitung otomatis dari kolom-kolom di atas.</p>
    </div>
  `;

  pasangModal(
    modalShellHTML({
      title: isEdit ? "Edit Trafo Rekap" : "Tambah Trafo Rekap",
      formId: "form-trafo-rekap",
      maxW: "max-w-3xl",
      isEdit,
      body,
    }),
    "form-trafo-rekap",
    async () => {
      const payload = { ...payloadUmumGardu("tr") };
      TRAFO_KAP_KOLOM.forEach((k) => {
        payload[k.key] = angka(`tr-${k.key}`);
      });

      await simpanRekap({
        resource: "trafo-rekap",
        item,
        isEdit,
        payload,
        label: `Trafo Rekap ${payload.garduInduk}`,
      });
    },
  );
}

export function hapusTrafoRekap(id) {
  const item = trafoRekapList.find((t) => samaId(t.id, id));
  if (!item) return;
  return hapusRekap({
    resource: "trafo-rekap",
    id,
    label: "Trafo Rekap",
    konfirmasi: `Hapus data Trafo Rekap "${item.garduInduk} - ${item.penyulang}"?`,
  });
}

function getTrafoRekapRowsHTML() {
  const list = filterByTahunDanSearch(trafoRekapList, trafoRekapSearch);
  if (list.length === 0) return kosongRowHTML(15, "Data Trafo Rekap");

  const td = "p-3.5 text-center text-slate-600 dark:text-slate-300";
  let html = "";

  list.forEach((item, idx) => {
    const prev = list[idx - 1];
    const lanjutanGrup =
      !!prev &&
      prev.garduInduk === item.garduInduk &&
      Number(prev.trafo) === Number(item.trafo) &&
      Number(prev.daya) === Number(item.daya);

    const kapCells = TRAFO_KAP_KOLOM.map(
      (k) => `<td class="${td}">${item[k.key] || 0}</td>`,
    ).join("");

    if (lanjutanGrup) {
      html += `
      <tr class="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
        <td class="p-3.5 text-center font-semibold text-slate-500">${toRomawi(idx + 1)}</td>
        <td class="p-3.5 font-bold text-sky-700 dark:text-sky-400">${item.penyulang}</td>
        ${kapCells}
        <td class="p-3.5 text-center font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/20">${hitungTotalUnitTrafo(item)}</td>
        <td class="p-3.5 text-center font-black text-emerald-800 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/40 whitespace-nowrap">${formatKva(hitungTotalDayaTrafo(item))} kVA</td>
        <td class="p-3.5 text-center">${aksiButtonsHTML("editTrafoRekap", "hapusTrafoRekap", item.id)}</td>
      </tr>
    `;
      return;
    }

    let span = 1;
    for (let j = idx + 1; j < list.length; j++) {
      const other = list[j];
      if (
        other.garduInduk === item.garduInduk &&
        Number(other.trafo) === Number(item.trafo) &&
        Number(other.daya) === Number(item.daya)
      ) {
        span++;
      } else {
        break;
      }
    }
    const rowspanAttr = span > 1 ? ` rowspan="${span}"` : "";

    html += `
      <tr class="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
        <td class="p-3.5 text-center font-semibold text-slate-500">${toRomawi(idx + 1)}</td>
        <td${rowspanAttr} class="p-3.5 font-bold text-slate-800 dark:text-slate-100 align-middle">${item.garduInduk}</td>
        <td${rowspanAttr} class="p-3.5 text-center text-amber-600 font-bold align-middle">${item.trafo}</td>
        <td${rowspanAttr} class="p-3.5 text-center text-slate-700 dark:text-slate-200 align-middle">${item.daya}</td>
        <td class="p-3.5 font-bold text-sky-700 dark:text-sky-400">${item.penyulang}</td>
        ${kapCells}
        <td class="p-3.5 text-center font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/20">${hitungTotalUnitTrafo(item)}</td>
        <td class="p-3.5 text-center font-black text-emerald-800 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/40 whitespace-nowrap">${formatKva(hitungTotalDayaTrafo(item))} kVA</td>
        <td class="p-3.5 text-center">${aksiButtonsHTML("editTrafoRekap", "hapusTrafoRekap", item.id)}</td>
      </tr>
    `;
  });

  return html;
}

function getTrafoRekapFooterHTML() {
  const list = filterByTahunDanSearch(trafoRekapList, trafoRekapSearch);
  if (list.length === 0) return "";

  const t = hitungTotalSemuaTrafoRekap(list);
  const td = "p-3.5 text-center text-slate-800 dark:text-slate-100";
  const kapFooterCells = TRAFO_KAP_KOLOM.map(
    (k) => `<td class="${td}">${t[k.key]}</td>`,
  ).join("");

  return `
    <tr class="bg-yellow-100 dark:bg-yellow-900/30 font-bold">
      <td colspan="6" class="p-3.5 text-right text-slate-700 dark:text-slate-100">JUMLAH TOTAL:</td>
      ${kapFooterCells}
      <td class="p-3.5 text-center bg-emerald-200/70 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-200">${t.totalUnit}</td>
      <td class="p-3.5 text-center bg-yellow-200 dark:bg-yellow-800/60 text-slate-900 dark:text-white whitespace-nowrap">${formatKva(t.totalDaya)} kVA</td>
      <td class="p-3.5"></td>
    </tr>
  `;
}

function renderTrafoRekapContent() {
  const kapHeaderCells = TRAFO_KAP_KOLOM.map(
    (k) => `<th class="p-2 text-center">${k.label}</th>`,
  ).join("");

  return `
    <div class="space-y-4 pt-4">
      ${renderExportSearchToolbar({
        searchValue: trafoRekapSearch,
        searchHandler: "handleTrafoRekapSearch",
        searchPlaceholder: "Cari Gardu Induk / Penyulang...",
        exportHandler: "exportTrafoRekapToCSV",
        addHandler: "openAddTrafoRekapModal",
        addLabel: "Tambah Trafo Rekap",
      })}
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 text-[11px] uppercase tracking-wider">
                <th rowspan="2" class="p-3.5 align-middle">NO</th>
                <th rowspan="2" class="p-3.5 align-middle">GARDU INDUK</th>
                <th rowspan="2" class="p-3.5 align-middle">TRAFO</th>
                <th rowspan="2" class="p-3.5 align-middle">DAYA</th>
                <th rowspan="2" class="p-3.5 align-middle">PENYULANG</th>
                <th colspan="${TRAFO_KAP_KOLOM.length}" class="p-3.5 text-center bg-blue-800 text-white text-sm tracking-wide">${garduRekapWilayah}</th>
                <th rowspan="2" class="p-3.5 align-middle bg-emerald-800 text-white">TOTAL TRAFO (Unit)</th>
                <th rowspan="2" class="p-3.5 align-middle bg-emerald-950 text-white">KVA TOTAL</th>
                <th rowspan="2" class="p-3.5 align-middle">AKSI</th>
              </tr>
              <tr class="bg-blue-700 text-white text-[10px] uppercase tracking-wider">
                ${kapHeaderCells}
              </tr>
            </thead>
            <tbody class="text-xs text-slate-700 dark:text-slate-200">
              ${getTrafoRekapRowsHTML()}
            </tbody>
            <tfoot class="text-xs">
              ${getTrafoRekapFooterHTML()}
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  `;
}

// ==========================================
// KUBIKEL REKAP (sudah tersambung ke api.js)
// ==========================================

export let kubikelRekapSearch = "";

export function handleKubikelRekapSearch(val) {
  kubikelRekapSearch = val;
  rerenderLaporan();
}

function hitungTotalKubikel(item) {
  return (
    (item.imLbs || 0) + (item.cmVt || 0) + (item.pb || 0) + (item.pgdbDm1a || 0)
  );
}

export function exportKubikelRekapToCSV() {
  let csv =
    "No,Tahun,Gardu Induk,Trafo,Daya,Penyulang,IM/LBS,CM/VT,PB,PGDB/DM1A,Total\n";
  filterByTahunDanSearch(kubikelRekapList, kubikelRekapSearch).forEach(
    (item, idx) => {
      csv += `${idx + 1},${item.tahun || tahunAktifNumerik()},"${item.garduInduk}",${item.trafo},${item.daya},"${item.penyulang}",${item.imLbs},${item.cmVt},${item.pb},${item.pgdbDm1a},${hitungTotalKubikel(item)}\n`;
    },
  );
  downloadCSV(`Kubikel_Rekap_PLN_${labelTahunAktif()}`, csv);
}

function hitungTotalSemuaKubikel(list) {
  return (list || kubikelRekapList).reduce(
    (acc, item) => {
      acc.imLbs += item.imLbs || 0;
      acc.cmVt += item.cmVt || 0;
      acc.pb += item.pb || 0;
      acc.pgdbDm1a += item.pgdbDm1a || 0;
      acc.total += hitungTotalKubikel(item);
      return acc;
    },
    { imLbs: 0, cmVt: 0, pb: 0, pgdbDm1a: 0, total: 0 },
  );
}

export function openAddKubikelRekapModal() {
  renderKubikelRekapModal(null);
}

export function editKubikelRekap(id) {
  const item = kubikelRekapList.find((k) => samaId(k.id, id));
  if (!item) {
    showToast("Data Kubikel Rekap tidak ditemukan.", "error");
    return;
  }
  renderKubikelRekapModal(item);
}

export function renderKubikelRekapModal(item) {
  const isEdit = !!item;
  const g = (k) => (isEdit ? item[k] : 0);

  const body = `
    ${fieldUmumGarduHTML("kb", item, isEdit)}
    <div>
      <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Jumlah Kubikel (Unit)</p>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        ${smallFieldHTML("IM/LBS", "kb-imLbs", g("imLbs"))}
        ${smallFieldHTML("CM/VT", "kb-cmVt", g("cmVt"))}
        ${smallFieldHTML("PB", "kb-pb", g("pb"))}
        ${smallFieldHTML("PGDB / DM1A", "kb-pgdbDm1a", g("pgdbDm1a"))}
      </div>
      <p class="text-[10px] text-slate-400 mt-1.5">Kolom TOTAL dihitung otomatis dari 4 kolom di atas.</p>
    </div>
  `;

  pasangModal(
    modalShellHTML({
      title: isEdit ? "Edit Kubikel Rekap" : "Tambah Kubikel Rekap",
      formId: "form-kubikel-rekap",
      maxW: "max-w-2xl",
      isEdit,
      body,
    }),
    "form-kubikel-rekap",
    async () => {
      const payload = {
        ...payloadUmumGardu("kb"),
        imLbs: angka("kb-imLbs"),
        cmVt: angka("kb-cmVt"),
        pb: angka("kb-pb"),
        pgdbDm1a: angka("kb-pgdbDm1a"),
      };

      try {
        if (isEdit) {
          const result = await updateKubikel(item.id, payload);
          const idx = kubikelRekapList.findIndex((k) => samaId(k.id, item.id));
          if (idx !== -1) {
            kubikelRekapList[idx] = {
              ...kubikelRekapList[idx],
              ...(result.data || payload),
            };
          }
          showToast(
            `Data Kubikel Rekap ${payload.garduInduk} berhasil diperbarui!`,
            "success",
          );
        } else {
          const result = await createKubikel(payload);
          kubikelRekapList.push(result.data);
          showToast(
            `Data Kubikel Rekap ${payload.garduInduk} berhasil ditambahkan!`,
            "success",
          );
        }
      } catch (err) {
        showToast("Gagal menyimpan data kubikel: " + err.message, "error");
        return;
      }

      closeModal();
      rerenderLaporan();
    },
  );
}

export async function hapusKubikelRekap(id) {
  const item = kubikelRekapList.find((k) => samaId(k.id, id));
  if (!item) return;
  if (
    !window.confirm(
      `Hapus data Kubikel Rekap "${item.garduInduk} - ${item.penyulang}"?`,
    )
  )
    return;

  try {
    await deleteKubikelApi(id);
  } catch (err) {
    showToast("Gagal menghapus data kubikel: " + err.message, "error");
    return;
  }

  const idx = kubikelRekapList.findIndex((k) => samaId(k.id, id));
  if (idx !== -1) kubikelRekapList.splice(idx, 1);

  showToast("Data Kubikel Rekap dihapus.", "success");
  rerenderLaporan();
}

function getKubikelRekapRowsHTML() {
  const list = filterByTahunDanSearch(kubikelRekapList, kubikelRekapSearch);
  if (list.length === 0) return kosongRowHTML(12, "Data Kubikel Rekap");

  const td = "p-3.5 text-center text-slate-600 dark:text-slate-300";

  return list
    .map((item, idx) => {
      return `
      <tr class="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
        <td class="p-3.5 text-center font-semibold text-slate-500">${toRomawi(idx + 1)}</td>
        <td class="p-3.5 text-center text-slate-500 dark:text-slate-400">${item.tahun || tahunAktifNumerik()}</td>
        <td class="p-3.5 font-bold text-slate-800 dark:text-slate-100">${item.garduInduk}</td>
        <td class="p-3.5 text-center text-amber-600 font-bold">${item.trafo}</td>
        <td class="p-3.5 text-center text-slate-700 dark:text-slate-200">${item.daya}</td>
        <td class="p-3.5 font-bold text-sky-700 dark:text-sky-400">${item.penyulang}</td>
        <td class="${td}">${item.imLbs}</td>
        <td class="${td}">${item.cmVt}</td>
        <td class="${td}">${item.pb}</td>
        <td class="${td}">${item.pgdbDm1a}</td>
        <td class="p-3.5 text-center font-black text-indigo-700 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/20">${hitungTotalKubikel(item)}</td>
        <td class="p-3.5 text-center">${aksiButtonsHTML("editKubikelRekap", "hapusKubikelRekap", item.id)}</td>
      </tr>
    `;
    })
    .join("");
}

function getKubikelRekapFooterHTML() {
  const list = filterByTahunDanSearch(kubikelRekapList, kubikelRekapSearch);
  if (list.length === 0) return "";

  const t = hitungTotalSemuaKubikel(list);
  const td = "p-3.5 text-center text-slate-800 dark:text-slate-100";

  return `
    <tr class="bg-yellow-100 dark:bg-yellow-900/30 font-bold">
      <td colspan="6" class="p-3.5 text-right text-slate-700 dark:text-slate-100">JUMLAH TOTAL:</td>
      <td class="${td}">${t.imLbs}</td>
      <td class="${td}">${t.cmVt}</td>
      <td class="${td}">${t.pb}</td>
      <td class="${td}">${t.pgdbDm1a}</td>
      <td class="p-3.5 text-center bg-yellow-200 dark:bg-yellow-800/60 text-slate-900 dark:text-white">${t.total}</td>
      <td class="p-3.5"></td>
    </tr>
  `;
}

function renderKubikelRekapContent() {
  return `
    <div class="space-y-4 pt-4">
      ${renderExportSearchToolbar({
        searchValue: kubikelRekapSearch,
        searchHandler: "handleKubikelRekapSearch",
        searchPlaceholder: "Cari Gardu Induk / Penyulang...",
        exportHandler: "exportKubikelRekapToCSV",
        addHandler: "openAddKubikelRekapModal",
        addLabel: "Tambah Kubikel Rekap",
      })}
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 text-[11px] uppercase tracking-wider">
                <th rowspan="2" class="p-3.5 align-middle">NO</th>
                <th rowspan="2" class="p-3.5 align-middle">TAHUN</th>
                <th rowspan="2" class="p-3.5 align-middle">GARDU INDUK</th>
                <th rowspan="2" class="p-3.5 align-middle">TRAFO</th>
                <th rowspan="2" class="p-3.5 align-middle">DAYA</th>
                <th rowspan="2" class="p-3.5 align-middle">PENYULANG</th>
                <th colspan="4" class="p-3.5 text-center bg-blue-900 text-white text-sm tracking-wide">${garduRekapWilayah}</th>
                <th rowspan="2" class="p-3.5 align-middle bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-white">TOTAL</th>
                <th rowspan="2" class="p-3.5 align-middle">AKSI</th>
              </tr>
              <tr class="bg-blue-800 text-white text-[10px] uppercase tracking-wider">
                <th class="p-2 text-center">IM/LBS</th>
                <th class="p-2 text-center">CM/VT</th>
                <th class="p-2 text-center">PB</th>
                <th class="p-2 text-center">PGDB / DM1A</th>
              </tr>
            </thead>
            <tbody class="text-xs text-slate-700 dark:text-slate-200">
              ${getKubikelRekapRowsHTML()}
            </tbody>
            <tfoot class="text-xs">
              ${getKubikelRekapFooterHTML()}
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  `;
}

// ==========================================
// GARDU LWL REKAP
// ==========================================

export let garduLwlSearch = "";

export function handleGarduLwlSearch(val) {
  garduLwlSearch = val;
  rerenderLaporan();
}

export function exportGarduLwlToCSV() {
  let csv =
    "No,Tahun,Nama,Uraian Nama Gardu,Jenis,Alamat,Kab,Kap,Nomor,Merk,THN Pembuatan,Tanggal,Jam,Penyulang,Jml Gardu,Jml Trafo,LBS Manual,LBS Motorized,Recloser,Fuse Cut Out,Status Rekap\n";
  filterByTahunDanSearch(garduLwlRekapList, garduLwlSearch).forEach(
    (item, idx) => {
      csv += `${idx + 1},${item.tahun || tahunAktifNumerik()},"${item.nama}","${item.uraianNamaGardu}","${item.jenis}","${item.alamat}","${item.kab}",${item.kap},"${item.nomor}","${item.merk}","${item.thnPembuatan}",${item.tanggal},${item.jam},"${item.penyulang}",${item.jmlGardu},${item.jmlTrafo},${item.lbsManual},${item.lbsMotorized},${item.recloser},${item.fuseCutOut},"${item.statusRekap}"\n`;
    },
  );
  downloadCSV(`Gardu_LWL_Rekap_PLN_${labelTahunAktif()}`, csv);
}

function hitungTotalSemuaGarduLwl(list) {
  return (list || garduLwlRekapList).reduce(
    (acc, item) => {
      acc.jmlGardu += item.jmlGardu || 0;
      acc.jmlTrafo += item.jmlTrafo || 0;
      acc.lbsManual += item.lbsManual || 0;
      acc.lbsMotorized += item.lbsMotorized || 0;
      acc.recloser += item.recloser || 0;
      acc.fuseCutOut += item.fuseCutOut || 0;
      return acc;
    },
    {
      jmlGardu: 0,
      jmlTrafo: 0,
      lbsManual: 0,
      lbsMotorized: 0,
      recloser: 0,
      fuseCutOut: 0,
    },
  );
}

export function openAddGarduLwlModal() {
  renderGarduLwlModal(null);
}

export function editGarduLwl(id) {
  const item = garduLwlRekapList.find((g) => samaId(g.id, id));
  if (!item) {
    showToast("Data Gardu LWL Rekap tidak ditemukan.", "error");
    return;
  }
  renderGarduLwlModal(item);
}

function selectHTML(id, label, options, selected) {
  return `
    <div>
      <label class="${LABEL_CLS}">${label}</label>
      <select id="${id}" class="${INPUT_CLS}">
        ${options
          .map(
            (opt) =>
              `<option value="${opt}" ${selected === opt ? "selected" : ""}>${opt}</option>`,
          )
          .join("")}
      </select>
    </div>
  `;
}

export function renderGarduLwlModal(item) {
  const isEdit = !!item;
  const v = (k) => (isEdit ? nilai(item[k]) : "");
  const n = (k) => (isEdit ? item[k] : 0);

  const body = `
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      ${fieldHTML({ label: "Nama", id: "lwl-nama", value: v("nama"), placeholder: "BOGOR BARU" })}
      ${fieldHTML({ label: "Uraian Nama Gardu", id: "lwl-uraianNamaGardu", value: v("uraianNamaGardu"), placeholder: "GARDU PORTAL BOGOR BARU 01" })}
      ${fieldTahunHTML("lwl-tahun", item, isEdit)}
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      ${selectHTML("lwl-jenis", "Jenis", ["Portal", "Cantol", "Tembok", "Kios", "Garkom", "Garpor"], isEdit ? item.jenis : "")}
      ${fieldHTML({ label: "Kab", id: "lwl-kab", value: v("kab"), placeholder: "Bogor" })}
      ${fieldHTML({ label: "Kap (kVA)", id: "lwl-kap", type: "number", value: v("kap"), placeholder: "100", extra: 'min="0"' })}
    </div>
    ${fieldHTML({ label: "Alamat", id: "lwl-alamat", value: v("alamat"), placeholder: "Jl. Raya Bogor Baru No. 1" })}
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      ${fieldHTML({ label: "Nomor", id: "lwl-nomor", value: v("nomor"), placeholder: "GD-0001" })}
      ${fieldHTML({ label: "Merk", id: "lwl-merk", value: v("merk"), placeholder: "Trafindo" })}
      ${fieldHTML({ label: "THN Pembuatan", id: "lwl-thnPembuatan", value: v("thnPembuatan"), placeholder: "2019" })}
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      ${fieldHTML({ label: "Tanggal", id: "lwl-tanggal", type: "date", value: v("tanggal") })}
      ${fieldHTML({ label: "Jam", id: "lwl-jam", type: "time", value: v("jam") })}
      ${fieldHTML({ label: "Penyulang", id: "lwl-penyulang", value: v("penyulang"), placeholder: "GADA" })}
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      ${fieldHTML({ label: "Jumlah Gardu", id: "lwl-jmlGardu", type: "number", value: v("jmlGardu"), placeholder: "83", extra: 'min="0"' })}
      ${fieldHTML({ label: "Jumlah Trafo", id: "lwl-jmlTrafo", type: "number", value: v("jmlTrafo"), placeholder: "83", extra: 'min="0"' })}
    </div>
    <div>
      <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Perlengkapan Jaringan</p>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        ${smallFieldHTML("LBS Manual", "lwl-lbsManual", n("lbsManual"))}
        ${smallFieldHTML("LBS Motorized", "lwl-lbsMotorized", n("lbsMotorized"))}
        ${smallFieldHTML("Recloser", "lwl-recloser", n("recloser"))}
        ${smallFieldHTML("Fuse Cut Out", "lwl-fuseCutOut", n("fuseCutOut"))}
      </div>
    </div>
    ${selectHTML("lwl-statusRekap", "Status Rekap", ["VERIFIED 2025", "BELUM VERIFIKASI", "PERLU REVISI"], isEdit ? item.statusRekap : "")}
  `;

  pasangModal(
    modalShellHTML({
      title: isEdit ? "Edit Gardu LWL Rekap" : "Tambah Gardu LWL Rekap",
      formId: "form-gardu-lwl",
      maxW: "max-w-3xl",
      isEdit,
      body,
    }),
    "form-gardu-lwl",
    async () => {
      const payload = {
        nama: teks("lwl-nama"),
        tahun: tahunDari("lwl-tahun"),
        uraianNamaGardu: teks("lwl-uraianNamaGardu"),
        jenis: document.getElementById("lwl-jenis").value,
        alamat: teks("lwl-alamat"),
        kab: teks("lwl-kab"),
        kap: angka("lwl-kap"),
        nomor: teks("lwl-nomor"),
        merk: teks("lwl-merk"),
        thnPembuatan: teks("lwl-thnPembuatan"),
        tanggal: document.getElementById("lwl-tanggal").value,
        jam: document.getElementById("lwl-jam").value,
        penyulang: teks("lwl-penyulang"),
        jmlGardu: angka("lwl-jmlGardu"),
        jmlTrafo: angka("lwl-jmlTrafo"),
        lbsManual: angka("lwl-lbsManual"),
        lbsMotorized: angka("lwl-lbsMotorized"),
        recloser: angka("lwl-recloser"),
        fuseCutOut: angka("lwl-fuseCutOut"),
        statusRekap: document.getElementById("lwl-statusRekap").value,
      };

      await simpanRekap({
        resource: "gardu-lwl-rekap",
        item,
        isEdit,
        payload,
        label: `Gardu LWL Rekap ${payload.nama}`,
      });
    },
  );
}

export function hapusGarduLwl(id) {
  const item = garduLwlRekapList.find((g) => samaId(g.id, id));
  if (!item) return;
  return hapusRekap({
    resource: "gardu-lwl-rekap",
    id,
    label: "Gardu LWL Rekap",
    konfirmasi: `Hapus data Gardu LWL Rekap "${item.nama} - ${item.penyulang}"?`,
  });
}

function statusRekapBadge(status) {
  const isVerified = status === "VERIFIED 2025";
  const color = isVerified
    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
    : status === "PERLU REVISI"
      ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400"
      : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400";
  return `<span class="px-3 py-1 rounded-full text-[10px] font-bold ${color}">${status}</span>`;
}

function getGarduLwlRowsHTML() {
  const list = filterByTahunDanSearch(garduLwlRekapList, garduLwlSearch);
  if (list.length === 0) return kosongRowHTML(22, "Data Gardu LWL Rekap");

  const td = "p-3.5 text-center text-slate-600 dark:text-slate-300";

  return list
    .map((item, idx) => {
      return `
      <tr class="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
        <td class="p-3.5 text-center font-semibold text-slate-500">${toRomawi(idx + 1)}</td>
        <td class="p-3.5 text-center text-slate-500 dark:text-slate-400">${item.tahun || tahunAktifNumerik()}</td>
        <td class="p-3.5 font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">${item.nama}</td>
        <td class="p-3.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">${item.uraianNamaGardu}</td>
        <td class="${td}">${item.jenis}</td>
        <td class="p-3.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">${item.alamat}</td>
        <td class="${td}">${item.kab}</td>
        <td class="${td}">${item.kap} kVA</td>
        <td class="${td} whitespace-nowrap">${item.nomor}</td>
        <td class="${td} whitespace-nowrap">${item.merk}</td>
        <td class="${td}">${item.thnPembuatan}</td>
        <td class="${td} whitespace-nowrap">${nilai(item.tanggal)}</td>
        <td class="${td}">${nilai(item.jam)}</td>
        <td class="p-3.5 font-bold text-sky-700 dark:text-sky-400">${item.penyulang}</td>
        <td class="p-3.5 text-center font-bold bg-amber-50/60 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400">${item.jmlGardu}</td>
        <td class="p-3.5 text-center font-bold bg-sky-50/60 dark:bg-sky-950/20 text-sky-700 dark:text-sky-400">${item.jmlTrafo}</td>
        <td class="${td}">${item.lbsManual}</td>
        <td class="${td}">${item.lbsMotorized}</td>
        <td class="${td}">${item.recloser}</td>
        <td class="${td}">${item.fuseCutOut}</td>
        <td class="p-3.5 text-center">${statusRekapBadge(item.statusRekap)}</td>
        <td class="p-3.5 text-center">${aksiButtonsHTML("editGarduLwl", "hapusGarduLwl", item.id)}</td>
      </tr>
    `;
    })
    .join("");
}

function getGarduLwlFooterHTML() {
  const list = filterByTahunDanSearch(garduLwlRekapList, garduLwlSearch);
  if (list.length === 0) return "";

  const t = hitungTotalSemuaGarduLwl(list);
  const semuaVerified = list.every(
    (item) => item.statusRekap === "VERIFIED 2025",
  );
  const td = "p-3.5 text-center text-slate-800 dark:text-slate-100";

  return `
    <tr class="bg-yellow-100 dark:bg-yellow-900/30 font-bold">
      <td colspan="14" class="p-3.5 text-right text-slate-700 dark:text-slate-100">JUMLAH TOTAL:</td>
      <td class="${td}">${t.jmlGardu}</td>
      <td class="${td}">${t.jmlTrafo}</td>
      <td class="${td}">${t.lbsManual}</td>
      <td class="${td}">${t.lbsMotorized}</td>
      <td class="${td}">${t.recloser}</td>
      <td class="${td}">${t.fuseCutOut}</td>
      <td class="p-3.5 text-center text-slate-900 dark:text-white">${semuaVerified ? "OK" : "-"}</td>
      <td class="p-3.5"></td>
    </tr>
  `;
}

function renderGarduLwlContent() {
  return `
    <div class="space-y-4 pt-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
        <h2 class="text-sm font-black tracking-tight text-slate-900 dark:text-white uppercase">
          MANAGEMENT DATA TRAFO DISTRIBUSI
        </h2>
        <p class="text-xs text-slate-400 dark:text-slate-500">
          Detail Rekap Gardu Distribusi &amp; Perlengkapan Jaringan ULP Leuwiliang
        </p>
      </div>

      ${renderExportSearchToolbar({
        searchValue: garduLwlSearch,
        searchHandler: "handleGarduLwlSearch",
        searchPlaceholder: "Cari Nama / Penyulang / Nomor...",
        exportHandler: "exportGarduLwlToCSV",
        addHandler: "openAddGarduLwlModal",
        addLabel: "Tambah Gardu LWL",
      })}

      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-300 text-[11px] uppercase tracking-wider">
                <th class="p-3.5">NO</th>
                <th class="p-3.5">TAHUN</th>
                <th class="p-3.5">NAMA</th>
                <th class="p-3.5">URAIAN NAMA GARDU</th>
                <th class="p-3.5">JENIS</th>
                <th class="p-3.5">ALAMAT</th>
                <th class="p-3.5">KAB</th>
                <th class="p-3.5">KAP</th>
                <th class="p-3.5">NOMOR</th>
                <th class="p-3.5">MERK</th>
                <th class="p-3.5">THN PEMBUATAN</th>
                <th class="p-3.5">TANGGAL</th>
                <th class="p-3.5">JAM</th>
                <th class="p-3.5">PENYULANG</th>
                <th class="p-3.5 text-center bg-amber-50 dark:bg-amber-950/30">JML GARDU</th>
                <th class="p-3.5 text-center bg-sky-50 dark:bg-sky-950/30">JML TRAFO</th>
                <th class="p-3.5 text-center">LBS MANUAL</th>
                <th class="p-3.5 text-center">LBS MOTORIZED</th>
                <th class="p-3.5 text-center">RECLOSER</th>
                <th class="p-3.5 text-center">FUSE CUT OUT</th>
                <th class="p-3.5 text-center bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-white">STATUS REKAP</th>
                <th class="p-3.5 text-center">AKSI</th>
              </tr>
            </thead>
            <tbody class="text-xs text-slate-700 dark:text-slate-200">
              ${getGarduLwlRowsHTML()}
            </tbody>
            <tfoot class="text-xs">
              ${getGarduLwlFooterHTML()}
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  `;
}

// ==========================================
// REKAP LAPORAN GABUNGAN (JTM + GARDU + TRAFO dalam satu tabel)
// ==========================================

const RG_JTM_KOLOM = [
  { key: "sktm", label: "SKTM (KMS)" },
  { key: "skutm", label: "SKUTM (KMS)" },
  { key: "sutm", label: "SUTM (KMS)" },
];

const RG_GARDU_KOLOM = [
  { key: "tembok", label: "TEMBOK" },
  { key: "garpor", label: "GARPOR" },
  { key: "portal", label: "PORTAL" },
  { key: "cantol", label: "CANTOL" },
];

const RG_TRAFO_KOLOM = [
  { key: "kap25", label: "25" },
  { key: "kap50", label: "50" },
  { key: "kap100", label: "100" },
  { key: "kap160", label: "160" },
  { key: "kap200", label: "200" },
  { key: "kap250", label: "250" },
  { key: "kap315", label: "315" },
  { key: "kap400", label: "400" },
  { key: "kap500", label: "500" },
  { key: "kap630", label: "630" },
];

export let rekapGabunganSearch = "";
export let rekapGabunganGarduFilter = "Semua Gardu Induk";

export function handleRekapGabunganSearch(val) {
  rekapGabunganSearch = val;
  rerenderLaporan();
}

export function handleRekapGabunganGarduFilter(val) {
  rekapGabunganGarduFilter = val;
  rerenderLaporan();
}

export function resetRekapGabunganFilter() {
  rekapGabunganSearch = "";
  rekapGabunganGarduFilter = "Semua Gardu Induk";
  rerenderLaporan();
}

function hitungTotalJTM(item) {
  return RG_JTM_KOLOM.reduce((tot, k) => tot + (Number(item[k.key]) || 0), 0);
}

function hitungTotalGarduGab(item) {
  return RG_GARDU_KOLOM.reduce((tot, k) => tot + (item[k.key] || 0), 0);
}

function hitungTotalTrafoGab(item) {
  return RG_TRAFO_KOLOM.reduce((tot, k) => tot + (item[k.key] || 0), 0);
}

function filterRekapGabungan() {
  let list = filterByTahunDanSearch(
    rekapLaporanGabunganList,
    rekapGabunganSearch,
  );
  if (rekapGabunganGarduFilter !== "Semua Gardu Induk") {
    list = list.filter((item) => item.garduInduk === rekapGabunganGarduFilter);
  }
  return list;
}

function daftarGarduIndukGabungan() {
  const set = new Set(
    rekapLaporanGabunganList.filter(cocokTahunAktif).map((i) => i.garduInduk),
  );
  return Array.from(set).filter(Boolean).sort();
}

function penyulangBadgeHTML(nama) {
  return `<span class="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-600 text-white whitespace-nowrap">${nama ?? ""}</span>`;
}

export function exportRekapGabunganToCSV() {
  let csv =
    "No,Tahun,Gardu Induk,Trafo,Daya,Penyulang,SKTM(KMS),SKUTM(KMS),SUTM(KMS),JTM Total,Tembok,Garpor,Portal,Cantol,Gardu Total,25,50,100,160,200,250,315,400,500,630,Trafo Total\n";
  filterRekapGabungan().forEach((item, idx) => {
    const jtmValues = RG_JTM_KOLOM.map((k) => item[k.key] || 0).join(",");
    const garduValues = RG_GARDU_KOLOM.map((k) => item[k.key] || 0).join(",");
    const trafoValues = RG_TRAFO_KOLOM.map((k) => item[k.key] || 0).join(",");
    csv += `${idx + 1},${item.tahun || tahunAktifNumerik()},"${item.garduInduk}",${item.trafo},${item.daya},"${item.penyulang}",${jtmValues},${hitungTotalJTM(item)},${garduValues},${hitungTotalGarduGab(item)},${trafoValues},${hitungTotalTrafoGab(item)}\n`;
  });
  downloadCSV(`Rekap_Laporan_Gabungan_PLN_${labelTahunAktif()}`, csv);
}

function hitungTotalSemuaRekapGabungan(list) {
  const awal = { jtmTotal: 0, garduTotal: 0, trafoTotal: 0 };
  RG_JTM_KOLOM.forEach((k) => (awal[k.key] = 0));
  RG_GARDU_KOLOM.forEach((k) => (awal[k.key] = 0));
  RG_TRAFO_KOLOM.forEach((k) => (awal[k.key] = 0));

  return (list || rekapLaporanGabunganList).reduce((acc, item) => {
    RG_JTM_KOLOM.forEach((k) => {
      acc[k.key] += Number(item[k.key]) || 0;
    });
    RG_GARDU_KOLOM.forEach((k) => {
      acc[k.key] += item[k.key] || 0;
    });
    RG_TRAFO_KOLOM.forEach((k) => {
      acc[k.key] += item[k.key] || 0;
    });
    acc.jtmTotal += hitungTotalJTM(item);
    acc.garduTotal += hitungTotalGarduGab(item);
    acc.trafoTotal += hitungTotalTrafoGab(item);
    return acc;
  }, awal);
}

export function openAddRekapGabunganModal() {
  renderRekapGabunganModal(null);
}

export function editRekapGabungan(id) {
  const item = rekapLaporanGabunganList.find((r) => samaId(r.id, id));
  if (!item) {
    showToast("Data Rekap Laporan tidak ditemukan.", "error");
    return;
  }
  renderRekapGabunganModal(item);
}

function smallDecimalFieldHTML(label, id, value) {
  return `
    <div>
      <label class="${LABEL_SM_CLS}">${label}</label>
      <input id="${id}" type="number" min="0" step="0.001" value="${nilai(value)}" class="${SMALL_CLS}" />
    </div>
  `;
}

export function renderRekapGabunganModal(item) {
  const isEdit = !!item;
  const g = (k) => (isEdit ? item[k] : 0);

  const body = `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      ${fieldHTML({ label: "Gardu Induk", id: "rg-garduInduk", value: isEdit ? item.garduInduk : "", placeholder: "BOGOR BARU" })}
      ${fieldHTML({ label: "Penyulang", id: "rg-penyulang", value: isEdit ? item.penyulang : "", placeholder: "GADA" })}
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      ${fieldHTML({ label: "Trafo", id: "rg-trafo", type: "number", value: isEdit ? item.trafo : "", placeholder: "4", extra: 'min="0"' })}
      ${fieldHTML({ label: "Daya (MW)", id: "rg-daya", type: "number", value: isEdit ? item.daya : "", placeholder: "60", extra: 'min="0"' })}
      ${fieldTahunHTML("rg-tahun", item, isEdit)}
    </div>
    <div>
      <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">JTM (KMS)</p>
      <div class="grid grid-cols-3 gap-2">
        ${RG_JTM_KOLOM.map((k) => smallDecimalFieldHTML(k.label, `rg-${k.key}`, g(k.key))).join("")}
      </div>
    </div>
    <div>
      <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Gardu (Konstruksi)</p>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        ${RG_GARDU_KOLOM.map((k) => smallFieldHTML(k.label, `rg-${k.key}`, g(k.key))).join("")}
      </div>
    </div>
    <div>
      <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Trafo (Kapasitas kVA)</p>
      <div class="grid grid-cols-5 gap-2">
        ${RG_TRAFO_KOLOM.map((k) => smallFieldHTML(`${k.label} kVA`, `rg-${k.key}`, g(k.key))).join("")}
      </div>
    </div>
  `;

  pasangModal(
    modalShellHTML({
      title: isEdit ? "Edit Rekap Laporan" : "Tambah Rekap Laporan",
      formId: "form-rekap-gabungan",
      maxW: "max-w-3xl",
      isEdit,
      body,
    }),
    "form-rekap-gabungan",
    async () => {
      const payload = {
        garduInduk: teks("rg-garduInduk"),
        penyulang: teks("rg-penyulang"),
        trafo: angka("rg-trafo"),
        daya: angka("rg-daya"),
        tahun: tahunDari("rg-tahun"),
      };
      RG_JTM_KOLOM.forEach((k) => {
        payload[k.key] =
          Number(document.getElementById(`rg-${k.key}`).value) || 0;
      });
      RG_GARDU_KOLOM.forEach((k) => {
        payload[k.key] = angka(`rg-${k.key}`);
      });
      RG_TRAFO_KOLOM.forEach((k) => {
        payload[k.key] = angka(`rg-${k.key}`);
      });

      await simpanRekap({
        resource: "rekap-laporan-gabungan",
        item,
        isEdit,
        payload,
        label: `Rekap Laporan ${payload.garduInduk}`,
      });
    },
  );
}

export function hapusRekapGabungan(id) {
  const item = rekapLaporanGabunganList.find((r) => samaId(r.id, id));
  if (!item) return;
  return hapusRekap({
    resource: "rekap-laporan-gabungan",
    id,
    label: "Rekap Laporan",
    konfirmasi: `Hapus data Rekap Laporan "${item.garduInduk} - ${item.penyulang}"?`,
  });
}

function getRekapGabunganRowsHTML() {
  const list = filterRekapGabungan();
  if (list.length === 0) return kosongRowHTML(20, "Data Rekap Laporan");

  const td = "p-3.5 text-center text-slate-600 dark:text-slate-300";

  return list
    .map((item, idx) => {
      const jtmCells = RG_JTM_KOLOM.map(
        (k) =>
          `<td class="${td}">${(Number(item[k.key]) || 0).toFixed(3)}</td>`,
      ).join("");
      const garduCells = RG_GARDU_KOLOM.map(
        (k) => `<td class="${td}">${item[k.key] || 0}</td>`,
      ).join("");
      const trafoCells = RG_TRAFO_KOLOM.map(
        (k) => `<td class="${td}">${item[k.key] || 0}</td>`,
      ).join("");

      return `
      <tr class="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
        <td class="p-3.5 text-center font-semibold text-slate-500">${idx + 1}</td>
        <td class="p-3.5 font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">${item.garduInduk}</td>
        <td class="p-3.5 text-center text-amber-600 font-bold">${item.trafo}</td>
        <td class="p-3.5 text-center text-slate-700 dark:text-slate-200">${item.daya}</td>
        <td class="p-3.5">${penyulangBadgeHTML(item.penyulang)}</td>
        ${jtmCells}
        <td class="p-3.5 text-center font-black text-emerald-800 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/40">${hitungTotalJTM(item).toFixed(3)}</td>
        ${garduCells}
        <td class="p-3.5 text-center font-black text-emerald-800 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/40">${hitungTotalGarduGab(item)}</td>
        ${trafoCells}
        <td class="p-3.5 text-center font-black text-emerald-800 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/40">${hitungTotalTrafoGab(item)}</td>
        <td class="p-3.5 text-center">${aksiButtonsHTML("editRekapGabungan", "hapusRekapGabungan", item.id)}</td>
      </tr>
    `;
    })
    .join("");
}

function getRekapGabunganFooterHTML() {
  const list = filterRekapGabungan();
  if (list.length === 0) return "";

  const t = hitungTotalSemuaRekapGabungan(list);
  const td = "p-3.5 text-center text-slate-800 dark:text-slate-100";
  const jtmFooter = RG_JTM_KOLOM.map(
    (k) => `<td class="${td}">${t[k.key].toFixed(3)}</td>`,
  ).join("");
  const garduFooter = RG_GARDU_KOLOM.map(
    (k) => `<td class="${td}">${t[k.key]}</td>`,
  ).join("");
  const trafoFooter = RG_TRAFO_KOLOM.map(
    (k) => `<td class="${td}">${t[k.key]}</td>`,
  ).join("");

  return `
    <tr class="bg-yellow-100 dark:bg-yellow-900/30 font-bold">
      <td colspan="5" class="p-3.5 text-right text-slate-700 dark:text-slate-100">JUMLAH TOTAL:</td>
      ${jtmFooter}
      <td class="p-3.5 text-center bg-emerald-200/70 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-200">${t.jtmTotal.toFixed(3)}</td>
      ${garduFooter}
      <td class="p-3.5 text-center bg-emerald-200/70 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-200">${t.garduTotal}</td>
      ${trafoFooter}
      <td class="p-3.5 text-center bg-emerald-200/70 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-200">${t.trafoTotal}</td>
      <td class="p-3.5"></td>
    </tr>
  `;
}

function renderRekapGabunganToolbar() {
  const daftarGardu = daftarGarduIndukGabungan();
  return `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="relative w-full sm:max-w-md">
        <i data-lucide="search" class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
        <input
          type="text"
          value="${rekapGabunganSearch}"
          oninput="handleRekapGabunganSearch(this.value)"
          placeholder="Cari gardu induk, penyulang..."
          class="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100"
        />
      </div>
      <div class="flex items-center gap-2 flex-wrap justify-end">
        <select
          onchange="handleRekapGabunganGarduFilter(this.value)"
          class="px-3 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          <option value="Semua Gardu Induk" ${rekapGabunganGarduFilter === "Semua Gardu Induk" ? "selected" : ""}>Semua Gardu Induk</option>
          ${daftarGardu
            .map(
              (g) =>
                `<option value="${g}" ${rekapGabunganGarduFilter === g ? "selected" : ""}>${g}</option>`,
            )
            .join("")}
        </select>
        <button onclick="resetRekapGabunganFilter()" class="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-all">
          Reset
        </button>
        <button onclick="exportRekapGabunganToCSV()" class="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-all shadow-sm whitespace-nowrap">
          <i data-lucide="file-spreadsheet" class="w-4 h-4"></i>
          Export Excel
        </button>
        <button onclick="openAddRekapGabunganModal()" class="flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-700 hover:bg-sky-800 text-white rounded-xl text-sm font-semibold transition-all shadow-sm whitespace-nowrap">
          <i data-lucide="plus" class="w-4 h-4"></i>
          Tambah Rekap Laporan
        </button>
      </div>
    </div>
  `;
}

function renderRekapGabunganContent() {
  const jtmHeaderCells = RG_JTM_KOLOM.map(
    (k) => `<th class="p-2 text-center">${k.label}</th>`,
  ).join("");
  const garduHeaderCells = RG_GARDU_KOLOM.map(
    (k) => `<th class="p-2 text-center">${k.label}</th>`,
  ).join("");
  const trafoHeaderCells = RG_TRAFO_KOLOM.map(
    (k) => `<th class="p-2 text-center">${k.label}</th>`,
  ).join("");

  return `
    <div class="space-y-4 pt-4">
      ${renderRekapGabunganToolbar()}
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 text-[11px] uppercase tracking-wider">
                <th rowspan="2" class="p-3.5 align-middle">NO</th>
                <th rowspan="2" class="p-3.5 align-middle">GARDU INDUK</th>
                <th rowspan="2" class="p-3.5 align-middle">TRAFO</th>
                <th rowspan="2" class="p-3.5 align-middle">DAYA (MW)</th>
                <th rowspan="2" class="p-3.5 align-middle">PENYULANG</th>
                <th colspan="${RG_JTM_KOLOM.length + 1}" class="p-3.5 text-center bg-slate-500 text-white text-sm tracking-wide">JTM</th>
                <th colspan="${RG_GARDU_KOLOM.length + 1}" class="p-3.5 text-center bg-blue-700 text-white text-sm tracking-wide">GARDU</th>
                <th colspan="${RG_TRAFO_KOLOM.length + 1}" class="p-3.5 text-center bg-emerald-700 text-white text-sm tracking-wide">TRAFO (KAPASITAS KVA)</th>
                <th rowspan="2" class="p-3.5 align-middle">AKSI</th>
              </tr>
              <tr class="bg-slate-400 dark:bg-slate-600 text-white text-[10px] uppercase tracking-wider">
                ${jtmHeaderCells}
                <th class="p-2 text-center bg-emerald-600">TOTAL</th>
                ${garduHeaderCells}
                <th class="p-2 text-center bg-emerald-600">TOTAL</th>
                ${trafoHeaderCells}
                <th class="p-2 text-center bg-emerald-600">TOTAL</th>
              </tr>
            </thead>
            <tbody class="text-xs text-slate-700 dark:text-slate-200">
              ${getRekapGabunganRowsHTML()}
            </tbody>
            <tfoot class="text-xs">
              ${getRekapGabunganFooterHTML()}
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  `;
}

// ==========================================
// TAB UTAMA HALAMAN LAPORAN
// ==========================================

const LAPORAN_MAIN_TABS = [
  { key: "rekap", label: "Rekap Pengukuran", icon: "clipboard-list" },
  { key: "beban", label: "Gardu Rekap", icon: "activity" },
  { key: "trafo", label: "Trafo Rekap", icon: "users" },
  { key: "kubikel", label: "Kubikel Rekap", icon: "info" },
  { key: "gardu_lwl", label: "Gardu LWL Rekap", icon: "mail" },
  { key: "rekap_gabungan", label: "Rekap Laporan", icon: "layers" },
];

function renderLaporanTabNav() {
  const tabsHTML = LAPORAN_MAIN_TABS.map((tab) => {
    const isActive = laporanMainTab === tab.key;
    return `
      <button
        onclick="setLaporanMainTab('${tab.key}')"
        class="flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
          isActive
            ? "border-sky-600 text-sky-700 dark:text-sky-400"
            : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:border-slate-300"
        }"
      >
        <i data-lucide="${tab.icon}" class="w-4 h-4"></i>
        ${tab.label}
      </button>
    `;
  }).join("");

  return `
    <div class="flex items-center gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-t-2xl px-2">
      ${tabsHTML}
    </div>
  `;
}

function renderHalamanKosong(judul) {
  return `
    <div class="bg-white dark:bg-slate-800 rounded-b-2xl shadow-sm border border-t-0 border-slate-200 dark:border-slate-700 p-16 flex items-center justify-center">
      <span class="px-4 py-2 rounded-lg bg-sky-700 text-white font-bold text-sm text-center">
        Halaman ${judul} belum dibuat / masih kosong
      </span>
    </div>
  `;
}

export function renderLaporan() {
  pastikanRekapTermuat();
  return `
    <div class="space-y-4">
      ${renderTahunSelector()}
      <div class="space-y-0">
        ${renderLaporanTabNav()}
        <div id="laporan-content">
          ${renderLaporanContent()}
        </div>
      </div>
    </div>
  `;
}

export function renderLaporanContent() {
  if (laporanMainTab === "rekap") return renderRekapPengukuranContent();
  if (laporanMainTab === "beban") return renderGarduRekapContent();
  if (laporanMainTab === "trafo") return renderTrafoRekapContent();
  if (laporanMainTab === "kubikel") return renderKubikelRekapContent();
  if (laporanMainTab === "gardu_lwl") return renderGarduLwlContent();
  if (laporanMainTab === "rekap_gabungan") return renderRekapGabunganContent();
  return renderHalamanKosong("Ini");
}

export function renderRekapPengukuranContent() {
  return `
    <div class="space-y-6 pt-4">
      <!-- Toolbar Navigasi & Filter Atas -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">

        <!-- Tab Navigasi Rekap -->
        <div class="flex items-center gap-2 bg-slate-100 dark:bg-slate-700/50 p-1.5 rounded-xl">
          <button onclick="setReportSubTab('rekap')" class="px-4 py-2 rounded-lg text-xs font-semibold transition-all ${reportSubTab === "rekap" ? "bg-sky-700 text-white shadow-sm" : "text-slate-600 dark:text-slate-300 hover:text-slate-900"}">
            Rekap Laporan
          </button>
          <button onclick="setReportSubTab('bermasalah')" class="px-4 py-2 rounded-lg text-xs font-semibold transition-all ${reportSubTab === "bermasalah" ? "bg-sky-700 text-white shadow-sm" : "text-slate-600 dark:text-slate-300 hover:text-slate-900"}">
            Gardu Bermasalah
          </button>
          <button onclick="setReportSubTab('tertinggi')" class="px-4 py-2 rounded-lg text-xs font-semibold transition-all ${reportSubTab === "tertinggi" ? "bg-sky-700 text-white shadow-sm" : "text-slate-600 dark:text-slate-300 hover:text-slate-900"}">
            Beban Tertinggi
          </button>
        </div>

        <!-- Filter Search + Action Buttons -->
        <div class="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="${reportSubTab === "rekap" ? "Filter Penyulang..." : "Filter No Gardu / Petugas..."}"
            value="${reportSearch}"
            oninput="handleReportSearch(this.value)"
            class="px-3.5 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 w-full sm:w-48 text-slate-800 dark:text-slate-100"
          />

          <!-- Action Buttons -->
          <button onclick="exportRekapPengukuranToExcel()" class="flex items-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold transition-all shadow-sm">
  <i data-lucide="file-spreadsheet" class="w-4 h-4"></i>
  Export Excel
</button>
          <button onclick="window.print()" class="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold transition-all shadow-sm">
            <i data-lucide="printer" class="w-4 h-4"></i>
            Cetak PDF
          </button>
          ${
            reportSubTab === "rekap"
              ? `
          <button onclick="openAddRekapSemesterModal()" class="flex items-center gap-2 px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white rounded-xl text-xs font-semibold transition-all shadow-sm">
            <i data-lucide="plus" class="w-4 h-4"></i>
            Tambah Rekap Laporan
          </button>
          `
              : ""
          }
        </div>
      </div>

      <!-- Area Header Dokumen Resmi -->
      <div class="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div class="flex flex-col md:flex-row justify-between items-start md:items-end pb-4 border-b border-slate-200 dark:border-slate-700 mb-6">
          <div>
            <h1 class="text-xl font-black tracking-tight text-slate-900 dark:text-white uppercase">PT PLN (Persero) ULP Leuwiliang</h1>
            <h2 class="text-sm font-bold text-slate-600 dark:text-slate-300 uppercase">${reportSubTab === "rekap" ? "ANALISIS REALISIASI PENGUKURAN BEBAN GARDU" : "REKAP DATA PENGUKURAN BEBAN GARDU"} — TAHUN ${labelTahunAktif()}</h2>
          </div>
          <div class="text-right mt-4 md:mt-0">
            <span class="text-xs font-bold text-sky-800 dark:text-sky-400 block tracking-wider">DOKUMEN RESMI OPERASIONAL</span>
            <span class="text-xs text-slate-400">Dicetak: ${new Date().toLocaleDateString("id-ID")}</span>
          </div>
        </div>

        ${
          reportSubTab === "rekap"
            ? renderRekapSemesterTable()
            : `
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-sky-900 text-white text-[11px] uppercase tracking-wider">
                <th class="p-3.5 rounded-l-lg">ID</th>
                <th class="p-3.5">GARDU / PENYULANG</th>
                <th class="p-3.5">TANGGAL</th>
                <th class="p-3.5">TEGANGAN</th>
                <th class="p-3.5">ARUS (R/S/T)</th>
                <th class="p-3.5">BEBAN</th>
                <th class="p-3.5">STATUS</th>
                <th class="p-3.5 text-center rounded-r-lg">DETAIL</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700/50 text-xs text-slate-700 dark:text-slate-200">
              ${getFilteredPengukuranHTML()}
            </tbody>
          </table>
        </div>
        `
        }
      </div>
    </div>
  `;
}

// ================================================================
// BIND SEMUA FUNGSI YANG DIPAKAI DI onclick / oninput KE window
// ================================================================
if (typeof window !== "undefined") {
  Object.assign(window, {
    setLaporanMainTab,
    setLaporanTahun,
    tambahTahunLaporan,

    setReportSubTab,
    handleReportSearch,
    handlePenyulangFilter,
    tinjauLaporan,
    exportToCSV,
    exportRekapPengukuranToExcel,
    exportRekapLaporanToExcel,

    openAddRekapSemesterModal,
    editRekapSemester,
    hapusRekapSemester,

    handleGarduRekapSearch,
    exportGarduRekapToCSV,
    openAddGarduRekapModal,
    editGarduRekap,
    hapusGarduRekap,

    handleTrafoRekapSearch,
    exportTrafoRekapToCSV,
    openAddTrafoRekapModal,
    editTrafoRekap,
    hapusTrafoRekap,

    handleKubikelRekapSearch,
    exportKubikelRekapToCSV,
    openAddKubikelRekapModal,
    editKubikelRekap,
    hapusKubikelRekap,

    handleGarduLwlSearch,
    exportGarduLwlToCSV,
    openAddGarduLwlModal,
    editGarduLwl,
    hapusGarduLwl,

    handleRekapGabunganSearch,
    handleRekapGabunganGarduFilter,
    resetRekapGabunganFilter,
    exportRekapGabunganToCSV,
    openAddRekapGabunganModal,
    editRekapGabungan,
    hapusRekapGabungan,
  });
}
