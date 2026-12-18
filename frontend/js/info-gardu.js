import {
  cariGarduInduk,
  hitungINomTrafo,
  getAnalisaTrafoData,
} from "./master-gardu.js";
import { pengukuranSiangList, pengukuranMalamList } from "./data.js";

import { getBebanGardu, saveBebanGardu, getGardu, updateGardu } from "./api.js";
import { garduList } from "./data.js";
import {
  formatTanggalIndo,
  hitungTotalBebanJurusan,
  statusBebanFase,
  hitungKeseimbangan,
  showToast,
  closeModal,
} from "./helpers.js";
import { renderLaporanContent } from "./laporan.js";
import ExcelJS from "exceljs";
// ============================================================
// STATE / VARIABEL GLOBAL HALAMAN "INFO GARDU"
// ============================================================
// infoSubTab -> nyimpen sub-tab mana yang lagi aktif di halaman Info Gardu.
// Kalau mau nambah sub-tab baru, mulai dari sini + renderInfoSubMenu() + renderInfoContent() di bawah.
export let infoSubTab = "gardu"; // 'gardu' | 'kubikel' | 'penyulang' | 'petugas'

// selectedInfoGarduId -> id gardu yang lagi dipilih/ditampilkan di kartu Informasi Gardu & Beban Gardu.
export let selectedInfoGarduId = null; // id gardu yang sedang ditampilkan di kartu Informasi Gardu

// ============================================================
// STATE DATA BEBAN GARDU (DARI BACKEND)
// ============================================================
// bebanGarduData        -> data beban { siang: {jurusan, tegangan}, malam: {jurusan, tegangan} } hasil fetch
// bebanGarduLoadedForId -> id gardu yang sudah dicoba di-load (berhasil ATAU gagal, biar nggak looping)
// bebanGarduLoading     -> true selama request berjalan
let bebanGarduData = null;
let bebanGarduLoadedForId = null;
let bebanGarduLoading = false;

// STATE LOADING DAFTAR GARDU DARI BACKEND (biar data dummy di data.js gak kepake)
let garduListLoaded = false;
let garduListLoading = false;

async function loadGarduListFromBackend() {
  garduListLoading = true;
  try {
    const freshList = await getGardu();
    garduList.length = 0;
    garduList.push(...freshList);
  } catch (err) {
    showToast("Gagal memuat daftar gardu: " + err.message, "error");
  } finally {
    garduListLoaded = true;
    garduListLoading = false;
    refreshInfoOrLaporanContent();
  }
}

async function loadBebanGarduData(garduId) {
  bebanGarduLoading = true;
  refreshInfoOrLaporanContent();
  try {
    bebanGarduData = await getBebanGardu(garduId);
  } catch (err) {
    showToast("Gagal memuat data beban gardu: " + err.message, "error");
    bebanGarduData = null;
  } finally {
    bebanGarduLoadedForId = garduId; // sudah dicoba, jangan diulang otomatis
    bebanGarduLoading = false;
    refreshInfoOrLaporanContent();
  }
}

// Ambil data beban untuk gardu tertentu.
// Kalau data backend sudah ter-load untuk gardu ini -> pakai itu.
// Kalau belum -> fallback ke data lama di memori (gardu.bebanSiang / gardu.bebanMalam).
function ambilDataBeban(gardu) {
  if (bebanGarduData && bebanGarduLoadedForId === gardu.id) {
    return bebanGarduData;
  }
  return { siang: gardu.bebanSiang, malam: gardu.bebanMalam };
}

// Dipanggil tiap kali user klik tombol tab (lihat renderInfoSubMenu di bawah).
// Kalau mau nambah efek tambahan pas ganti tab, edit di sini.
export function setInfoSubTab(tab) {
  infoSubTab = tab;
  if (window.render) window.render();
}

// ============================================================
// MENU TAB (Data Trafo / Beban Gardu / dst)
// ============================================================
// EDIT DI SINI kalau mau: ubah nama tab, urutan tab, icon tab, atau nambah/hapus tab.
// Setiap item di array "tabs" = satu tombol tab yang muncul di layar.
// id -> dipakai untuk cocokin ke infoSubTab & switch-case di renderInfoContent()
// label -> teks yang tampil di tombol
// icon -> nama icon dari Lucide Icons (https://lucide.dev/icons)
export function renderInfoSubMenu() {
  const tabs = [
    { id: "gardu", label: "Data Trafo", icon: "zap" },
    { id: "kubikel", label: "Beban Gardu", icon: "layers" },
  ];

  return `
    <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 overflow-x-auto pb-1">
      ${tabs
        .map(
          (tab) => `
        <button
          onclick="setInfoSubTab('${tab.id}')"
          class="flex items-center gap-2 px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            infoSubTab === tab.id
              ? "border-sky-600 text-sky-700 dark:text-sky-400 bg-white dark:bg-slate-800 shadow-sm"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }"
        >
          <i data-lucide="${tab.icon}" class="w-4 h-4"></i>
          ${tab.label}
        </button>
      `,
        )
        .join("")}
    </div>
  `;
}

// ============================================================
// PEMBUNGKUS UTAMA HALAMAN INFO GARDU
// ============================================================
// Ini yang dipanggil dari luar file (main.js dkk) buat nampilin seluruh halaman Info Gardu.
// Isinya cuma nyusun: menu tab + konten sesuai tab yang aktif. Jarang perlu diedit.
export function renderInfoGardu() {
  return `
    <div class="space-y-4">
      ${renderInfoSubMenu()}
      <div id="info-content">
        ${renderInfoContent()}
      </div>
    </div>
  `;
}

// ============================================================
// ROUTER KONTEN SESUAI TAB YANG DIPILIH
// ============================================================
// EDIT DI SINI kalau nambah tab baru di renderInfoSubMenu() di atas -> tambahin case baru juga di sini,
// arahkan ke fungsi render yang sesuai.
export function renderInfoContent() {
  switch (infoSubTab) {
    case "gardu":
      return renderInfoDataGardu(); // Tab "Data Trafo"
    case "kubikel":
      return renderInfoDataTrafo(); // Tab "Beban Gardu"
    case "penyulang":
      return renderInfoDataPenyulang(); // belum dipakai (tab-nya belum ada di menu)
    case "petugas":
      return renderInfoDataPetugas(); // belum dipakai (tab-nya belum ada di menu)
    default:
      return "";
  }
}

// ============================================================
// HALAMAN "BELUM ADA" (placeholder)
// ============================================================
// Ini cuma tampilan sementara buat tab yang belum dibikin kontennya.
// Kalau nanti mau bikin halaman "Penyulang" atau "Petugas" beneran, ganti isi return-nya di sini.
export function renderInfoDataPenyulang() {
  return `<div class="p-8 text-center text-slate-500 font-medium">Halaman belum ada</div>`;
}

export function renderInfoDataPetugas() {
  return `<div class="p-8 text-center text-slate-500 font-medium">Halaman belum ada</div>`;
}

// ============================================================
// REFRESH KONTEN TANPA RELOAD HALAMAN
// ============================================================
// Dipanggil tiap kali data gardu berubah (setelah edit/simpan/reset) biar tampilan ke-update
// tanpa perlu reload seluruh halaman. Biasanya nggak perlu diedit.
export function refreshInfoOrLaporanContent() {
  const infoContent = document.getElementById("info-content");
  if (infoContent) {
    infoContent.innerHTML = renderInfoContent();
    if (window.lucide) window.lucide.createIcons();
  }
  const laporanContent = document.getElementById("laporan-content");
  if (laporanContent) {
    laporanContent.innerHTML = renderLaporanContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

// ============================================================
// TAB "BEBAN GARDU" -> BAGIAN 1 & 2: TABEL BEBAN SIANG / MALAM
// ============================================================
// Fungsi ini dipakai 2x (dipanggil dengan periode "siang" dan "malam") untuk render
// tabel arus per jurusan + tabel tegangan + ringkasan beban total per fase (R/S/T/N).
//
// EDIT DI SINI kalau mau:
// - Ganti warna background blok siang/malam -> lihat variabel "skema" di bawah (bg, judulColor)
// - Ganti label judul blok ("1. BEBAN SIANG" / "2. BEBAN MALAM")
// - Ganti warna badge R/S/T/N -> lihat "rstnColors"
// - Ganti ambang batas status (Normal/Overload/dst) -> itu diatur di statusBebanFase() (file helpers.js),
//   sedangkan "batas" (angka %) diambil dari data gardu.batasOverload
export function renderBebanPeriodeSection(gardu, periode) {
  const beban = ambilDataBeban(gardu);
  const data = periode === "siang" ? beban.siang : beban.malam;
  const total = hitungTotalBebanJurusan(data.jurusan);
  const inominal = Number(gardu.inominalTrfo) || 0;
  const batas = Number(gardu.batasOverload) || 80;

  // Pengaturan warna & judul blok, beda untuk siang vs malam
  const skema =
    periode === "siang"
      ? {
          bg: "bg-yellow-300/100 dark:bg-yellow-600/20",
          judul: "1. BEBAN SIANG",
          judulColor: "text-slate-900 dark:text-yellow-200",
        }
      : {
          bg: "bg-sky-300/100 dark:bg-sky-700/20",
          judul: "2. BEBAN MALAM",
          judulColor: "text-slate-900 dark:text-sky-200",
        };

  // Hitung persentase arus terhadap arus nominal trafo, lalu tentukan status (Normal/Overload/dst)
  const persenFase = (arus) => (inominal ? (arus / inominal) * 100 : 0);
  const badge = (persen) => {
    const st = statusBebanFase(persen, batas);
    return `<span class="font-bold text-[11px] ${st.color}">${st.label}</span>`;
  };

  // Konfigurasi kolom fase R/S/T/N (urutan & warna badge tiap fase)
  const rstn = ["r", "s", "t", "n"];
  const rstnLabel = { r: "R", s: "S", t: "T", n: "N" };
  const rstnColors = {
    r: "bg-red-500 text-white",
    s: "bg-slate-800 text-white",
    t: "bg-slate-800 text-white",
    n: "bg-sky-500 text-white",
  };

  // Bangun header tabel "JURUSAN 1", "JURUSAN 2", dst -> otomatis sebanyak data.jurusan
  const jurusanHeaderCols = data.jurusan
    .map(
      (_, i) =>
        `<th colspan="4" class="p-2 border border-slate-400/40 text-center text-[11px] font-bold whitespace-nowrap">JURUSAN ${i + 1}</th>`,
    )
    .join("");

  // Sub-header R/S/T/N di bawah tiap kolom JURUSAN
  const subHeaderCols = data.jurusan
    .map(() =>
      rstn
        .map(
          (k) =>
            `<th class="p-1.5 border border-slate-400/40 text-[10px] ${rstnColors[k]}">${rstnLabel[k]}</th>`,
        )
        .join(""),
    )
    .join("");

  // Baris nilai arus (Ampere) untuk tiap jurusan & tiap fase
  const valueCols = data.jurusan
    .map((j) =>
      rstn
        .map(
          (k) =>
            `<td class="p-2 border border-slate-400/40 text-center font-bold bg-white dark:bg-slate-800">${j[k] || 0}</td>`,
        )
        .join(""),
    )
    .join("");

  return `
    <div class="rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700 shadow-sm">
      <div class="${skema.bg} p-4">
        <h3 class="font-black text-sm underline mb-3 ${skema.judulColor}">${skema.judul}</h3>
        <div class="overflow-x-auto">
          <!-- Tabel arus per jurusan -->
          <table class="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th rowspan="2" class="p-2 border border-slate-400/40 bg-white/60 dark:bg-slate-800/60 text-left text-[11px] font-bold whitespace-nowrap">BEBAN PER<br/>JURUSAN</th>
                ${jurusanHeaderCols}
              </tr>
              <tr>${subHeaderCols}</tr>
            </thead>
            <tbody>
              <tr>
                <td class="p-2 border border-slate-400/40 bg-slate-50 dark:bg-slate-700 font-semibold whitespace-nowrap">Arus (Ampere)</td>
                ${valueCols}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2">
        <!-- Kolom kiri: Tegangan di Gardu (R-N, R-S, S-N, dst) -->
        <div class="p-4 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700">
          <h4 class="font-bold text-xs uppercase mb-2 border-b border-slate-200 dark:border-slate-600 pb-1 text-slate-600 dark:text-slate-300">Tegangan di Gardu</h4>
          <div class="grid grid-cols-2 gap-y-1.5 text-xs text-slate-700 dark:text-slate-200">
            <span>R - N</span><span class="font-semibold">${data.tegangan.rn || 0} V</span>
            <span>R - S</span><span class="font-semibold">${data.tegangan.rs || 0} V</span>
            <span>S - N</span><span class="font-semibold">${data.tegangan.sn || 0} V</span>
            <span>S - T</span><span class="font-semibold">${data.tegangan.st || 0} V</span>
            <span>T - N</span><span class="font-semibold">${data.tegangan.tn || 0} V</span>
            <span>T - R</span><span class="font-semibold">${data.tegangan.tr || 0} V</span>
          </div>
        </div>
        <!-- Kolom kanan: Ringkasan Beban Total (R/S/T/N) + persen + status -->
        <div class="p-4 bg-white dark:bg-slate-800 border-t border-l-0 md:border-l border-slate-200 dark:border-slate-700">
          <div class="flex justify-between items-center mb-2 border-b border-slate-200 dark:border-slate-600 pb-1">
            <h4 class="font-bold text-xs uppercase text-slate-600 dark:text-slate-300">Beban Total ${periode === "siang" ? "Beban Siang" : "Beban Malam"}</h4>
            <span class="text-[10px] text-slate-400">Kapasitas: ${inominal} A</span>
          </div>
          <div class="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
            ${rstn
              .map((k) => {
                const arus = total[k];
                const persen = persenFase(arus);
                return `<div class="flex justify-between items-center"><span>${rstnLabel[k]} : <strong>${arus} A</strong></span><span>${persen.toFixed(2)}% ${badge(persen)}</span></div>`;
              })
              .join("")}
          </div>
        </div>
      </div>
    </div>
  `;
}

// ============================================================
// TAB "BEBAN GARDU" -> BAGIAN 3: KAPASITAS TERPAKAI (kartu hijau)
// ============================================================
// Nampilin 4 kartu: Rata-rata Siang, Rata-rata Malam, Maks Siang, Maks Malam (dalam satuan kVA).
//
// EDIT DI SINI kalau mau:
// - Ganti rumus konversi Ampere -> kVA -> lihat "kvaFromArus" (asumsi tegangan line-to-line 380V, pakai rumus √3 × V × I)
// - Ganti warna kartu -> lihat class di dalam function "kartu"
export function renderKapasitasTerpakai(gardu) {
  const beban = ambilDataBeban(gardu);
  const totalSiang = hitungTotalBebanJurusan(beban.siang.jurusan);
  const totalMalam = hitungTotalBebanJurusan(beban.malam.jurusan);
  const batas = Number(gardu.batasOverload) || 80;
  const kapasitasKva = Number(gardu.kapasitasKva) || 1;

  const rataSiang = (totalSiang.r + totalSiang.s + totalSiang.t) / 3;
  const rataMalam = (totalMalam.r + totalMalam.s + totalMalam.t) / 3;
  const maksSiang = Math.max(totalSiang.r, totalSiang.s, totalSiang.t);
  const maksMalam = Math.max(totalMalam.r, totalMalam.s, totalMalam.t);

  // RUMUS KONVERSI ARUS -> kVA (asumsi tegangan line-to-line 380V). Ganti angka 380 di sini kalau tegangan sistemnya beda.
  const kvaFromArus = (arus) => (Math.sqrt(3) * 380 * arus) / 1000;

  // Template 1 kartu kapasitas (dipakai 4x: Rata-rata Siang/Malam, Maks Siang/Malam)
  const kartu = (label, arus) => {
    const kva = kvaFromArus(arus);
    const persen = (kva / kapasitasKva) * 100;
    const st = statusBebanFase(persen, batas);
    return `
      <div class="bg-white dark:bg-slate-800 rounded-xl p-3.5 border border-emerald-200 dark:border-emerald-900">
        <p class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">${label}</p>
        <p class="text-sm font-black text-slate-800 dark:text-white">${kva.toFixed(2)} kVA</p>
        <p class="text-xs font-bold ${st.color}">${persen.toFixed(2)}% ${st.label}</p>
      </div>
    `;
  };

  return `
    <div class="rounded-2xl overflow-hidden border border-emerald-300 dark:border-emerald-800">
      <div class="bg-emerald-100 dark:bg-emerald-950/100 p-4">
        <h3 class="font-black text-sm underline mb-3 text-emerald-900 dark:text-emerald-300">3. KAPASITAS TERPAKAI</h3>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          ${kartu("Rata-rata Siang", rataSiang)}
          ${kartu("Rata-rata Malam", rataMalam)}
          ${kartu("Maks Siang", maksSiang)}
          ${kartu("Maks Malam", maksMalam)}
        </div>
      </div>
    </div>
  `;
}

// ============================================================
// TAB "BEBAN GARDU" -> BAGIAN 4: KESEIMBANGAN BEBAN
// ============================================================
// Nampilin apakah beban antar fase (R/S/T) seimbang atau tidak, untuk siang & malam.
// Rumus keseimbangan dihitung di helpers.js -> hitungKeseimbangan(). Kalau mau ubah rumus/ambang
// seimbang-tidaknya, edit di file helpers.js, bukan di sini.
//
// EDIT DI SINI kalau mau:
// - Ganti label ambang batas OVERLOAD / UNDERLOAD / NORMAL yang muncul di legenda bawah
//   (lihat bagian `<span class="px-2 py-1 rounded ...">` di return)
export function renderKeseimbanganBeban(gardu) {
  const beban = ambilDataBeban(gardu);
  const totalSiang = hitungTotalBebanJurusan(beban.siang.jurusan);
  const totalMalam = hitungTotalBebanJurusan(beban.malam.jurusan);
  const ksSiang = hitungKeseimbangan(totalSiang.r, totalSiang.s, totalSiang.t);
  const ksMalam = hitungKeseimbangan(totalMalam.r, totalMalam.s, totalMalam.t);

  const kartu = (label, ks) => `
    <div class="bg-white dark:bg-slate-800 rounded-xl p-3.5 border ${ks.label === "SEIMBANG" ? "border-emerald-200 dark:border-emerald-900" : "border-red-200 dark:border-red-900"}">
      <p class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">${label}</p>
      <p class="text-sm font-black ${ks.label === "SEIMBANG" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}">${ks.persen}% - ${ks.label}</p>
    </div>
  `;

  return `
    <div class="rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700">
      <div class="bg-slate-100 dark:bg-slate-700/40 p-4">
        <h3 class="font-black text-sm underline mb-3 text-slate-800 dark:text-white">4. KESEIMBANGAN BEBAN</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
          ${kartu("Keseimbangan Siang", ksSiang)}
          ${kartu("Keseimbangan Malam", ksMalam)}
        </div>
        <!-- Legenda ambang batas status (teks statis, angka overload ambil dari data gardu.batasOverload) -->
        <div class="flex flex-wrap gap-2 text-[10px]">
          <span class="px-2 py-1 rounded bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 font-semibold">OVERLOAD &gt; ${gardu.batasOverload || 80}%</span>
          <span class="px-2 py-1 rounded bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 font-semibold">UNDERLOAD &lt; 30%</span>
          <span class="px-2 py-1 rounded bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 font-semibold">NORMAL 30% - ${gardu.batasOverload || 80}%</span>
        </div>
      </div>
    </div>
  `;
}

// ============================================================
// TAB "BEBAN GARDU" -> HALAMAN UTAMA (gabungan bagian 1-4 + toolbar)
// ============================================================
// Ini yang nyusun keseluruhan tab "Beban Gardu": dropdown pilih gardu, tombol-tombol aksi
// (Edit Beban Siang/Malam, Reset, Ekspor CSV, Cetak), header ringkas, lalu 4 bagian di atas.
//
// Data beban diambil dari backend (loadBebanGarduData). Selama loading / gagal, yang tampil
// adalah pesan status, bukan tabel.
//
// EDIT DI SINI kalau mau:
// - Ganti teks/warna tombol toolbar (Edit Beban Siang, Edit Beban Malam, Reset Data, Ekspor CSV/Excel, Cetak/PDF)
// - Ganti urutan section yang ditampilkan (siang/malam/kapasitas/keseimbangan) -> lihat bagian
//   <div id="beban-gardu-print-area">
export function renderInfoDataTrafo() {
  if (!garduListLoaded && !garduListLoading) {
    loadGarduListFromBackend();
  }
  if (garduListLoading) {
    return `<div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-10 text-center text-slate-400 italic">Memuat data gardu...</div>`;
  }

  if (!selectedInfoGarduId && garduList.length) {
    selectedInfoGarduId = garduList[0].id;
  }
  const gardu = garduList.find((g) => g.id === selectedInfoGarduId);

  if (!gardu) {
    return `<div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-10 text-center text-slate-400 italic">Belum ada data gardu.</div>`;
  }

  // Belum pernah di-load untuk gardu ini -> mulai fetch dari backend
  if (bebanGarduLoadedForId !== gardu.id && !bebanGarduLoading) {
    loadBebanGarduData(gardu.id);
  }
  // Lagi loading (atau data yang ada masih milik gardu lain)
  if (bebanGarduLoading || bebanGarduLoadedForId !== gardu.id) {
    return `<div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-10 text-center text-slate-400 italic">Memuat data beban gardu...</div>`;
  }
  // Sudah dicoba tapi gagal
  if (!bebanGarduData) {
    return `<div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-10 text-center text-red-400 italic">Data beban gardu gagal dimuat. Coba refresh halaman.</div>`;
  }

  return `
    <div class="space-y-4">
      <!-- Toolbar: Pilih Gardu + Aksi -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <label class="text-xs font-semibold text-slate-500 dark:text-slate-400">Pilih Gardu:</label>
          <select onchange="handleSelectInfoGarduTrafo(this.value)" class="px-3 py-2 rounded-xl text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100">
            ${garduList
              .map(
                (g) =>
                  `<option value="${g.id}" ${g.id === gardu.id ? "selected" : ""}>${g.noGardu} - ${g.namaGardu}</option>`,
              )
              .join("")}
          </select>
        </div>
        <!-- Tombol-tombol aksi (sembunyi otomatis saat print, lihat class print:hidden) -->
        <div class="flex flex-wrap items-center gap-2 print:hidden">
          <button onclick="openEditBebanGarduModal('${gardu.id}', 'siang')" class="px-3.5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-semibold shadow-sm">Edit Beban Siang</button>
          <button onclick="openEditBebanGarduModal('${gardu.id}', 'malam')" class="px-3.5 py-2.5 bg-sky-700 hover:bg-sky-800 text-white rounded-xl text-xs font-semibold shadow-sm">Edit Beban Malam</button>
          <button onclick="resetBebanGardu('${gardu.id}')" class="px-3.5 py-2.5 bg-slate-600 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold shadow-sm">Reset Data</button>
          <button onclick="exportBebanGarduToCSV('${gardu.id}')" class="flex items-center gap-2 px-3.5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold shadow-sm">
            <i data-lucide="file-spreadsheet" class="w-4 h-4"></i>
            Ekspor CSV/Excel
          </button>
          <button onclick="printBebanGardu()" class="px-3.5 py-2.5 bg-slate-800 hover:bg-black text-white rounded-xl text-xs font-semibold shadow-sm">Cetak / PDF</button>
        </div>
      </div>

      <!-- Header ringkas (Lokasi, Tanggal, Inominal, Batas Overload) -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 flex flex-wrap gap-x-8 gap-y-2 text-xs">
        <span><strong class="text-slate-400 font-medium">LOKASI/GARDU:</strong> <span class="font-bold text-sky-700 dark:text-sky-400">${gardu.noGardu} - ${gardu.namaGardu}</span></span>
        <span><strong class="text-slate-400 font-medium">TANGGAL:</strong> <span class="font-bold">${new Date().toISOString().slice(0, 10)}</span></span>
        <span><strong class="text-slate-400 font-medium">INOMINAL TRFO:</strong> <span class="font-bold">${gardu.inominalTrfo || 0} A</span></span>
        <span><strong class="text-slate-400 font-medium">BATAS OVERLOAD:</strong> <span class="font-bold text-red-600 dark:text-red-400">${gardu.batasOverload || 80}%</span></span>
      </div>

      <!-- Gabungan 4 bagian: Beban Siang, Beban Malam, Kapasitas Terpakai, Keseimbangan Beban -->
      <div id="beban-gardu-print-area" class="space-y-4">
        ${renderBebanPeriodeSection(gardu, "siang")}
        ${renderBebanPeriodeSection(gardu, "malam")}
        ${renderKapasitasTerpakai(gardu)}
        ${renderKeseimbanganBeban(gardu)}
      </div>
    </div>
  `;
}

// Dipanggil saat user ganti pilihan gardu di dropdown tab "Beban Gardu"
export function handleSelectInfoGarduTrafo(id) {
  selectedInfoGarduId = id;
  refreshInfoOrLaporanContent();
}

// Tombol "Cetak / PDF" di tab Beban Gardu -> langsung manggil print browser bawaan
export function printBebanGardu() {
  window.print();
}

// ============================================================
// EKSPOR DATA BEBAN GARDU KE FILE CSV/EXCEL
// ============================================================
// Dipanggil dari tombol "Ekspor CSV/Excel". Fungsi ini nyusun teks CSV baris per baris,
// lalu langsung men-download-nya sebagai file .csv.
//
// EDIT DI SINI kalau mau:
// - Ganti urutan/isi kolom yang diekspor
// - Ganti format nama file hasil download -> lihat bagian a.setAttribute("download", ...)
// - Ganti teks notifikasi setelah berhasil -> lihat showToast(...) paling bawah fungsi ini

// Tambahkan BOM (\uFEFF) supaya karakter dibaca benar saat dibuka di Excel
export async function exportBebanGarduToCSV(id) {
  const gardu = garduList.find((g) => g.id === id);
  if (!gardu) {
    showToast("Data gardu tidak ditemukan.", "error");
    return;
  }

  const beban = ambilDataBeban(gardu);
  if (!beban.siang || !beban.malam) {
    showToast("Data beban belum dimuat.", "error");
    return;
  }

  const totalSiang = hitungTotalBebanJurusan(beban.siang.jurusan);
  const totalMalam = hitungTotalBebanJurusan(beban.malam.jurusan);
  const inominal = Number(gardu.inominalTrfo) || 0;
  const batas = Number(gardu.batasOverload) || 80;
  const kapasitasKva = Number(gardu.kapasitasKva) || 1;
  const kvaFromArus = (arus) => (Math.sqrt(3) * 380 * arus) / 1000;
  const persenFase = (arus) => (inominal ? (arus / inominal) * 100 : 0);

  // Data pendukung buat sheet "Informasi Gardu"
  const tanggalUkurSiang = ambilTanggalUkurTerbaru(
    pengukuranSiangList,
    gardu.id,
  );
  const tanggalUkurMalam = ambilTanggalUkurTerbaru(
    pengukuranMalamList,
    gardu.id,
  );
  const alamatDariMalam = ambilAlamatDariPengukuranMalam(gardu.id);
  const analisaRow =
    getAnalisaTrafoData().find((r) => r.garduId === gardu.id) || null;
  const inomTrafo = hitungINomTrafo(gardu.kapasitasKva);

  // ===== SETUP WORKBOOK =====
  const wb = new ExcelJS.Workbook();

  // Style bantu (biar gak nulis berulang-ulang)
  const judulSectionStyle = {
    font: { bold: true, size: 12, color: { argb: "FFFFFFFF" } },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FF0C4A6E" } }, // biru tua
  };
  const headerKolomStyle = {
    font: { bold: true },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } }, // abu-abu
    border: {
      top: { style: "thin" },
      bottom: { style: "thin" },
      left: { style: "thin" },
      right: { style: "thin" },
    },
  };
  const selBiasaBorder = {
    border: {
      top: { style: "thin" },
      bottom: { style: "thin" },
      left: { style: "thin" },
      right: { style: "thin" },
    },
  };

  function styleRow(row, style) {
    row.eachCell({ includeEmpty: false }, (cell) => {
      Object.assign(cell, style);
    });
  }

  // ===== SHEET 1: INFORMASI GARDU =====
  const sheetInfo = wb.addWorksheet("Informasi Gardu");
  sheetInfo.columns = [{ width: 24 }, { width: 42 }];

  const judulInfo = sheetInfo.addRow(["INFORMASI GARDU"]);
  sheetInfo.mergeCells(`A${judulInfo.number}:B${judulInfo.number}`);
  styleRow(judulInfo, judulSectionStyle);
  judulInfo.height = 20;

  const infoData = [
    ["GARDU", gardu.noGardu],
    ["NAMA GARDU", gardu.namaGardu || "-"],
    ["ULP", gardu.wilayahRayon || "-"],
    ["PENYULANG", gardu.penyulang || "-"],
    ["DAYA (kVA)", gardu.kapasitasKva || 0],
    ["INOM (A)", inomTrafo ? Number(inomTrafo.toFixed(2)) : "-"],
    ["MEREK", gardu.merkTrafo || gardu.merek || "-"],
    ["NO SERI", gardu.noSeriTrafo || gardu.noSeri || "-"],
    ["TYPE", gardu.tipeTrafo || gardu.type || "-"],
    ["TAHUN PEMBUATAN", gardu.tahun || gardu.tahunPembuatan || "-"],
    ["KONSTRUKSI", gardu.konstruksi || "-"],
    ["JUMLAH JURUSAN", analisaRow ? analisaRow.jumlahJurusan || "-" : "-"],
    ["ALAMAT", alamatDariMalam || gardu.lokasi || "-"],
    ["TANGGAL PASANG", formatTanggalIndo(gardu.tanggalPasang)],
    ["TANGGAL UKUR SIANG", formatTanggalIndo(tanggalUkurSiang)],
    ["TANGGAL UKUR MALAM", formatTanggalIndo(tanggalUkurMalam)],
    ["CATATAN", gardu.catatan || "Belum ada catatan"],
  ];
  infoData.forEach(([label, value]) => {
    const row = sheetInfo.addRow([label, value]);
    styleRow(row, selBiasaBorder);
    row.getCell(1).font = { bold: true };
  });

  // ===== SHEET 2: BEBAN GARDU =====
  const sheetBeban = wb.addWorksheet("Beban Gardu");
  sheetBeban.columns = [
    { width: 26 },
    { width: 14 },
    { width: 14 },
    { width: 16 },
    { width: 12 },
  ];

  const judulBeban = sheetBeban.addRow(["LAPORAN BEBAN GARDU"]);
  sheetBeban.mergeCells(`A${judulBeban.number}:E${judulBeban.number}`);
  styleRow(judulBeban, judulSectionStyle);
  judulBeban.height = 20;

  [
    ["Gardu", `${gardu.noGardu} - ${gardu.namaGardu}`],
    ["Penyulang", gardu.penyulang],
    ["Tanggal Ekspor", new Date().toISOString().slice(0, 10)],
    ["Inominal Trafo (A)", inominal],
    ["Batas Overload (%)", batas],
  ].forEach(([label, value]) => {
    const row = sheetBeban.addRow([label, value]);
    row.getCell(1).font = { bold: true };
  });
  sheetBeban.addRow([]);

  ["siang", "malam"].forEach((periode) => {
    const data = periode === "siang" ? beban.siang : beban.malam;
    const total = periode === "siang" ? totalSiang : totalMalam;

    const judulSub = sheetBeban.addRow([
      periode === "siang" ? "1. BEBAN SIANG" : "2. BEBAN MALAM",
    ]);
    sheetBeban.mergeCells(`A${judulSub.number}:E${judulSub.number}`);
    styleRow(judulSub, {
      font: { bold: true, size: 11 },
      fill: {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: periode === "siang" ? "FFFDE68A" : "FFBAE6FD" },
      },
    });

    const headerJurusan = sheetBeban.addRow([
      "Jurusan",
      "R (A)",
      "S (A)",
      "T (A)",
      "N (A)",
    ]);
    styleRow(headerJurusan, headerKolomStyle);
    data.jurusan.forEach((j, i) => {
      const row = sheetBeban.addRow([
        `Jurusan ${i + 1}`,
        j.r || 0,
        j.s || 0,
        j.t || 0,
        j.n || 0,
      ]);
      styleRow(row, selBiasaBorder);
    });
    sheetBeban.addRow([]);

    const headerTeg = sheetBeban.addRow(["Tegangan di Gardu", "Nilai (V)"]);
    styleRow(headerTeg, headerKolomStyle);
    [
      ["R-N", data.tegangan.rn || 0],
      ["R-S", data.tegangan.rs || 0],
      ["S-N", data.tegangan.sn || 0],
      ["S-T", data.tegangan.st || 0],
      ["T-N", data.tegangan.tn || 0],
      ["T-R", data.tegangan.tr || 0],
    ].forEach(([label, value]) => {
      const row = sheetBeban.addRow([label, value]);
      styleRow(row, selBiasaBorder);
    });
    sheetBeban.addRow([]);

    const headerTotal = sheetBeban.addRow([
      `Beban Total ${periode === "siang" ? "Beban Siang" : "Beban Malam"}`,
      "Arus (A)",
      "Persen (%)",
      "Status",
    ]);
    styleRow(headerTotal, headerKolomStyle);
    ["r", "s", "t", "n"].forEach((k) => {
      const arus = total[k];
      const persen = persenFase(arus);
      const status = statusBebanFase(persen, batas).label;
      const row = sheetBeban.addRow([
        k.toUpperCase(),
        arus,
        Number(persen.toFixed(2)),
        status,
      ]);
      styleRow(row, selBiasaBorder);
    });
    sheetBeban.addRow([]);
  });

  const rataSiang = (totalSiang.r + totalSiang.s + totalSiang.t) / 3;
  const rataMalam = (totalMalam.r + totalMalam.s + totalMalam.t) / 3;
  const maksSiang = Math.max(totalSiang.r, totalSiang.s, totalSiang.t);
  const maksMalam = Math.max(totalMalam.r, totalMalam.s, totalMalam.t);

  const judulKapasitas = sheetBeban.addRow(["3. KAPASITAS TERPAKAI"]);
  sheetBeban.mergeCells(`A${judulKapasitas.number}:E${judulKapasitas.number}`);
  styleRow(judulKapasitas, {
    font: { bold: true, size: 11 },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFA7F3D0" } }, // hijau muda
  });

  const headerKapasitas = sheetBeban.addRow([
    "Keterangan",
    "Arus (A)",
    "Estimasi (kVA)",
    "Persen (%)",
    "Status",
  ]);
  styleRow(headerKapasitas, headerKolomStyle);
  [
    ["Rata-rata Siang", rataSiang],
    ["Rata-rata Malam", rataMalam],
    ["Maks Siang", maksSiang],
    ["Maks Malam", maksMalam],
  ].forEach(([label, arus]) => {
    const kva = kvaFromArus(arus);
    const persen = (kva / kapasitasKva) * 100;
    const status = statusBebanFase(persen, batas).label;
    const row = sheetBeban.addRow([
      label,
      Number(arus.toFixed(2)),
      Number(kva.toFixed(2)),
      Number(persen.toFixed(2)),
      status,
    ]);
    styleRow(row, selBiasaBorder);
  });
  sheetBeban.addRow([]);

  const ksSiang = hitungKeseimbangan(totalSiang.r, totalSiang.s, totalSiang.t);
  const ksMalam = hitungKeseimbangan(totalMalam.r, totalMalam.s, totalMalam.t);

  const judulKeseimbangan = sheetBeban.addRow(["4. KESEIMBANGAN BEBAN"]);
  sheetBeban.mergeCells(
    `A${judulKeseimbangan.number}:E${judulKeseimbangan.number}`,
  );
  styleRow(judulKeseimbangan, {
    font: { bold: true, size: 11 },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } },
  });

  const headerKeseimbangan = sheetBeban.addRow([
    "Periode",
    "Deviasi Maksimum (%)",
    "Status",
  ]);
  styleRow(headerKeseimbangan, headerKolomStyle);
  [
    ["Siang", ksSiang.persen, ksSiang.label],
    ["Malam", ksMalam.persen, ksMalam.label],
  ].forEach((rowData) => {
    const row = sheetBeban.addRow(rowData);
    styleRow(row, selBiasaBorder);
  });

  // ===== DOWNLOAD FILE =====
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.setAttribute("href", url);
  a.setAttribute(
    "download",
    `Data_Gardu_${gardu.noGardu}_${new Date().toISOString().slice(0, 10)}.xlsx`,
  );
  a.click();
  window.URL.revokeObjectURL(url);
  showToast(
    "File Excel (Informasi Gardu + Beban Gardu) berhasil diunduh!",
    "success",
  );
}
// ============================================================
// RESET DATA BEBAN GARDU (tombol "Reset Data")
// ============================================================
// Ngosongin semua angka arus (6 jurusan) & tegangan untuk gardu terpilih, baik siang maupun malam.
// Sekarang disimpan ke backend (2x PUT: siang lalu malam), lalu data di-load ulang.
// EDIT DI SINI kalau jumlah jurusan default (saat ini 6) perlu diubah -> lihat "Array.from({ length: 6 }...)"
export async function resetBebanGardu(id) {
  const gardu = garduList.find((g) => g.id === id);
  if (!gardu) return;
  const jurusanKosong = () =>
    Array.from({ length: 6 }, () => ({ r: 0, s: 0, t: 0, n: 0 }));
  const teganganKosong = () => ({ rn: 0, sn: 0, tn: 0, rs: 0, st: 0, tr: 0 });

  try {
    await saveBebanGardu(gardu.id, "siang", {
      jurusan: jurusanKosong(),
      tegangan: teganganKosong(),
    });
    await saveBebanGardu(gardu.id, "malam", {
      jurusan: jurusanKosong(),
      tegangan: teganganKosong(),
    });
    await loadBebanGarduData(gardu.id);
    showToast(`Data beban gardu ${gardu.noGardu} berhasil direset.`, "info");
  } catch (err) {
    showToast("Gagal mereset data: " + err.message, "error");
  }
}

// ============================================================
// MODAL "EDIT BEBAN SIANG / MALAM"
// ============================================================
// Ini popup form yang muncul saat klik tombol "Edit Beban Siang" atau "Edit Beban Malam".
// Berisi: input Inominal Trafo, Batas Overload, input arus per jurusan (R/S/T/N), input tegangan.
//
// EDIT DI SINI kalau mau:
// - Ganti label/placeholder input
// - Ganti jumlah kolom input per baris jurusan -> lihat function "inputJurusan"
// - Ganti pesan notifikasi setelah simpan -> lihat showToast(...) di bagian submit handler paling bawah
export function openEditBebanGarduModal(id, periode) {
  const gardu = garduList.find((g) => g.id === id);
  if (!gardu) {
    showToast("Data gardu tidak ditemukan.", "error");
    return;
  }
  const beban = ambilDataBeban(gardu);
  const data = periode === "siang" ? beban.siang : beban.malam;
  if (!data) {
    showToast("Data beban belum dimuat.", "error");
    return;
  }
  const judul = periode === "siang" ? "Beban Siang" : "Beban Malam";

  const container = document.getElementById("modal-container");
  if (!container) return;

  // Template satu baris input jurusan (4 kolom: R, S, T, N)
  const inputJurusan = (i) => `
    <div class="grid grid-cols-5 gap-2 items-center">
      <span class="text-xs font-bold text-slate-500 dark:text-slate-400">J${i + 1}</span>
      <input type="number" id="bg-${periode}-j${i}-r" value="${data.jurusan[i].r}" class="px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" placeholder="R" />
      <input type="number" id="bg-${periode}-j${i}-s" value="${data.jurusan[i].s}" class="px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" placeholder="S" />
      <input type="number" id="bg-${periode}-j${i}-t" value="${data.jurusan[i].t}" class="px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" placeholder="T" />
      <input type="number" id="bg-${periode}-j${i}-n" value="${data.jurusan[i].n}" class="px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" placeholder="N" />
    </div>
  `;

  container.innerHTML = `
    <div class="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4" onclick="if(event.target===this) closeModal()">
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
          <h3 class="font-bold text-slate-800 dark:text-white">Edit ${judul} — ${gardu.noGardu}</h3>
          <button onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>
        <form id="form-beban-gardu" class="p-5 space-y-4">
          <!-- Input Inominal Trafo & Batas Overload -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Inominal Trafo (A)</label>
              <input id="bg-inominal" type="number" value="${gardu.inominalTrfo || 0}" class="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Batas Overload (%)</label>
              <input id="bg-batas" type="number" value="${gardu.batasOverload || 80}" class="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <!-- Input arus per jurusan (looping sebanyak data.jurusan) -->
          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Arus per Jurusan (A) — R / S / T / N</p>
            <div class="space-y-2">
              ${data.jurusan.map((_, i) => inputJurusan(i)).join("")}
            </div>
          </div>

          <!-- Input tegangan (R-N, S-N, T-N, R-S, S-T, T-R) -->
          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Tegangan (V)</p>
            <div class="grid grid-cols-3 gap-2">
              <input id="bg-${periode}-rn" type="number" value="${data.tegangan.rn}" placeholder="R-N" class="px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="bg-${periode}-sn" type="number" value="${data.tegangan.sn}" placeholder="S-N" class="px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="bg-${periode}-tn" type="number" value="${data.tegangan.tn}" placeholder="T-N" class="px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="bg-${periode}-rs" type="number" value="${data.tegangan.rs}" placeholder="R-S" class="px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="bg-${periode}-st" type="number" value="${data.tegangan.st}" placeholder="S-T" class="px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="bg-${periode}-tr" type="number" value="${data.tegangan.tr}" placeholder="T-R" class="px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div class="flex items-center justify-end gap-3 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">Batal</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-sky-700 hover:bg-sky-800 text-white shadow-sm transition-colors">Simpan</button>
          </div>
        </form>
      </div>
    </div>
  `;

  if (window.lucide) window.lucide.createIcons();

  // Proses simpan data saat form di-submit -> ambil semua nilai input, kirim ke backend (PUT),
  // lalu load ulang data dari backend supaya tampilan selalu sinkron dengan database.
  document
    .getElementById("form-beban-gardu")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      // CATATAN: dua nilai ini masih disimpan di memori browser saja (belum ke backend)
      gardu.inominalTrfo =
        Number(document.getElementById("bg-inominal").value) || 0;
      gardu.batasOverload =
        Number(document.getElementById("bg-batas").value) || 80;

      const jurusanBaru = data.jurusan.map((_, i) => ({
        r: Number(document.getElementById(`bg-${periode}-j${i}-r`).value) || 0,
        s: Number(document.getElementById(`bg-${periode}-j${i}-s`).value) || 0,
        t: Number(document.getElementById(`bg-${periode}-j${i}-t`).value) || 0,
        n: Number(document.getElementById(`bg-${periode}-j${i}-n`).value) || 0,
      }));
      const teganganBaru = {
        rn: Number(document.getElementById(`bg-${periode}-rn`).value) || 0,
        sn: Number(document.getElementById(`bg-${periode}-sn`).value) || 0,
        tn: Number(document.getElementById(`bg-${periode}-tn`).value) || 0,
        rs: Number(document.getElementById(`bg-${periode}-rs`).value) || 0,
        st: Number(document.getElementById(`bg-${periode}-st`).value) || 0,
        tr: Number(document.getElementById(`bg-${periode}-tr`).value) || 0,
      };

      closeModal();
      try {
        await saveBebanGardu(gardu.id, periode, {
          jurusan: jurusanBaru,
          tegangan: teganganBaru,
        });
        await loadBebanGarduData(gardu.id);
        showToast(
          `Data ${judul} untuk ${gardu.noGardu} berhasil disimpan!`,
          "success",
        );
      } catch (err) {
        showToast("Gagal menyimpan: " + err.message, "error");
      }
    });
}

// ============================================================
// TAB "DATA TRAFO" -> HALAMAN UTAMA (2 kolom: Informasi Gardu | Informasi Pengukuran)
// ============================================================
// Ini yang tampil pertama kali dibuka (default tab). Kolom kiri = data teknis gardu/trafo
// (nomor gardu, daya, merek, dst). Kolom kanan = tanggal-tanggal pengukuran + catatan inspeksi.
//
// SUMBER DATA per baris (PENTING, biar gampang di-maintain):
// - GARDU, PENYULANG, DAYA, MEREK, NO SERI, TYPE, TAHUN PEMBUATAN, KONSTRUKSI,
//   ALAMAT, TANGGAL PASANG -> dari tab "Data Gardu" (garduList / master-gardu.js)
// - ULP -> dari field "Wilayah Rayon" di tab Data Gardu (gardu.wilayahRayon)
// - INOM -> dihitung otomatis dari kapasitas trafo (lihat hitungINomTrafo di master-gardu.js),
//   sama seperti kolom "I Nom Trafo" di tab Analisa Perhitungan Trafo
// - JUMLAH JURUSAN -> dari tab "Analisa Perhitungan Trafo" (getAnalisaTrafoData())
// - TANGGAL UKUR SIANG -> tanggal pengukuran TERBARU di tab "Pengkuran Beban Siang"
// - TANGGAL UKUR MALAM -> tanggal pengukuran TERBARU di tab "Pengkuran Beban Malam"
//
// EDIT DI SINI kalau mau:
// - Nambah/hapus baris data yang ditampilkan di kolom kiri -> lihat array "dataGarduRows"
//   Setiap baris = { label: "...", value: ..., highlight: "blue"/"yellow" (opsional, buat warna latar) }
// - Ganti warna background kolom kiri (biru untuk DAYA, kuning untuk INOM) -> lihat "highlight"
// - Ganti isi kartu tanggal di kolom kanan (Tanggal Pasang, Ukur Siang, Ukur Malam, Catatan)
// Ubah tanggal "2026-04-01" jadi "01 April 2026" (sama seperti format di Excel)
function formatTanggalLengkap(tgl) {
  if (!tgl) return "-";
  const m = String(tgl).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(tgl); // kalau formatnya beda, tampilkan apa adanya
  const bulan = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  return `${m[3]} ${bulan[Number(m[2]) - 1]} ${m[1]}`;
}

// Cari tanggal pengukuran TERBARU untuk gardu tertentu dari sebuah list pengukuran
// (dipakai untuk "Tanggal Ukur Siang" dan "Tanggal Ukur Malam").
function ambilTanggalUkurTerbaru(list, garduId) {
  if (!garduId) return null;
  const records = list.filter((item) => {
    const induk = cariGarduInduk(item.noGardu);
    return induk && induk.id === garduId;
  });
  if (!records.length) return null;
  return records
    .slice()
    .sort((a, b) => (b.tanggal || "").localeCompare(a.tanggal || ""))[0]
    .tanggal;
}
// Cari ALAMAT dari record pengukuran malam TERBARU untuk gardu tertentu
function ambilAlamatDariPengukuranMalam(garduId) {
  if (!garduId) return null;
  const records = pengukuranMalamList.filter((item) => {
    const induk = cariGarduInduk(item.noGardu);
    return induk && induk.id === garduId;
  });
  if (!records.length) return null;
  const terbaru = records
    .slice()
    .sort((a, b) => (b.tanggal || "").localeCompare(a.tanggal || ""))[0];
  return terbaru.alamatGardu || null;
}
export function renderInfoDataGardu() {
  // Belum pernah load dari backend -> mulai fetch, tampilkan loading dulu
  if (!garduListLoaded && !garduListLoading) {
    loadGarduListFromBackend();
  }
  if (garduListLoading) {
    return `<div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-10 text-center text-slate-400 italic">Memuat data gardu...</div>`;
  }

  if (!selectedInfoGarduId && garduList.length) {
    selectedInfoGarduId = garduList[0].id;
  }
  const gardu = garduList.find((g) => g.id === selectedInfoGarduId);

  // PENTING: cek null DULU sebelum "gardu.id" dipakai di bawah, biar nggak error
  // "Cannot read properties of undefined" saat garduList masih kosong / id tidak ketemu.
  if (!gardu) {
    return `<div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-10 text-center text-slate-400 italic">Belum ada data gardu.</div>`;
  }

  // Ambil data pendukung dari sumber lain (Pengukuran Siang/Malam & Analisa Trafo)
  const tanggalUkurSiang = ambilTanggalUkurTerbaru(
    pengukuranSiangList,
    gardu.id,
  );
  const tanggalUkurMalam = ambilTanggalUkurTerbaru(
    pengukuranMalamList,
    gardu.id,
  );
  const alamatDariMalam = ambilAlamatDariPengukuranMalam(gardu.id);
  const analisaRow =
    getAnalisaTrafoData().find((r) => r.garduId === gardu.id) || null;
  const inomTrafo = hitungINomTrafo(gardu.kapasitasKva);

  // Daftar baris yang tampil di kolom kiri "Informasi Gardu".
  // TAMBAH/HAPUS/GANTI URUTAN baris data di sini kalau mau ubah field yang ditampilkan.
  const dataGarduRows = [
    { label: "GARDU", value: gardu.noGardu },
    { label: "ULP", value: gardu.wilayahRayon || "-" }, // ULP = Wilayah Rayon (tab Data Gardu)
    { label: "PENYULANG", value: gardu.penyulang },
    { label: "DAYA", value: `${gardu.kapasitasKva} kVA`, highlight: "blue" },
    {
      label: "INOM",
      value: inomTrafo ? `${inomTrafo.toFixed(2)} A` : "-",
      highlight: "yellow",
    }, // INOM = I Nom Trafo, dihitung otomatis (sama seperti Analisa Perhitungan Trafo)
    // Field trafo pakai nama kolom Data Gardu (merkTrafo/noSeriTrafo/tipeTrafo/tahun) dulu,
    // fallback ke nama lama (merek/noSeri/type/tahunPembuatan) kalau masih ada data lama.
    { label: "MEREK", value: gardu.merkTrafo || gardu.merek || "-" },
    { label: "NO SERI", value: gardu.noSeriTrafo || gardu.noSeri || "-" },
    { label: "TYPE", value: gardu.tipeTrafo || gardu.type || "-" },
    {
      label: "TAHUN PEMBUATAN",
      value: gardu.tahun || gardu.tahunPembuatan || "-",
    },
    { label: "KONSTRUKSI", value: gardu.konstruksi || "-" },
    {
      label: "JUMLAH JURUSAN",
      value: analisaRow ? analisaRow.jumlahJurusan || "-" : "-",
    }, // dari tab Analisa Perhitungan Trafo
    { label: "ALAMAT", value: alamatDariMalam || gardu.lokasi || "-" },
    {
      label: "TANGGAL PASANG",
      value: formatTanggalLengkap(gardu.tanggalPasang),
    },
    {
      label: "TANGGAL UKUR SIANG",
      value: formatTanggalLengkap(tanggalUkurSiang),
    }, // dari tab Pengkuran Beban Siang
    {
      label: "TANGGAL UKUR MALAM",
      value: formatTanggalLengkap(tanggalUkurMalam),
    }, // dari tab Pengkuran Beban Malam
  ];

  // Render baris-baris di atas jadi HTML, dengan warna belang (zebra-stripe) + highlight khusus
  const dataGarduRowsHtml = dataGarduRows
    .map((r, i) => {
      let bg =
        i % 2 === 0
          ? "bg-white dark:bg-slate-800"
          : "bg-slate-50 dark:bg-slate-700/30";
      if (r.highlight === "blue") bg = "bg-sky-50 dark:bg-sky-950/40";
      if (r.highlight === "yellow") bg = "bg-amber-50 dark:bg-amber-950/30";

      const valueColor =
        r.label === "GARDU"
          ? "text-red-600 dark:text-red-400"
          : "text-slate-800 dark:text-white";

      // Baris GARDU = dropdown pemilih gardu (mengganti toolbar "Pilih Gardu" yang lama)
      const valueHtml =
        r.label === "GARDU"
          ? `<div>
              <input
                type="text"
                list="daftar-gardu"
                value="${gardu.noGardu}"
                placeholder="Ketik nomor / nama gardu"
                onfocus="this.select()"
                onchange="handleSelectInfoGardu(this.value)"
                class="w-full max-w-[220px] px-2 py-1 -ml-2 rounded-lg text-sm font-bold ${valueColor} bg-transparent border border-dashed border-slate-300 dark:border-slate-600 hover:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <datalist id="daftar-gardu">
                ${garduList
                  .map(
                    (g) =>
                      `<option value="${g.noGardu}">${g.namaGardu}</option>`,
                  )
                  .join("")}
              </datalist>
            </div>`
          : `<span class="text-sm font-bold ${valueColor}">${r.value}</span>`;

      return `
        <div class="grid grid-cols-2 items-center px-5 py-3 ${bg} border-b border-slate-100 dark:border-slate-700 last:border-b-0">
          <span class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">${r.label}</span>
          ${valueHtml}
        </div>
      `;
    })
    .join("");

  return `
    <div class="space-y-4">
      <!-- 2 Kolom Sejajar: Informasi Gardu | Informasi Pengukuran -->
      <div id="info-gardu-print-area" class="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">

        <!-- Kolom Kiri: Informasi Gardu -->
        <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
          <div class="flex items-center gap-2 px-5 py-3.5 min-h-[56px] bg-sky-950 dark:bg-slate-900">
            <span class="w-2.5 h-2.5 rounded-full bg-yellow-400"></span>
            <h3 class="text-sm font-bold text-white tracking-wide uppercase">Informasi Gardu</h3>
          </div>
          <div class="flex-1">
            ${dataGarduRowsHtml}
          </div>
        </div>

        <!-- Kolom Kanan: Informasi Pengukuran + tombol aksi -->
        <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col">
          <div class="flex items-center justify-between gap-2 px-5 py-3.5 min-h-[56px] bg-sky-700 dark:bg-slate-900">
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full bg-sky-300"></span>
              <h3 class="text-sm font-bold text-white tracking-wide uppercase">Informasi Pengukuran</h3>
            </div>
            <div class="flex items-center gap-2 print:hidden">
              <button onclick="printInfoGardu()" class="flex items-center gap-1.5 px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-semibold transition-all">
                <i data-lucide="printer" class="w-3.5 h-3.5"></i>
                Cetak PDF
              </button>
              <button onclick="openEditInfoGarduModal('${gardu.id}')" class="flex items-center gap-1.5 px-3 py-1.5 bg-white text-sky-800 hover:bg-sky-50 rounded-lg text-xs font-semibold transition-all">
                <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                Edit Data
              </button>
            </div>
          </div>
          <div class="p-3 space-y-3 flex-1">
            <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/30 border border-slate-100 dark:border-slate-700">
              <p class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Tanggal Pasang</p>
              <p class="text-sm font-bold text-slate-800 dark:text-white">${formatTanggalLengkap(gardu.tanggalPasang)}</p>
            </div>
            <div class="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900">
              <p class="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wide mb-1">Tanggal Ukur Siang</p>
              <p class="text-sm font-bold text-slate-800 dark:text-white">${formatTanggalLengkap(tanggalUkurSiang)}</p>
            </div>
            <div class="p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-100 dark:border-sky-900">
              <p class="text-[11px] font-semibold text-sky-600 dark:text-sky-400 uppercase tracking-wide mb-1">Tanggal Ukur Malam</p>
              <p class="text-sm font-bold text-slate-800 dark:text-white">${formatTanggalLengkap(tanggalUkurMalam)}</p>
            </div>
            <div class="pt-2">
              <p class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Catatan Hasil Inspeksi</p>
              <p class="text-sm italic text-slate-600 dark:text-slate-300">"${gardu.catatan || "Belum ada catatan"}"</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// Dipanggil saat user ganti pilihan gardu di dropdown tab "Data Trafo"
export function handleSelectInfoGardu(teks) {
  const q = String(teks).trim().toLowerCase();

  // 1. Cocok persis dengan nomor gardu atau nama gardu
  let found = garduList.find(
    (g) =>
      String(g.noGardu).toLowerCase() === q ||
      String(g.namaGardu).toLowerCase() === q,
  );

  // 2. Kalau tidak persis, cari yang mengandung teks (contoh: "aura")
  //    dan hanya dipakai kalau hasilnya tepat satu gardu
  if (!found && q) {
    const hasil = garduList.filter(
      (g) =>
        String(g.noGardu).toLowerCase().includes(q) ||
        String(g.namaGardu).toLowerCase().includes(q),
    );
    if (hasil.length === 1) found = hasil[0];
  }

  if (found) {
    selectedInfoGarduId = found.id;
    // Gardu ketemu -> langsung pindah ke tab "Beban Gardu" (id: "kubikel")
    // biar user gak perlu pilih gardu lagi di tab itu
    setInfoSubTab("kubikel");
    return;
  }

  showToast(`Gardu "${teks}" tidak ditemukan.`, "error");
  refreshInfoOrLaporanContent();
}
// Tombol "Cetak PDF" di tab Data Trafo -> langsung manggil print browser bawaan
export function printInfoGardu() {
  window.print();
}

// ============================================================
// MODAL "EDIT INFORMASI GARDU"
// ============================================================
// Popup form buat edit data teknis gardu (No Gardu, Penyulang, Daya, Merek, dst)
// yang muncul saat klik tombol "Edit Data" di tab Data Trafo.
//
// CATATAN: field ULP (=Wilayah Rayon), INOM (dihitung otomatis dari kapasitas),
// JUMLAH JURUSAN (dari Analisa Perhitungan Trafo), dan TANGGAL UKUR SIANG/MALAM
// (dari Pengukuran Beban Siang/Malam) SENGAJA TIDAK ada di form ini lagi, karena
// nilainya sekarang dihitung/diambil otomatis dari tab lain, bukan diisi manual
// di sini. Kalau mau ubah Wilayah Rayon, edit lewat tab "Data Gardu".
//
// EDIT DI SINI kalau mau:
// - Nambah/hapus field yang bisa diedit -> tambahin blok <div><label>...<input id="ig-..."></div>
//   lalu jangan lupa tambahin juga di bagian submit handler paling bawah biar kesimpen
// - Ganti label/placeholder tiap field
// - Ganti pesan notifikasi setelah simpan
export function openEditInfoGarduModal(id) {
  const gardu = garduList.find((g) => g.id === id);
  if (!gardu) {
    showToast("Data gardu tidak ditemukan.", "error");
    return;
  }

  const container = document.getElementById("modal-container");
  if (!container) return;

  container.innerHTML = `
    <div class="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4" onclick="if(event.target===this) closeModal()">
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
          <h3 class="font-bold text-slate-800 dark:text-white">Edit Informasi Gardu</h3>
          <button onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>
        <!-- Form 2 kolom (grid-cols-2) berisi field yang bisa diedit -->
        <form id="form-info-gardu" class="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Gardu (No Gardu)</label>
            <input required id="ig-noGardu" type="text" value="${gardu.noGardu}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Penyulang</label>
            <input id="ig-penyulang" type="text" value="${gardu.penyulang}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Daya (kVA)</label>
            <input id="ig-daya" type="number" min="0" value="${gardu.kapasitasKva}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Merek</label>
            <input id="ig-merek" type="text" value="${gardu.merkTrafo || gardu.merek || ""}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">No Seri</label>
            <input id="ig-noSeri" type="text" value="${gardu.noSeriTrafo || gardu.noSeri || ""}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Type</label>
            <input id="ig-type" type="text" value="${gardu.tipeTrafo || gardu.type || ""}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Tahun Pembuatan</label>
            <input id="ig-tahunPembuatan" type="text" value="${gardu.tahun || gardu.tahunPembuatan || ""}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Konstruksi</label>
            <input id="ig-konstruksi" type="text" value="${gardu.konstruksi || ""}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Alamat</label>
            <input id="ig-alamat" type="text" value="${gardu.lokasi || ""}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Tanggal Pasang</label>
            <input id="ig-tanggalPasang" type="date" value="${gardu.tanggalPasang || ""}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Catatan</label>
            <textarea id="ig-catatan" rows="3" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100">${gardu.catatan || ""}</textarea>
          </div>

          <div class="sm:col-span-2 flex items-center justify-end gap-3 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">Batal</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-sky-700 hover:bg-sky-800 text-white shadow-sm transition-colors">Simpan Perubahan</button>
          </div>
        </form>
      </div>
    </div>
  `;

  if (window.lucide) window.lucide.createIcons();

  // Proses simpan data saat form di-submit -> ambil semua nilai input, simpan ke object gardu, lalu refresh tampilan.
  // PENTING: kalau tadi nambah field baru di form atas, tambahin juga baris "gardu.xxx = ..." yang sesuai di sini,
  // kalau nggak, field barunya nggak akan tersimpan meskipun sudah diisi di form.
  document
    .getElementById("form-info-gardu")
    .addEventListener("submit", async (e) => {
      e.preventDefault();

      // Payload pakai nama kolom database (snake_case), sesuai mapDbToFrontend() di api.js.
      // Field yang TIDAK ada di form ini (wilayah_rayon, latitude, dll) ikut dikirim
      // memakai nilai lama supaya tidak ketimpa kosong oleh backend.
      const payload = {
        noGardu: document.getElementById("ig-noGardu").value.trim(),
        namaGardu: gardu.namaGardu,
        penyulang: document.getElementById("ig-penyulang").value.trim(),
        wilayahRayon: gardu.wilayahRayon, // ULP: diedit lewat tab Data Gardu, bukan di sini
        konstruksi: document.getElementById("ig-konstruksi").value.trim(),
        garduIndukTrafo: gardu.garduIndukTrafo,
        latitude: gardu.latitude,
        longitude: gardu.longitude,
        googleMapsLink: gardu.googleMapsLink,
        merkTrafo: document.getElementById("ig-merek").value.trim(),
        noSeriTrafo: document.getElementById("ig-noSeri").value.trim(),
        tipeTrafo: document.getElementById("ig-type").value.trim(),
        tahun: document.getElementById("ig-tahunPembuatan").value.trim(),
        kapasitasKva: Number(document.getElementById("ig-daya").value) || 0,
        statusTrafo: gardu.statusTrafo,
        lokasi: document.getElementById("ig-alamat").value.trim(),
        tanggalPasang: document.getElementById("ig-tanggalPasang").value,
        catatan: document.getElementById("ig-catatan").value.trim(),
        status: gardu.status,
        sumber: gardu.sumber,
      };

      closeModal();

      try {
        // 1. Kirim perubahan ke backend/database
        await updateGardu(gardu.id, payload);

        // 2. Ambil ulang data terbaru dari database, supaya garduList di memori
        //    selalu sinkron dengan yang tersimpan (bukan cuma di-refresh dari cache lokal)
        const freshList = await getGardu();
        garduList.length = 0;
        garduList.push(...freshList);

        selectedInfoGarduId = gardu.id;
        showToast(
          `Informasi gardu ${payload.noGardu} berhasil diperbarui!`,
          "success",
        );
      } catch (err) {
        showToast("Gagal menyimpan perubahan: " + err.message, "error");
      }

      refreshInfoOrLaporanContent();
    });
}
