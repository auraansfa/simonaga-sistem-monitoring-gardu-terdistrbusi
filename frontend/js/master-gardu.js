import {
  garduList,
  pengukuranList,
  pengukuranSiangList,
  pengukuranMalamList,
  getSumber,
  getGarduMaster,
} from "./data.js";
import { showToast, closeModal } from "./helpers.js";
import {
  createGardu,
  updateGardu,
  deleteGarduApi,
  getGardu,
  getPengukuranSiang,
  createPengukuranSiang,
  updatePengukuranSiang,
  deletePengukuranSiangApi,
  getPengukuranMalam,
  createPengukuranMalam,
  updatePengukuranMalam,
  deletePengukuranMalamApi,
} from "./api.js";

export let masterSubTab = "gardu"; // 'gardu' | 'bebanSiang' | 'bebanMalam' | 'analisaTrafo'
export let garduSearch = "";
export let garduPage = 1;
export const GARDU_PAGE_SIZE = 5;

// Filter dropdown "Semua Penyulang" di tab Data Gardu (lihat gambar 2)
export let garduPenyulangFilter = "Semua";

// State pencarian & pagination khusus tab "Pengukuran Beban Siang"
// (dibuat baru di sini, bukan pakai siangSearch/siangPage dari data.js,
// karena binding import tidak bisa di-assign ulang dari modul lain)
export let siangSearchQuery = "";
export let siangPageNum = 1;
export const SIANG_PAGE_SIZE = 10;

// State pencarian & pagination khusus tab "Pengukuran Beban Malam"
// (sama alasannya dengan siang di atas: butuh binding lokal sendiri)
export let malamSearchQuery = "";
export let malamPageNum = 1;
export const MALAM_PAGE_SIZE = 10;

export function renderInputForm() {
  return `
    <div class="space-y-4">
      ${renderMasterSubMenu()}
      <div id="master-content">
        ${renderMasterContent()}
      </div>
    </div>
  `;
}

export function setMasterSubTab(tab) {
  masterSubTab = tab;
  if (window.render) window.render();
}

export function renderMasterSubMenu() {
  // Value tab (id) sudah diganti jadi nama yang jelas & konsisten.
  // Kalau mau ubah URUTAN atau LABEL tab, cukup edit array ini.
  // Halaman master HANYA sampai "Analisa Perhitungan Trafo" (tidak ada
  // tab "Lembar Kerja Monitoring" lagi).
  const tabs = [
    { id: "gardu", label: "Data Gardu", icon: "zap" },
    { id: "bebanSiang", label: "Pengkuran Beban Siang", icon: "layers" },
    { id: "bebanMalam", label: "Pengkuran Beban Malam", icon: "sliders" },
    { id: "analisaTrafo", label: "ANALISA PERHITUNGAN TRAFO", icon: "users" },
  ];

  return `
    <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 overflow-x-auto pb-1">
      ${tabs
        .map(
          (tab) => `
        <button
          onclick="setMasterSubTab('${tab.id}')"
          class="flex items-center gap-2 px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            masterSubTab === tab.id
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

export function renderMasterContent() {
  switch (masterSubTab) {
    case "gardu":
      return renderGarduTable();
    case "bebanSiang":
      return renderPengukuranSiang();
    case "bebanMalam":
      return renderPengukuranMalam();
    case "analisaTrafo":
      return renderAnalisaTrafo();
    default:
      // Fallback: kalau ada state lama yang tersimpan (mis. "lembarKerja")
      // ke tab yang sudah dihapus, jangan render "undefined" — balik ke
      // tab pertama saja.
      masterSubTab = "gardu";
      return renderGarduTable();
  }
}

// ================================================================
// 🟢 TEMPAT KODE 1: PENGUKURAN BEBAN SIANG
// ================================================================

export function handleSiangSearch(val) {
  siangSearchQuery = val;
  siangPageNum = 1;
  const masterContent = document.getElementById("master-content");
  if (masterContent) {
    masterContent.innerHTML = renderMasterContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

export function changeSiangPage(page) {
  siangPageNum = page;
  const masterContent = document.getElementById("master-content");
  if (masterContent) {
    masterContent.innerHTML = renderMasterContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

export function getFilteredSiangList() {
  let list = [...pengukuranSiangList];
  if (siangSearchQuery) {
    const q = siangSearchQuery.toLowerCase();
    list = list.filter(
      (item) =>
        item.noGardu.toLowerCase().includes(q) ||
        item.namaGardu.toLowerCase().includes(q) ||
        item.namaPetugas.toLowerCase().includes(q),
    );
  }
  return list;
}

export function renderPengukuranSiang() {
  const filtered = getFilteredSiangList();
  const totalPages = Math.max(1, Math.ceil(filtered.length / SIANG_PAGE_SIZE));
  if (siangPageNum > totalPages) siangPageNum = totalPages;
  const start = (siangPageNum - 1) * SIANG_PAGE_SIZE;
  const pageItems = filtered.slice(start, start + SIANG_PAGE_SIZE);

  const rows = pageItems.length
    ? pageItems
        .map(
          (item) => `
    <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
      <td class="p-3 border border-slate-200 dark:border-slate-700 font-bold text-sky-700 dark:text-sky-400 whitespace-nowrap">${item.noGardu}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 whitespace-nowrap">${item.tanggal}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">${item.jam}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">${item.namaPetugas}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.teganganFasaFasa.rs}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.teganganFasaFasa.rt}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.teganganFasaFasa.st}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.teganganFasaTanah.rn}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.teganganFasaTanah.sn}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.teganganFasaTanah.tn}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.tap}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.tahananN}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.arusGround}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-sky-50/60 dark:bg-sky-950/20 font-bold text-sky-700 dark:text-sky-400">${item.bebanJurusan.r}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-sky-50/60 dark:bg-sky-950/20 font-bold text-sky-700 dark:text-sky-400">${item.bebanJurusan.s}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-sky-50/60 dark:bg-sky-950/20 font-bold text-sky-700 dark:text-sky-400">${item.bebanJurusan.t}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-sky-50/60 dark:bg-sky-950/20 text-slate-700 dark:text-slate-300">${item.bebanJurusan.n}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-emerald-50/60 dark:bg-emerald-950/20 font-bold text-emerald-700 dark:text-emerald-400">${item.nhFuse.r}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-emerald-50/60 dark:bg-emerald-950/20 font-bold text-emerald-700 dark:text-emerald-400">${item.nhFuse.s}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-emerald-50/60 dark:bg-emerald-950/20 font-bold text-emerald-700 dark:text-emerald-400">${item.nhFuse.t}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">
        <div class="flex items-center justify-center gap-2">
          <button onclick="openEditPengukuranSiangModal('${item.id}')" class="p-1.5 rounded-lg bg-amber-50 dark:bg-slate-700 text-amber-600 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-slate-600 transition-colors" title="Edit">
            <i data-lucide="pencil" class="w-4 h-4"></i>
          </button>
          <button onclick="deletePengukuranSiang('${item.id}')" class="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors" title="Hapus">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      </td>
    </tr>
  `,
        )
        .join("")
    : `<tr><td colspan="20" class="p-6 text-center text-slate-400 italic border border-slate-200 dark:border-slate-700">Data pengukuran siang tidak ditemukan.</td></tr>`;

  return `
    <div class="space-y-4">
      <!-- Toolbar: Search & Tombol Input -->
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div class="relative flex-1 max-w-3xl">
          <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
          <input
            type="text"
            value="${siangSearchQuery}"
            oninput="handleSiangSearch(this.value)"
            placeholder="Cari data gardu..."
            class="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100"
          />
        </div>
        <button onclick="openAddPengukuranSiangModal()" class="flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-700 hover:bg-sky-800 text-white rounded-xl text-sm font-semibold transition-all shadow-sm whitespace-nowrap">
          <i data-lucide="square-pen" class="w-4 h-4"></i>
          Input Pengukuran Siang
        </button>
      </div>

      <!-- Judul Section -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5">
        <div class="flex items-center gap-2 mb-1">
          <span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
          <h3 class="font-black text-sm text-slate-800 dark:text-white uppercase">Pengukuran Beban Siang</h3>
        </div>
        <p class="text-xs text-slate-400 mb-4">Tabel hasil pengukuran tegangan, pembebanan fasa, dan NH Fuse pada jam kerja siang.</p>

        <!-- Tabel -->
        <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-amber-50 dark:bg-amber-950/20 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wide">
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">No / Gardu</th>
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Tanggal</th>
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Jam</th>
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Nama Petugas</th>
                <th colspan="3" class="p-2 border border-slate-200 dark:border-slate-700 text-center whitespace-nowrap">Tegangan Fasa-Fasa (Volt)</th>
                <th colspan="3" class="p-2 border border-slate-200 dark:border-slate-700 text-center whitespace-nowrap">Tegangan Fasa-Tanah (Volt)</th>
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Tap</th>
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Tahanan N (&Omega;)</th>
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Arus Ground (A)</th>
                <th colspan="4" class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-sky-100 dark:bg-sky-950/40 whitespace-nowrap">Beban Jurusan 1 (A)</th>
                <th colspan="3" class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-emerald-100 dark:bg-emerald-950/40 whitespace-nowrap">NH Fuse Terpasang (A)</th>
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 text-center whitespace-nowrap">Aksi</th>
              </tr>
              <tr class="bg-amber-50 dark:bg-amber-950/20 text-slate-500 dark:text-slate-400 font-semibold">
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center">R - S</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center">R - T</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center">S - T</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center">R - N</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center">S - N</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center">T - N</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-sky-100 dark:bg-sky-950/40">R</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-sky-100 dark:bg-sky-950/40">S</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-sky-100 dark:bg-sky-950/40">T</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-sky-100 dark:bg-sky-950/40">N</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-emerald-100 dark:bg-emerald-950/40">R</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-emerald-100 dark:bg-emerald-950/40">S</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-emerald-100 dark:bg-emerald-950/40">T</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700/50 bg-white dark:bg-slate-800">
              ${rows}
            </tbody>
          </table>
        </div>

        <!-- Footer: Info & Pagination -->
        <div class="flex items-center justify-between px-1 py-3 text-xs text-slate-500 dark:text-slate-400">
          <span>Menampilkan ${pageItems.length} dari ${filtered.length} data</span>
          <div class="flex items-center gap-2">
            <button
              onclick="changeSiangPage(${siangPageNum - 1})"
              ${siangPageNum <= 1 ? "disabled" : ""}
              class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 font-medium ${siangPageNum <= 1 ? "text-slate-300 dark:text-slate-600 cursor-not-allowed" : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"}"
            >Prev</button>
            <span class="font-medium">Halaman ${siangPageNum} dari ${totalPages}</span>
            <button
              onclick="changeSiangPage(${siangPageNum + 1})"
              ${siangPageNum >= totalPages ? "disabled" : ""}
              class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 font-medium ${siangPageNum >= totalPages ? "text-slate-300 dark:text-slate-600 cursor-not-allowed" : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"}"
            >Next</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ---- Modal Tambah / Edit Pengukuran Siang ----

export function openAddPengukuranSiangModal() {
  renderPengukuranSiangModal(null);
}

export function openEditPengukuranSiangModal(id) {
  const item = pengukuranSiangList.find((p) => p.id === id);
  if (!item) {
    showToast("Data pengukuran tidak ditemukan.", "error");
    return;
  }
  renderPengukuranSiangModal(item);
}

export function renderPengukuranSiangModal(item) {
  const isEdit = !!item;
  const container = document.getElementById("modal-container");
  if (!container) return;

  const v = (val) => (val === undefined || val === null ? "" : val);

  container.innerHTML = `
    <div class="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4" onclick="if(event.target===this) closeModal()">
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
          <h3 class="font-bold text-slate-800 dark:text-white">${isEdit ? "Edit Pengukuran Siang" : "Input Pengukuran Siang"}</h3>
          <button onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>
        <form id="form-pengukuran-siang" class="p-5 space-y-5">

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">No / Gardu</label>
              <input required id="ps-noGardu" type="text" value="${v(isEdit ? item.noGardu : "")}" placeholder="GD 2026 - JURUSAN 1" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Nama Petugas</label>
              <input required id="ps-namaPetugas" type="text" value="${v(isEdit ? item.namaPetugas : "")}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Tanggal</label>
              <input required id="ps-tanggal" type="date" value="${v(isEdit ? item.tanggal : "")}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Jam</label>
              <input required id="ps-jam" type="time" value="${v(isEdit ? item.jam : "")}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Tegangan Fasa-Fasa (Volt)</p>
            <div class="grid grid-cols-3 gap-2">
              <input id="ps-rs" type="number" value="${v(isEdit ? item.teganganFasaFasa.rs : "")}" placeholder="R-S" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ps-rt" type="number" value="${v(isEdit ? item.teganganFasaFasa.rt : "")}" placeholder="R-T" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ps-st" type="number" value="${v(isEdit ? item.teganganFasaFasa.st : "")}" placeholder="S-T" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Tegangan Fasa-Tanah (Volt)</p>
            <div class="grid grid-cols-3 gap-2">
              <input id="ps-rn" type="number" value="${v(isEdit ? item.teganganFasaTanah.rn : "")}" placeholder="R-N" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ps-sn" type="number" value="${v(isEdit ? item.teganganFasaTanah.sn : "")}" placeholder="S-N" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ps-tn" type="number" value="${v(isEdit ? item.teganganFasaTanah.tn : "")}" placeholder="T-N" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Tap</label>
              <input id="ps-tap" type="number" value="${v(isEdit ? item.tap : "")}" class="w-full px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Tahanan N (&Omega;)</label>
              <input id="ps-tahananN" type="number" step="0.01" value="${v(isEdit ? item.tahananN : "")}" class="w-full px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Arus Ground (A)</label>
              <input id="ps-arusGround" type="number" step="0.01" value="${v(isEdit ? item.arusGround : "")}" class="w-full px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Beban Jurusan 1 (A) — R / S / T / N</p>
            <div class="grid grid-cols-4 gap-2">
              <input id="ps-beban-r" type="number" value="${v(isEdit ? item.bebanJurusan.r : "")}" placeholder="R" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ps-beban-s" type="number" value="${v(isEdit ? item.bebanJurusan.s : "")}" placeholder="S" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ps-beban-t" type="number" value="${v(isEdit ? item.bebanJurusan.t : "")}" placeholder="T" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ps-beban-n" type="number" value="${v(isEdit ? item.bebanJurusan.n : "")}" placeholder="N" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">NH Fuse Terpasang (A) — R / S / T</p>
            <div class="grid grid-cols-3 gap-2">
              <input id="ps-fuse-r" type="number" value="${v(isEdit ? item.nhFuse.r : "")}" placeholder="R" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ps-fuse-s" type="number" value="${v(isEdit ? item.nhFuse.s : "")}" placeholder="S" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ps-fuse-t" type="number" value="${v(isEdit ? item.nhFuse.t : "")}" placeholder="T" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div class="flex items-center justify-end gap-3 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">Batal</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-sky-700 hover:bg-sky-800 text-white shadow-sm transition-colors">${isEdit ? "Simpan Perubahan" : "Simpan Data"}</button>
          </div>
        </form>
      </div>
    </div>
  `;

  if (window.lucide) window.lucide.createIcons();

  document.getElementById("form-pengukuran-siang").onsubmit = async (e) => {
    e.preventDefault();

    const noGardu = document.getElementById("ps-noGardu").value.trim();
    const garduInduk = cariGarduInduk(noGardu);

    const payload = {
      noGardu,
      namaGardu: noGardu,
      garduId: garduInduk ? garduInduk.id : undefined,
      tanggal: document.getElementById("ps-tanggal").value,
      jam: document.getElementById("ps-jam").value,
      namaPetugas: document.getElementById("ps-namaPetugas").value.trim(),
      teganganFasaFasa: {
        rs: Number(document.getElementById("ps-rs").value) || 0,
        rt: Number(document.getElementById("ps-rt").value) || 0,
        st: Number(document.getElementById("ps-st").value) || 0,
      },
      teganganFasaTanah: {
        rn: Number(document.getElementById("ps-rn").value) || 0,
        sn: Number(document.getElementById("ps-sn").value) || 0,
        tn: Number(document.getElementById("ps-tn").value) || 0,
      },
      tap: Number(document.getElementById("ps-tap").value) || 0,
      tahananN: Number(document.getElementById("ps-tahananN").value) || 0,
      arusGround: Number(document.getElementById("ps-arusGround").value) || 0,
      bebanJurusan: {
        r: Number(document.getElementById("ps-beban-r").value) || 0,
        s: Number(document.getElementById("ps-beban-s").value) || 0,
        t: Number(document.getElementById("ps-beban-t").value) || 0,
        n: Number(document.getElementById("ps-beban-n").value) || 0,
      },
      nhFuse: {
        r: Number(document.getElementById("ps-fuse-r").value) || 0,
        s: Number(document.getElementById("ps-fuse-s").value) || 0,
        t: Number(document.getElementById("ps-fuse-t").value) || 0,
      },
    };

    try {
      if (isEdit) {
        await updatePengukuranSiang(item.id, payload);
        showToast(
          `Data pengukuran siang ${noGardu} berhasil diperbarui!`,
          "success",
        );
      } else {
        await createPengukuranSiang(payload);
        showToast(
          `Data pengukuran siang ${noGardu} berhasil ditambahkan!`,
          "success",
        );
      }

      // refresh dari server biar data konsisten sama database
      const freshSiang = await getPengukuranSiang();
      pengukuranSiangList.length = 0;
      pengukuranSiangList.push(...freshSiang);
    } catch (err) {
      showToast(
        "Gagal menyimpan data pengukuran siang: " + err.message,
        "error",
      );
      return;
    }

    closeModal();
    siangPageNum = 1;
    const masterContent = document.getElementById("master-content");
    if (masterContent) {
      masterContent.innerHTML = renderMasterContent();
      if (window.lucide) window.lucide.createIcons();
    }
  };
}

export function deletePengukuranSiang(id) {
  const item = pengukuranSiangList.find((p) => p.id === id);
  if (!item) return;

  const container = document.getElementById("modal-container");
  container.innerHTML = `
    <div class="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4" onclick="if(event.target===this) closeModal()">
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-sm p-5">
        <div class="flex items-center gap-3 mb-3">
          <div class="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/50 flex items-center justify-center flex-shrink-0">
            <i data-lucide="alert-triangle" class="w-5 h-5 text-red-500"></i>
          </div>
          <h3 class="font-bold text-slate-800 dark:text-white">Hapus Data Pengukuran?</h3>
        </div>
        <p class="text-sm text-slate-500 dark:text-slate-400 mb-5">Yakin ingin menghapus data pengukuran siang <strong>${item.noGardu}</strong> tanggal <strong>${item.tanggal}</strong>? Tindakan ini tidak dapat dibatalkan.</p>
        <div class="flex items-center justify-end gap-3">
          <button onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">Batal</button>
          <button onclick="confirmDeletePengukuranSiang('${id}')" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white shadow-sm transition-colors">Ya, Hapus</button>
        </div>
      </div>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons();
}

export async function confirmDeletePengukuranSiang(id) {
  try {
    await deletePengukuranSiangApi(id);
    const freshSiang = await getPengukuranSiang();
    pengukuranSiangList.length = 0;
    pengukuranSiangList.push(...freshSiang);
    showToast("Data pengukuran siang berhasil dihapus.", "success");
  } catch (err) {
    showToast("Gagal menghapus data pengukuran siang: " + err.message, "error");
  }
  closeModal();
  const masterContent = document.getElementById("master-content");
  if (masterContent) {
    masterContent.innerHTML = renderMasterContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

// ================================================================
// 🟢 TEMPAT KODE 2: PENGUKURAN BEBAN MALAM
// ================================================================

export function handleMalamSearch(val) {
  malamSearchQuery = val;
  malamPageNum = 1;
  const masterContent = document.getElementById("master-content");
  if (masterContent) {
    masterContent.innerHTML = renderMasterContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

export function changeMalamPage(page) {
  malamPageNum = page;
  const masterContent = document.getElementById("master-content");
  if (masterContent) {
    masterContent.innerHTML = renderMasterContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

export function getFilteredMalamList() {
  let list = [...pengukuranMalamList];
  if (malamSearchQuery) {
    const q = malamSearchQuery.toLowerCase();
    list = list.filter(
      (item) =>
        item.noGardu.toLowerCase().includes(q) ||
        item.namaGardu.toLowerCase().includes(q) ||
        item.namaPetugas.toLowerCase().includes(q) ||
        (item.alamatGardu || "").toLowerCase().includes(q),
    );
  }
  return list;
}

export function renderPengukuranMalam() {
  const filtered = getFilteredMalamList();
  const totalPages = Math.max(1, Math.ceil(filtered.length / MALAM_PAGE_SIZE));
  if (malamPageNum > totalPages) malamPageNum = totalPages;
  const start = (malamPageNum - 1) * MALAM_PAGE_SIZE;
  const pageItems = filtered.slice(start, start + MALAM_PAGE_SIZE);

  const rows = pageItems.length
    ? pageItems
        .map(
          (item) => `
    <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
      <td class="p-3 border border-slate-200 dark:border-slate-700 font-bold text-indigo-700 dark:text-indigo-400 whitespace-nowrap">${item.noGardu}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 whitespace-nowrap">${item.tanggal}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">${item.jam}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">${item.namaPetugas}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.antarFasa.rs}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.antarFasa.rt}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.antarFasa.st}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.fasaTanah.rn}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.fasaTanah.sn}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">${item.fasaTanah.tn}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-indigo-50/60 dark:bg-indigo-950/20 font-bold text-indigo-700 dark:text-indigo-400">${item.bebanJurusan.r}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-indigo-50/60 dark:bg-indigo-950/20 font-bold text-indigo-700 dark:text-indigo-400">${item.bebanJurusan.s}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-indigo-50/60 dark:bg-indigo-950/20 font-bold text-indigo-700 dark:text-indigo-400">${item.bebanJurusan.t}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-indigo-50/60 dark:bg-indigo-950/20 text-slate-700 dark:text-slate-300">${item.bebanJurusan.n}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-emerald-50/60 dark:bg-emerald-950/20 font-bold text-emerald-700 dark:text-emerald-400">${item.nhFuse.r}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-emerald-50/60 dark:bg-emerald-950/20 font-bold text-emerald-700 dark:text-emerald-400">${item.nhFuse.s}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center bg-emerald-50/60 dark:bg-emerald-950/20 font-bold text-emerald-700 dark:text-emerald-400">${item.nhFuse.t}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">${item.alamatGardu || "-"}</td>
      <td class="p-3 border border-slate-200 dark:border-slate-700 text-center">
        <div class="flex items-center justify-center gap-2">
          <button onclick="openEditPengukuranMalamModal('${item.id}')" class="p-1.5 rounded-lg bg-amber-50 dark:bg-slate-700 text-amber-600 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-slate-600 transition-colors" title="Edit">
            <i data-lucide="pencil" class="w-4 h-4"></i>
          </button>
          <button onclick="deletePengukuranMalam('${item.id}')" class="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors" title="Hapus">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      </td>
    </tr>
  `,
        )
        .join("")
    : `<tr><td colspan="19" class="p-6 text-center text-slate-400 italic border border-slate-200 dark:border-slate-700">Data pengukuran malam tidak ditemukan.</td></tr>`;

  return `
    <div class="space-y-4">
      <!-- Toolbar: Search & Tombol Input -->
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div class="relative flex-1 max-w-3xl">
          <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
          <input
            type="text"
            value="${malamSearchQuery}"
            oninput="handleMalamSearch(this.value)"
            placeholder="Cari data gardu..."
            class="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100"
          />
        </div>
        <button onclick="openAddPengukuranMalamModal()" class="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-700 hover:bg-indigo-800 text-white rounded-xl text-sm font-semibold transition-all shadow-sm whitespace-nowrap">
          <i data-lucide="square-pen" class="w-4 h-4"></i>
          Input Pengukuran Malam
        </button>
      </div>

      <!-- Judul Section -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5">
        <div class="flex items-center gap-2 mb-1">
          <span class="w-2.5 h-2.5 rounded-full bg-indigo-400"></span>
          <h3 class="font-black text-sm text-slate-800 dark:text-white uppercase">Pengukuran Beban Malam</h3>
        </div>
        <p class="text-xs text-slate-400 mb-4">Tabel hasil pengukuran tegangan, pembebanan fasa, dan NH Fuse pada jam kerja malam.</p>

        <!-- Tabel -->
        <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-indigo-50 dark:bg-indigo-950/20 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wide">
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">No / Gardu</th>
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Tanggal</th>
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Jam</th>
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Nama Petugas</th>
                <th colspan="3" class="p-2 border border-slate-200 dark:border-slate-700 text-center whitespace-nowrap">Tegangan Antar Fasa (Volt)</th>
                <th colspan="3" class="p-2 border border-slate-200 dark:border-slate-700 text-center whitespace-nowrap">Tegangan Fasa-Tanah (Volt)</th>
                <th colspan="4" class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-indigo-100 dark:bg-indigo-950/40 whitespace-nowrap">Beban Jurusan 1 (A)</th>
                <th colspan="3" class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-emerald-100 dark:bg-emerald-950/40 whitespace-nowrap">NH Fuse Terpasang (A)</th>
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Alamat Gardu</th>
                <th rowspan="2" class="p-3 border border-slate-200 dark:border-slate-700 text-center whitespace-nowrap">Aksi</th>
              </tr>
              <tr class="bg-indigo-50 dark:bg-indigo-950/20 text-slate-500 dark:text-slate-400 font-semibold">
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center">R - S</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center">R - T</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center">S - T</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center">R - N</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center">S - N</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center">T - N</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-indigo-100 dark:bg-indigo-950/40">R</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-indigo-100 dark:bg-indigo-950/40">S</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-indigo-100 dark:bg-indigo-950/40">T</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-indigo-100 dark:bg-indigo-950/40">N</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-emerald-100 dark:bg-emerald-950/40">R</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-emerald-100 dark:bg-emerald-950/40">S</th>
                <th class="p-2 border border-slate-200 dark:border-slate-700 text-center bg-emerald-100 dark:bg-emerald-950/40">T</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700/50 bg-white dark:bg-slate-800">
              ${rows}
            </tbody>
          </table>
        </div>

        <!-- Footer: Info & Pagination -->
        <div class="flex items-center justify-between px-1 py-3 text-xs text-slate-500 dark:text-slate-400">
          <span>Menampilkan ${pageItems.length} dari ${filtered.length} data</span>
          <div class="flex items-center gap-2">
            <button
              onclick="changeMalamPage(${malamPageNum - 1})"
              ${malamPageNum <= 1 ? "disabled" : ""}
              class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 font-medium ${malamPageNum <= 1 ? "text-slate-300 dark:text-slate-600 cursor-not-allowed" : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"}"
            >Prev</button>
            <span class="font-medium">Halaman ${malamPageNum} dari ${totalPages}</span>
            <button
              onclick="changeMalamPage(${malamPageNum + 1})"
              ${malamPageNum >= totalPages ? "disabled" : ""}
              class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 font-medium ${malamPageNum >= totalPages ? "text-slate-300 dark:text-slate-600 cursor-not-allowed" : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"}"
            >Next</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ---- Modal Tambah / Edit Pengukuran Malam ----

export function openAddPengukuranMalamModal() {
  renderPengukuranMalamModal(null);
}

export function openEditPengukuranMalamModal(id) {
  const item = pengukuranMalamList.find((p) => p.id === id);
  if (!item) {
    showToast("Data pengukuran tidak ditemukan.", "error");
    return;
  }
  renderPengukuranMalamModal(item);
}

export function renderPengukuranMalamModal(item) {
  const isEdit = !!item;
  const container = document.getElementById("modal-container");
  if (!container) return;

  const v = (val) => (val === undefined || val === null ? "" : val);

  container.innerHTML = `
    <div class="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4" onclick="if(event.target===this) closeModal()">
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
          <h3 class="font-bold text-slate-800 dark:text-white">${isEdit ? "Edit Pengukuran Malam" : "Input Pengukuran Malam"}</h3>
          <button onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>
        <form id="form-pengukuran-malam" class="p-5 space-y-5">

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">No / Gardu</label>
              <input required id="pm-noGardu" type="text" value="${v(isEdit ? item.noGardu : "")}" placeholder="GD 2026 - JURUSAN 1" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Nama Petugas</label>
              <input required id="pm-namaPetugas" type="text" value="${v(isEdit ? item.namaPetugas : "")}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Tanggal</label>
              <input required id="pm-tanggal" type="date" value="${v(isEdit ? item.tanggal : "")}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Jam</label>
              <input required id="pm-jam" type="time" value="${v(isEdit ? item.jam : "")}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Alamat Gardu</label>
              <input id="pm-alamatGardu" type="text" value="${v(isEdit ? item.alamatGardu : "")}" placeholder="mis. Jl. Raya Bogor No. 12, Desa ..." class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Tegangan Antar Fasa (Volt)</p>
            <div class="grid grid-cols-3 gap-2">
              <input id="pm-rs" type="number" value="${v(isEdit ? item.antarFasa.rs : "")}" placeholder="R-S" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="pm-rt" type="number" value="${v(isEdit ? item.antarFasa.rt : "")}" placeholder="R-T" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="pm-st" type="number" value="${v(isEdit ? item.antarFasa.st : "")}" placeholder="S-T" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Tegangan Fasa-Tanah (Volt)</p>
            <div class="grid grid-cols-3 gap-2">
              <input id="pm-rn" type="number" value="${v(isEdit ? item.fasaTanah.rn : "")}" placeholder="R-N" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="pm-sn" type="number" value="${v(isEdit ? item.fasaTanah.sn : "")}" placeholder="S-N" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="pm-tn" type="number" value="${v(isEdit ? item.fasaTanah.tn : "")}" placeholder="T-N" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Beban Jurusan 1 (A) — R / S / T / N</p>
            <div class="grid grid-cols-4 gap-2">
              <input id="pm-beban-r" type="number" value="${v(isEdit ? item.bebanJurusan.r : "")}" placeholder="R" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="pm-beban-s" type="number" value="${v(isEdit ? item.bebanJurusan.s : "")}" placeholder="S" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="pm-beban-t" type="number" value="${v(isEdit ? item.bebanJurusan.t : "")}" placeholder="T" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="pm-beban-n" type="number" value="${v(isEdit ? item.bebanJurusan.n : "")}" placeholder="N" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">NH Fuse Terpasang (A) — R / S / T</p>
            <div class="grid grid-cols-3 gap-2">
              <input id="pm-fuse-r" type="number" value="${v(isEdit ? item.nhFuse.r : "")}" placeholder="R" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="pm-fuse-s" type="number" value="${v(isEdit ? item.nhFuse.s : "")}" placeholder="S" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="pm-fuse-t" type="number" value="${v(isEdit ? item.nhFuse.t : "")}" placeholder="T" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div class="flex items-center justify-end gap-3 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">Batal</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-700 hover:bg-indigo-800 text-white shadow-sm transition-colors">${isEdit ? "Simpan Perubahan" : "Simpan Data"}</button>
          </div>
        </form>
      </div>
    </div>
  `;

  if (window.lucide) window.lucide.createIcons();

  document.getElementById("form-pengukuran-malam").onsubmit = async (e) => {
    e.preventDefault();

    const noGardu = document.getElementById("pm-noGardu").value.trim();
    const garduInduk = cariGarduInduk(noGardu);

    const payload = {
      noGardu,
      namaGardu: noGardu,
      garduId: garduInduk ? garduInduk.id : undefined,
      tanggal: document.getElementById("pm-tanggal").value,
      jam: document.getElementById("pm-jam").value,
      namaPetugas: document.getElementById("pm-namaPetugas").value.trim(),
      alamatGardu: document.getElementById("pm-alamatGardu").value.trim(),
      antarFasa: {
        rs: Number(document.getElementById("pm-rs").value) || 0,
        rt: Number(document.getElementById("pm-rt").value) || 0,
        st: Number(document.getElementById("pm-st").value) || 0,
      },
      fasaTanah: {
        rn: Number(document.getElementById("pm-rn").value) || 0,
        sn: Number(document.getElementById("pm-sn").value) || 0,
        tn: Number(document.getElementById("pm-tn").value) || 0,
      },
      bebanJurusan: {
        r: Number(document.getElementById("pm-beban-r").value) || 0,
        s: Number(document.getElementById("pm-beban-s").value) || 0,
        t: Number(document.getElementById("pm-beban-t").value) || 0,
        n: Number(document.getElementById("pm-beban-n").value) || 0,
      },
      nhFuse: {
        r: Number(document.getElementById("pm-fuse-r").value) || 0,
        s: Number(document.getElementById("pm-fuse-s").value) || 0,
        t: Number(document.getElementById("pm-fuse-t").value) || 0,
      },
    };

    try {
      if (isEdit) {
        await updatePengukuranMalam(item.id, payload);
        showToast(
          `Data pengukuran malam ${noGardu} berhasil diperbarui!`,
          "success",
        );
      } else {
        await createPengukuranMalam(payload);
        showToast(
          `Data pengukuran malam ${noGardu} berhasil ditambahkan!`,
          "success",
        );
      }

      // refresh dari server biar data konsisten sama database
      const freshMalam = await getPengukuranMalam();
      pengukuranMalamList.length = 0;
      pengukuranMalamList.push(...freshMalam);
    } catch (err) {
      showToast(
        "Gagal menyimpan data pengukuran malam: " + err.message,
        "error",
      );
      return;
    }

    closeModal();
    malamPageNum = 1;
    const masterContent = document.getElementById("master-content");
    if (masterContent) {
      masterContent.innerHTML = renderMasterContent();
      if (window.lucide) window.lucide.createIcons();
    }
  };
}

export function deletePengukuranMalam(id) {
  const item = pengukuranMalamList.find((p) => p.id === id);
  if (!item) return;

  const container = document.getElementById("modal-container");
  container.innerHTML = `
    <div class="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4" onclick="if(event.target===this) closeModal()">
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-sm p-5">
        <div class="flex items-center gap-3 mb-3">
          <div class="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/50 flex items-center justify-center flex-shrink-0">
            <i data-lucide="alert-triangle" class="w-5 h-5 text-red-500"></i>
          </div>
          <h3 class="font-bold text-slate-800 dark:text-white">Hapus Data Pengukuran?</h3>
        </div>
        <p class="text-sm text-slate-500 dark:text-slate-400 mb-5">Yakin ingin menghapus data pengukuran malam <strong>${item.noGardu}</strong> tanggal <strong>${item.tanggal}</strong>? Tindakan ini tidak dapat dibatalkan.</p>
        <div class="flex items-center justify-end gap-3">
          <button onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">Batal</button>
          <button onclick="confirmDeletePengukuranMalam('${id}')" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white shadow-sm transition-colors">Ya, Hapus</button>
        </div>
      </div>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons();
}

export async function confirmDeletePengukuranMalam(id) {
  try {
    await deletePengukuranMalamApi(id);
    const freshMalam = await getPengukuranMalam();
    pengukuranMalamList.length = 0;
    pengukuranMalamList.push(...freshMalam);
    showToast("Data pengukuran malam berhasil dihapus.", "success");
  } catch (err) {
    showToast("Gagal menghapus data pengukuran malam: " + err.message, "error");
  }
  closeModal();
  const masterContent = document.getElementById("master-content");
  if (masterContent) {
    masterContent.innerHTML = renderMasterContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

// State pencarian & pagination khusus tab Analisa Trafo
export let analisaSearchQuery = "";
export let analisaPageNum = 1;
export const ANALISA_PAGE_SIZE = 10;

// Konstanta perhitungan — disamakan dengan Excel MASTER GARDU (kolom GN–HS)
const TEGANGAN_LINE_VOLT = 400; // I Nom = (kVA x 1000) / (akar(3) x 400)
const BATAS_OVERBLAST_PERSEN = 100; // I Max >= ini -> OVERBLAST
const BATAS_OVERLOAD_PERSEN = 80; // I Max > ini -> OVERLOAD (atau UNBALANCE kalau I Rata <= ini)
const BATAS_UNDERLOAD_PERSEN = 40; // I Max < ini -> UNDERLOAD
const BATAS_UNBALANCE_PERSEN = 25; // I Unbalance > ini -> UNBALANCE
const FAKTOR_DERATING_TRAFO_REV = 0.8; // trafo revisi (REV): kapasitas dianggap 80%

// Losses / susut teknik trafo (Watt) — konstanta dari rumus Excel kamu
const RESISTANSI_NETRAL_OHM = 0.6842; // Losses Netral = I netral^2 x 0.6842 x 0.9 x 0.5
const FAKTOR_LOSSES_NETRAL = 0.9 * 0.5;
const FAKTOR_LOSSES_GROUND = 0.9; // Losses Ground = I ground^2 x Tahanan Ground x 0.9
const JAM_BEBAN_SIANG = 19; // Total Losses 1 Hari (kWh) siang = Watt/1000 x 19
const JAM_BEBAN_MALAM = 5; // ... malam = Watt/1000 x 5

// I Nominal (A) = (kVA x 1000) / (akar(3) x V line-line)
export function hitungINomTrafo(kapasitasKva) {
  const kva = Number(kapasitasKva) || 0;
  if (kva <= 0) return 0;
  return (kva * 1000) / (Math.sqrt(3) * TEGANGAN_LINE_VOLT);
}

// Faktor kapasitas: trafo revisi (REV) hanya dihitung 80%, selain itu 100%
export function hitungFaktorDerating(statusTrafo) {
  return String(statusTrafo || "").toUpperCase() === "REV"
    ? FAKTOR_DERATING_TRAFO_REV
    : 1;
}

// I Max = arus fasa tertinggi di antara R, S, T
export function hitungIMaxFasa(r, s, t) {
  return Math.max(Number(r) || 0, Number(s) || 0, Number(t) || 0);
}

// I Rata-rata = rata-rata arus R, S, T
export function hitungIRataFasa(r, s, t) {
  return ((Number(r) || 0) + (Number(s) || 0) + (Number(t) || 0)) / 3;
}

// % Unbalance (sama dengan kolom "I Unbalance" di Excel):
// (|R/avg-1| + |S/avg-1| + |T/avg-1|) / 3, hasil dalam persen
export function hitungUnbalancePersen(r, s, t) {
  const R = Number(r) || 0;
  const S = Number(s) || 0;
  const T = Number(t) || 0;
  const avg = (R + S + T) / 3;
  if (avg <= 0) return 0;
  return (
    ((Math.abs(R / avg - 1) + Math.abs(S / avg - 1) + Math.abs(T / avg - 1)) /
      3) *
    100
  );
}

// Losses Netral (Watt) dari total arus netral semua jurusan
export function hitungLossesNetralWatt(arusNetral) {
  const n = Number(arusNetral) || 0;
  return n * n * RESISTANSI_NETRAL_OHM * FAKTOR_LOSSES_NETRAL;
}

// Losses Ground (Watt) dari arus ground & tahanan ground
export function hitungLossesGroundWatt(arusGround, tahananGround) {
  const g = Number(arusGround) || 0;
  const ohm = Number(tahananGround) || 0;
  return g * g * ohm * FAKTOR_LOSSES_GROUND;
}

// Umur trafo (tahun) = tahun sekarang - tahun pembuatan
export function hitungUmurTrafo(tahunPembuatan) {
  const th = Number(tahunPembuatan);
  if (!th || th < 1900) return null;
  return new Date().getFullYear() - th;
}

// Status kondisi trafo — urutan pengecekan sama persis dengan Excel (HP/HQ/HR):
// I Max >= 100% OVERBLAST; > 80% (I Rata <= 80% UNBALANCE, selain itu OVERLOAD);
// Unbalance > 25% UNBALANCE; I Max < 40% UNDERLOAD; selain itu NORMAL.
export function tentukanStatusTrafo(
  iMaxPersen,
  unbalancePersen,
  iRataPersen = iMaxPersen,
) {
  if (!(iMaxPersen > 0)) return "BELUM DIUKUR";
  if (iMaxPersen >= BATAS_OVERBLAST_PERSEN) return "OVERBLAST";
  if (iMaxPersen > BATAS_OVERLOAD_PERSEN) {
    return iRataPersen <= BATAS_OVERLOAD_PERSEN ? "UNBALANCE" : "OVERLOAD";
  }
  if (unbalancePersen > BATAS_UNBALANCE_PERSEN) return "UNBALANCE";
  if (iMaxPersen < BATAS_UNDERLOAD_PERSEN) return "UNDERLOAD";
  return "NORMAL";
}

// Teks kolom "KESIMPULAN" (kolom HS di Excel), berdasarkan status REKAP
export function tentukanKesimpulanTrafo(status) {
  const map = {
    NORMAL: "Lakukan pengukuran dan pemeliharaan secara berkala",
    UNBALANCE:
      "Lakukan pemerataan beban per jurusan / Lakukan pecah antar jurusan",
    UNDERLOAD:
      "Lakukan penambahan beban optimal / mutasi trafo dengan kapasitas lebih kecil",
    OVERLOAD: "Lakukan uprating Trafo / rencanakan pasang Trafo sisip",
    OVERBLAST: "SEGERA LAKUKAN UPRATING / SEGERA PASANG GARDU SISIP",
  };
  return map[status] || "-";
}

export function renderStatusBadgeTrafo(status) {
  const map = {
    OVERBLAST: "bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400",
    OVERLOAD:
      "bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-400",
    UNBALANCE:
      "bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400",
    UNDERLOAD:
      "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300",
    NORMAL:
      "bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400",
    "BELUM DIUKUR":
      "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500",
  };
  const cls = map[status] || map["BELUM DIUKUR"];
  return `<span class="px-2.5 py-1 rounded-md font-black text-[10px] tracking-wide whitespace-nowrap ${cls}">${status}</span>`;
}

// Cari data induk gardu (untuk ambil Kapasitas kVA) dari field noGardu di
// tabel pengukuran, mis. noGardu "GD 2026 - JURUSAN 1" dicocokkan ke
// garduList lewat idNama/kepanjangan. Kalau format penamaan noGardu kamu
// beda, cukup sesuaikan fungsi ini saja.
// EDIT: fungsi ini di-export supaya bisa dipakai ulang dari dashboard.js
// (tabel "Pengukuran Terbaru"), jangan dihapus statusnya jadi non-export lagi.
// Catatan: sengaja tetap pakai SELURUH garduList (bukan cuma sumber "gardu")
// karena fungsi ini hanya dipakai untuk mencari kapasitas kVA.
export function cariGarduInduk(noGardu) {
  if (!noGardu) return null;
  const kodeDasar = noGardu.split(" - ")[0].trim().toLowerCase();
  return (
    garduList.find(
      (g) => (g.idNama || "").trim().toLowerCase() === kodeDasar,
    ) ||
    garduList.find(
      (g) =>
        (g.idNama || "").trim() !== "" &&
        noGardu.toLowerCase().startsWith((g.idNama || "").trim().toLowerCase()),
    ) ||
    garduList.find(
      (g) => (g.kepanjangan || "").trim().toLowerCase() === kodeDasar,
    ) ||
    null
  );
}

// Ambil pengukuran terbaru (berdasarkan tanggal) untuk satu noGardu dari sebuah list
function ambilPengukuranTerbaru(list, noGardu) {
  const semua = list.filter((item) => item.noGardu === noGardu);
  if (!semua.length) return null;
  return semua
    .slice()
    .sort((a, b) => (b.tanggal || "").localeCompare(a.tanggal || ""))[0];
}

// Membangun satu baris analisa dari data induk trafo + daftar pengukuran
// per jurusan (siang & malam). Beban R/S/T/N dijumlahkan dari semua jurusan
// (sama seperti kolom GR–GY di Excel).
function buatBarisAnalisa(
  noGardu,
  induk,
  siangRecs,
  malamRecs,
  jumlahJurusan,
  daftarNoGardu = [noGardu],
) {
  const jumlahkan = (recs) =>
    recs.reduce(
      (acc, rec) => {
        const b = rec.bebanJurusan || {};
        acc.r += Number(b.r) || 0;
        acc.s += Number(b.s) || 0;
        acc.t += Number(b.t) || 0;
        acc.n += Number(b.n) || 0;
        return acc;
      },
      { r: 0, s: 0, t: 0, n: 0 },
    );

  const bebanSiang = jumlahkan(siangRecs);
  const bebanMalam = jumlahkan(malamRecs);

  const kapasitasKva = induk ? Number(induk.kapasitasKva) || 0 : 0;
  const iNom = hitungINomTrafo(kapasitasKva);
  const faktor = hitungFaktorDerating(induk ? induk.statusTrafo : "");

  const persenDariNom = (arus) =>
    iNom > 0 ? ((arus * faktor) / iNom) * 100 : 0;

  const iMaxSiangPersen = persenDariNom(
    hitungIMaxFasa(bebanSiang.r, bebanSiang.s, bebanSiang.t),
  );
  const iMaxMalamPersen = persenDariNom(
    hitungIMaxFasa(bebanMalam.r, bebanMalam.s, bebanMalam.t),
  );
  const iRataSiangPersen = persenDariNom(
    hitungIRataFasa(bebanSiang.r, bebanSiang.s, bebanSiang.t),
  );
  const iRataMalamPersen = persenDariNom(
    hitungIRataFasa(bebanMalam.r, bebanMalam.s, bebanMalam.t),
  );
  const unbalanceSiang = hitungUnbalancePersen(
    bebanSiang.r,
    bebanSiang.s,
    bebanSiang.t,
  );
  const unbalanceMalam = hitungUnbalancePersen(
    bebanMalam.r,
    bebanMalam.s,
    bebanMalam.t,
  );

  // Data pentanahan (tahanan & arus ground) hanya ada di form pengukuran
  // siang, jadi dipakai untuk siang DAN malam.
  const sumberGround =
    siangRecs.find((s) => Number(s.arusGround) > 0) || siangRecs[0] || null;
  const arusGround = sumberGround ? Number(sumberGround.arusGround) || 0 : 0;
  const tahananGround = sumberGround ? Number(sumberGround.tahananN) || 0 : 0;

  const lossesNetralSiang = hitungLossesNetralWatt(bebanSiang.n);
  const lossesNetralMalam = hitungLossesNetralWatt(bebanMalam.n);
  const lossesGround = hitungLossesGroundWatt(arusGround, tahananGround);
  const lossesTotalSiang = lossesNetralSiang + lossesGround;
  const lossesTotalMalam = lossesNetralMalam + lossesGround;

  const statusSiang = tentukanStatusTrafo(
    iMaxSiangPersen,
    unbalanceSiang,
    iRataSiangPersen,
  );
  const statusMalam = tentukanStatusTrafo(
    iMaxMalamPersen,
    unbalanceMalam,
    iRataMalamPersen,
  );
  // REKAP dihitung dari nilai tertinggi Siang/Malam (sama dengan kolom HR Excel)
  const statusRekap = tentukanStatusTrafo(
    Math.max(iMaxSiangPersen, iMaxMalamPersen),
    Math.max(unbalanceSiang, unbalanceMalam),
    Math.max(iRataSiangPersen, iRataMalamPersen),
  );

  return {
    // Kunci baris untuk tombol Edit / Hapus di kolom Aksi
    rowKey: induk ? `id:${induk.id}` : `no:${noGardu}`,
    daftarNoGardu,
    siangIds: siangRecs.map((r) => r.id),
    malamIds: malamRecs.map((r) => r.id),
    noGardu,
    garduId: induk ? induk.id : null,
    sumber: induk ? getSumber(induk) : null,
    namaGardu: induk ? `${induk.idNama} - ${induk.kepanjangan}` : noGardu,
    kapasitasKva,
    jumlahJurusan,
    umurTrafo: induk ? hitungUmurTrafo(induk.tahun) : null,
    iNom,
    bebanSiang,
    bebanMalam,
    siangId: siangRecs[0] ? siangRecs[0].id : null,
    malamId: malamRecs[0] ? malamRecs[0].id : null,
    iMaxSiangPersen,
    iMaxMalamPersen,
    iRataSiangPersen,
    iRataMalamPersen,
    unbalanceSiang,
    unbalanceMalam,
    lossesNetralSiang,
    lossesNetralMalam,
    lossesGroundSiang: lossesGround,
    lossesGroundMalam: lossesGround,
    lossesTotalSiang,
    lossesTotalMalam,
    lossesHariSiang: (lossesTotalSiang / 1000) * JAM_BEBAN_SIANG,
    lossesHariMalam: (lossesTotalMalam / 1000) * JAM_BEBAN_MALAM,
    statusSiang,
    statusMalam,
    statusRekap,
    kesimpulan: tentukanKesimpulanTrafo(statusRekap),
  };
}

// Membangun daftar analisa: satu baris per TRAFO (gabungan siang+malam,
// dan gabungan semua jurusan milik trafo itu).
//
// Aturan tampilan tab Analisa:
// 1) Gardu yang SUDAH punya pengukuran siang/malam -> tampil (apa pun sumbernya).
// 2) Gardu bersumber "analisa" (diinput dari tab Analisa) yang BELUM punya
//    pengukuran -> tetap tampil dengan status "BELUM DIUKUR".
// 3) Gardu bersumber "gardu" (diinput dari tab Data Gardu) yang belum punya
//    pengukuran -> TIDAK tampil di sini.
//
// Pengukuran dengan noGardu berbeda tapi induk trafo sama (mis.
// "GD 2026 - JURUSAN 1" dan "GD 2026 - JURUSAN 2") dianggap jurusan berbeda
// dari trafo yang sama, jadi bebannya dijumlahkan.
export function getAnalisaTrafoData() {
  const kelompok = new Map();
  const daftarkan = (noGardu) => {
    const induk = cariGarduInduk(noGardu);
    const key = induk ? `id:${induk.id}` : `no:${noGardu}`;
    if (!kelompok.has(key)) {
      kelompok.set(key, { induk, noGarduSet: new Set() });
    }
    kelompok.get(key).noGarduSet.add(noGardu);
  };
  pengukuranSiangList.forEach((p) => daftarkan(p.noGardu));
  pengukuranMalamList.forEach((p) => daftarkan(p.noGardu));

  const hasil = Array.from(kelompok.values()).map(({ induk, noGarduSet }) => {
    const daftarNoGardu = Array.from(noGarduSet);
    const siangRecs = daftarNoGardu
      .map((no) => ambilPengukuranTerbaru(pengukuranSiangList, no))
      .filter(Boolean);
    const malamRecs = daftarNoGardu
      .map((no) => ambilPengukuranTerbaru(pengukuranMalamList, no))
      .filter(Boolean);
    return buatBarisAnalisa(
      induk ? induk.idNama : daftarNoGardu[0],
      induk,
      siangRecs,
      malamRecs,
      daftarNoGardu.length,
      daftarNoGardu,
    );
  });

  // Gardu yang diinput dari tab Analisa (belum tentu punya pengukuran)
  const idTerpakai = new Set(hasil.map((h) => h.garduId).filter(Boolean));
  garduList
    .filter((g) => !idTerpakai.has(g.id))
    .forEach((g) => {
      hasil.push(buatBarisAnalisa(g.idNama, g, [], [], 0));
    });

  hasil.sort((a, b) => a.namaGardu.localeCompare(b.namaGardu));
  return hasil;
}

export function getFilteredAnalisaTrafoData() {
  let list = getAnalisaTrafoData();
  if (analisaSearchQuery) {
    const q = analisaSearchQuery.toLowerCase();
    list = list.filter(
      (item) =>
        item.noGardu.toLowerCase().includes(q) ||
        item.namaGardu.toLowerCase().includes(q),
    );
  }
  return list;
}

export function handleAnalisaSearch(val) {
  analisaSearchQuery = val;
  analisaPageNum = 1;
  const masterContent = document.getElementById("master-content");
  if (masterContent) {
    masterContent.innerHTML = renderMasterContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

export function changeAnalisaPage(page) {
  analisaPageNum = page;
  const masterContent = document.getElementById("master-content");
  if (masterContent) {
    masterContent.innerHTML = renderMasterContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

// ---- Aksi Edit / Hapus di tab Analisa ----

function cariBarisAnalisa(key) {
  const k = decodeURIComponent(key);
  return getAnalisaTrafoData().find((r) => r.rowKey === k) || null;
}

function refreshTabelMaster() {
  const masterContent = document.getElementById("master-content");
  if (masterContent) {
    masterContent.innerHTML = renderMasterContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

// Edit: buka form edit data gardu (kapasitas, tahun, status trafo, dll).
// Kalau baris ini belum terhubung ke data gardu, buka form edit pengukuran
// terbaru (siang dulu, lalu malam).
export function editAnalisaRow(key) {
  const row = cariBarisAnalisa(key);
  if (!row) {
    showToast("Data tidak ditemukan.", "error");
    return;
  }
  if (row.garduId) {
    openEditGarduAnalisaModal(
      row.garduId,
      row.siangIds[0] || null,
      row.malamIds[0] || null,
    );
  } else if (row.siangIds.length) {
    openEditPengukuranSiangModal(row.siangIds[0]);
  } else if (row.malamIds.length) {
    openEditPengukuranMalamModal(row.malamIds[0]);
  } else {
    showToast("Tidak ada data yang bisa diedit untuk baris ini.", "error");
  }
}

function hitungYangAkanDihapus(row) {
  const siang = pengukuranSiangList.filter((p) =>
    row.daftarNoGardu.includes(p.noGardu),
  );
  const malam = pengukuranMalamList.filter((p) =>
    row.daftarNoGardu.includes(p.noGardu),
  );
  // Data gardu ikut dihapus HANYA kalau gardu ini diinput dari tab Analisa.
  // Gardu dari tab Data Gardu tidak disentuh.
  const hapusGardu = !!(row.garduId && row.sumber === "analisa");
  return { siang, malam, hapusGardu };
}

export function deleteAnalisaRow(key) {
  const row = cariBarisAnalisa(key);
  if (!row) return;

  const { siang, malam, hapusGardu } = hitungYangAkanDihapus(row);
  if (!siang.length && !malam.length && !hapusGardu) {
    showToast("Tidak ada data yang bisa dihapus untuk baris ini.", "error");
    return;
  }

  const daftar = [];
  if (siang.length) daftar.push(`${siang.length} data pengukuran siang`);
  if (malam.length) daftar.push(`${malam.length} data pengukuran malam`);
  if (hapusGardu) daftar.push("data gardu ini");
  const catatan =
    row.garduId && !hapusGardu
      ? `<p class="text-xs text-slate-400 mb-5">Data gardu di tab Data Gardu tidak ikut terhapus.</p>`
      : "";

  const container = document.getElementById("modal-container");
  if (!container) return;
  container.innerHTML = `
    <div class="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4" onclick="if(event.target===this) closeModal()">
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-sm p-5">
        <div class="flex items-center gap-3 mb-3">
          <div class="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/50 flex items-center justify-center flex-shrink-0">
            <i data-lucide="alert-triangle" class="w-5 h-5 text-red-500"></i>
          </div>
          <h3 class="font-bold text-slate-800 dark:text-white">Hapus Data Analisa?</h3>
        </div>
        <p class="text-sm text-slate-500 dark:text-slate-400 mb-3">Yang akan dihapus untuk <strong>${row.namaGardu}</strong>: ${daftar.join(", ")}. Tindakan ini tidak dapat dibatalkan.</p>
        ${catatan || '<div class="mb-2"></div>'}
        <div class="flex items-center justify-end gap-3">
          <button onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">Batal</button>
          <button onclick="confirmDeleteAnalisaRow('${encodeURIComponent(row.rowKey)}')" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white shadow-sm transition-colors">Ya, Hapus</button>
        </div>
      </div>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons();
}

export async function confirmDeleteAnalisaRow(key) {
  const row = cariBarisAnalisa(key);
  if (!row) {
    closeModal();
    return;
  }
  const { siang, malam, hapusGardu } = hitungYangAkanDihapus(row);

  try {
    for (const p of siang) await deletePengukuranSiangApi(p.id);
    for (const p of malam) await deletePengukuranMalamApi(p.id);
    if (hapusGardu) await deleteGarduApi(row.garduId);
    showToast(`Data analisa ${row.namaGardu} berhasil dihapus.`, "success");
  } catch (err) {
    showToast("Gagal menghapus data: " + err.message, "error");
  }

  // Ambil ulang dari server, supaya tabel sesuai isi database
  // (juga kalau penghapusan berhenti di tengah jalan).
  try {
    const [freshSiang, freshMalam, freshGardu] = await Promise.all([
      getPengukuranSiang(),
      getPengukuranMalam(),
      getGardu(),
    ]);
    pengukuranSiangList.length = 0;
    pengukuranSiangList.push(...freshSiang);
    pengukuranMalamList.length = 0;
    pengukuranMalamList.push(...freshMalam);
    garduList.length = 0;
    garduList.push(...freshGardu);
  } catch (err) {
    showToast("Gagal memuat ulang data: " + err.message, "error");
  }

  closeModal();
  refreshTabelMaster();
  if (window.render) window.render();
}

function fmt1(n) {
  return (Number(n) || 0).toFixed(1);
}
function fmt2(n) {
  return (Number(n) || 0).toFixed(2);
}

export function renderAnalisaTrafo() {
  const filtered = getFilteredAnalisaTrafoData();
  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / ANALISA_PAGE_SIZE),
  );
  if (analisaPageNum > totalPages) analisaPageNum = totalPages;
  const start = (analisaPageNum - 1) * ANALISA_PAGE_SIZE;
  const pageItems = filtered.slice(start, start + ANALISA_PAGE_SIZE);

  const B = "border border-slate-200 dark:border-slate-700";

  const rows = pageItems.length
    ? pageItems
        .map(
          (item) => `
    <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors align-top">
      <td class="p-3 ${B} font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">${item.namaGardu}</td>
      <td class="p-3 ${B} text-center whitespace-nowrap">${item.kapasitasKva ? `${item.kapasitasKva} kVA` : "-"}</td>
      <td class="p-3 ${B} text-center">${item.jumlahJurusan || "-"}</td>
      <td class="p-3 ${B} text-center font-semibold text-sky-700 dark:text-sky-400 whitespace-nowrap">${item.iNom ? `${fmt2(item.iNom)} A` : "-"}</td>
      <td class="p-3 ${B} text-center whitespace-nowrap">${item.umurTrafo === null || item.umurTrafo === undefined ? "-" : `${item.umurTrafo} Tahun`}</td>

      <td class="p-2 ${B} text-center bg-amber-50/60 dark:bg-amber-950/10">${fmt1(item.bebanSiang.r)}</td>
      <td class="p-2 ${B} text-center bg-amber-50/60 dark:bg-amber-950/10">${fmt1(item.bebanSiang.s)}</td>
      <td class="p-2 ${B} text-center bg-amber-50/60 dark:bg-amber-950/10">${fmt1(item.bebanSiang.t)}</td>
      <td class="p-2 ${B} text-center bg-amber-50/60 dark:bg-amber-950/10">${fmt1(item.bebanSiang.n)}</td>

      <td class="p-2 ${B} text-center bg-indigo-50/60 dark:bg-indigo-950/10">${fmt1(item.bebanMalam.r)}</td>
      <td class="p-2 ${B} text-center bg-indigo-50/60 dark:bg-indigo-950/10">${fmt1(item.bebanMalam.s)}</td>
      <td class="p-2 ${B} text-center bg-indigo-50/60 dark:bg-indigo-950/10">${fmt1(item.bebanMalam.t)}</td>
      <td class="p-2 ${B} text-center bg-indigo-50/60 dark:bg-indigo-950/10">${fmt1(item.bebanMalam.n)}</td>

      <td class="p-2 ${B} text-center font-bold ${item.iMaxSiangPersen > BATAS_OVERLOAD_PERSEN ? "text-red-600" : "text-slate-700 dark:text-slate-200"}">${fmt1(item.iMaxSiangPersen)}%</td>
      <td class="p-2 ${B} text-center font-bold ${item.iMaxMalamPersen > BATAS_OVERLOAD_PERSEN ? "text-red-600" : "text-slate-700 dark:text-slate-200"}">${fmt1(item.iMaxMalamPersen)}%</td>

      <td class="p-2 ${B} text-center">${fmt1(item.iRataSiangPersen)}%</td>
      <td class="p-2 ${B} text-center">${fmt1(item.iRataMalamPersen)}%</td>

      <td class="p-2 ${B} text-center ${item.unbalanceSiang > BATAS_UNBALANCE_PERSEN ? "text-amber-600 font-bold" : ""}">${fmt1(item.unbalanceSiang)}%</td>
      <td class="p-2 ${B} text-center ${item.unbalanceMalam > BATAS_UNBALANCE_PERSEN ? "text-amber-600 font-bold" : ""}">${fmt1(item.unbalanceMalam)}%</td>

      <td class="p-2 ${B} text-center bg-rose-50/60 dark:bg-rose-950/10">${fmt2(item.lossesNetralSiang)}</td>
      <td class="p-2 ${B} text-center bg-rose-50/60 dark:bg-rose-950/10">${fmt2(item.lossesNetralMalam)}</td>
      <td class="p-2 ${B} text-center bg-rose-50/60 dark:bg-rose-950/10">${fmt2(item.lossesGroundSiang)}</td>
      <td class="p-2 ${B} text-center bg-rose-50/60 dark:bg-rose-950/10">${fmt2(item.lossesGroundMalam)}</td>
      <td class="p-2 ${B} text-center bg-rose-50/60 dark:bg-rose-950/10 font-semibold">${fmt2(item.lossesTotalSiang)}</td>
      <td class="p-2 ${B} text-center bg-rose-50/60 dark:bg-rose-950/10 font-semibold">${fmt2(item.lossesTotalMalam)}</td>
      <td class="p-2 ${B} text-center bg-rose-50/60 dark:bg-rose-950/10">${fmt2(item.lossesHariSiang)}</td>
      <td class="p-2 ${B} text-center bg-rose-50/60 dark:bg-rose-950/10">${fmt2(item.lossesHariMalam)}</td>

      <td class="p-2 ${B} text-center">${renderStatusBadgeTrafo(item.statusSiang)}</td>
      <td class="p-2 ${B} text-center">${renderStatusBadgeTrafo(item.statusMalam)}</td>
      <td class="p-2 ${B} text-center">${renderStatusBadgeTrafo(item.statusRekap)}</td>
      <td class="p-2 ${B} text-slate-600 dark:text-slate-300 min-w-[260px]">${item.kesimpulan}</td>
      <td class="p-2 ${B} text-center">
        <div class="flex items-center justify-center gap-2">
          <button onclick="editAnalisaRow('${encodeURIComponent(item.rowKey)}')" class="p-1.5 rounded-lg bg-sky-50 dark:bg-slate-700 text-sky-600 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-slate-600 transition-colors" title="Edit">
            <i data-lucide="pencil" class="w-4 h-4"></i>
          </button>
          <button onclick="deleteAnalisaRow('${encodeURIComponent(item.rowKey)}')" class="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors" title="Hapus">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      </td>
    </tr>
  `,
        )
        .join("")
    : `<tr><td colspan="32" class="p-6 text-center text-slate-400 italic border border-slate-200 dark:border-slate-700">Belum ada data untuk dianalisa. Input data pengukuran di tab "Pengkuran Beban Siang" / "Pengkuran Beban Malam", atau tambah gardu lewat tombol "Input Data Gardu Baru".</td></tr>`;

  const subSM = (bg = "") =>
    `<th class="p-2 border border-slate-600 text-center ${bg}">Siang</th><th class="p-2 border border-slate-600 text-center ${bg}">Malam</th>`;

  return `
    <div class="space-y-4">
      <!-- Toolbar: Search & tombol "Input Data Gardu Baru".
           Gardu yang ditambah lewat tombol ini diberi label sumber "analisa",
           jadi hanya tampil di tab Analisa dan TIDAK masuk tab Data Gardu. -->
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div class="relative flex-1 max-w-3xl">
          <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
          <input
            type="text"
            value="${analisaSearchQuery}"
            oninput="handleAnalisaSearch(this.value)"
            placeholder="Cari data gardu..."
            class="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100"
          />
        </div>
        <button onclick="openAddGarduAnalisaModal()" class="flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-700 hover:bg-sky-800 text-white rounded-xl text-sm font-semibold transition-all shadow-sm whitespace-nowrap">
          Input Data Gardu Baru
        </button>
      </div>

      <!-- Judul Section -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5">
        <div class="flex items-center gap-2 mb-1">
          <span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          <h3 class="font-black text-sm text-slate-800 dark:text-white uppercase">Analisa Perhitungan &amp; Kondisi Pembebanan Trafo</h3>
        </div>
        <p class="text-xs text-slate-400 mb-4">Perhitungan otomatis I Max %, I Rata-Rata %, % Unbalance, Losses / Susut Teknik Trafo, dan kesimpulan kondisi trafo (Siang / Malam / Rekap) dari data pengukuran beban siang &amp; malam. Beban tiap jurusan milik trafo yang sama dijumlahkan. Menampilkan gardu yang sudah memiliki data pengukuran, serta gardu yang diinput langsung dari tab ini.</p>

        <!-- Tabel -->
        <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-800 text-white font-bold uppercase tracking-wide">
                <th rowspan="2" class="p-3 border border-slate-700 whitespace-nowrap">Nama Gardu</th>
                <th rowspan="2" class="p-3 border border-slate-700 whitespace-nowrap">Kapasitas</th>
                <th rowspan="2" class="p-3 border border-slate-700 whitespace-nowrap">Jumlah Jurusan</th>
                <th rowspan="2" class="p-3 border border-slate-700 whitespace-nowrap">I Nom Trafo</th>
                <th rowspan="2" class="p-3 border border-slate-700 whitespace-nowrap">Umur Trafo</th>
                <th colspan="4" class="p-2 border border-slate-700 text-center bg-amber-600 whitespace-nowrap">Beban Siang (A)</th>
                <th colspan="4" class="p-2 border border-slate-700 text-center bg-indigo-600 whitespace-nowrap">Beban Malam (A)</th>
                <th colspan="2" class="p-2 border border-slate-700 text-center whitespace-nowrap">I Max (%)</th>
                <th colspan="2" class="p-2 border border-slate-700 text-center whitespace-nowrap">I Rata-Rata (%)</th>
                <th colspan="2" class="p-2 border border-slate-700 text-center whitespace-nowrap">I Unbalance (%)</th>
                <th colspan="2" class="p-2 border border-slate-700 text-center bg-rose-700 whitespace-nowrap">Losses Netral Trafo (Watt)</th>
                <th colspan="2" class="p-2 border border-slate-700 text-center bg-rose-700 whitespace-nowrap">Losses Ground Trafo (Watt)</th>
                <th colspan="2" class="p-2 border border-slate-700 text-center bg-rose-700 whitespace-nowrap">Total Losses Trafo (Watt)</th>
                <th colspan="2" class="p-2 border border-slate-700 text-center bg-rose-700 whitespace-nowrap">Total Losses 1 Hari (kWh)</th>
                <th colspan="3" class="p-2 border border-slate-700 text-center bg-emerald-700 whitespace-nowrap">Analisa Kondisi Pembebanan</th>
                <th rowspan="2" class="p-3 border border-slate-700 whitespace-nowrap">Kesimpulan</th>
                <th rowspan="2" class="p-3 border border-slate-700 text-center whitespace-nowrap">Aksi</th>
              </tr>
              <tr class="bg-slate-700 text-slate-200 font-semibold">
                <th class="p-2 border border-slate-600 text-center">R</th>
                <th class="p-2 border border-slate-600 text-center">S</th>
                <th class="p-2 border border-slate-600 text-center">T</th>
                <th class="p-2 border border-slate-600 text-center">N</th>
                <th class="p-2 border border-slate-600 text-center">R</th>
                <th class="p-2 border border-slate-600 text-center">S</th>
                <th class="p-2 border border-slate-600 text-center">T</th>
                <th class="p-2 border border-slate-600 text-center">N</th>
                ${subSM()}
                ${subSM()}
                ${subSM()}
                ${subSM()}
                ${subSM()}
                ${subSM()}
                ${subSM()}
                <th class="p-2 border border-slate-600 text-center">Siang</th>
                <th class="p-2 border border-slate-600 text-center">Malam</th>
                <th class="p-2 border border-slate-600 text-center">Rekap</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700/50 bg-white dark:bg-slate-800">
              ${rows}
            </tbody>
          </table>
        </div>

        <!-- Footer: Info & Pagination -->
        <div class="flex items-center justify-between px-1 py-3 text-xs text-slate-500 dark:text-slate-400">
          <span>Menampilkan ${pageItems.length} dari ${filtered.length} gardu</span>
          <div class="flex items-center gap-2">
            <button
              onclick="changeAnalisaPage(${analisaPageNum - 1})"
              ${analisaPageNum <= 1 ? "disabled" : ""}
              class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 font-medium ${analisaPageNum <= 1 ? "text-slate-300 dark:text-slate-600 cursor-not-allowed" : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"}"
            >Prev</button>
            <span class="font-medium">Halaman ${analisaPageNum} dari ${totalPages}</span>
            <button
              onclick="changeAnalisaPage(${analisaPageNum + 1})"
              ${analisaPageNum >= totalPages ? "disabled" : ""}
              class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 font-medium ${analisaPageNum >= totalPages ? "text-slate-300 dark:text-slate-600 cursor-not-allowed" : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"}"
            >Next</button>
          </div>
        </div>

        <!-- Legenda -->
        <div class="flex flex-wrap items-center gap-3 mt-3 text-[10px] text-slate-400">
          <span>Keterangan:</span>
          ${renderStatusBadgeTrafo("NORMAL")}
          ${renderStatusBadgeTrafo("OVERBLAST")}
          ${renderStatusBadgeTrafo("OVERLOAD")}
          ${renderStatusBadgeTrafo("UNBALANCE")}
          ${renderStatusBadgeTrafo("UNDERLOAD")}
          ${renderStatusBadgeTrafo("BELUM DIUKUR")}
        </div>
      </div>
    </div>
  `;
}

// ================================================================
// 🟢 TEMPAT KODE 4: DATA GARDU
// ----------------------------------------------------------------
// (Catatan: sebelumnya komentar di sini menyebut "Lembar Kerja
// Monitoring", tapi kode di bawah ini sebenarnya untuk tab "Data
// Gardu". Tab & fungsi "Lembar Kerja Monitoring" sudah dihapus
// karena tidak pernah dipakai/dibangun dan bisa memicu error.)
//
// Tab ini HANYA menampilkan gardu bersumber "gardu" (lewat
// getGarduMaster()). Gardu yang diinput dari tab Analisa
// (sumber "analisa") tidak akan muncul di sini.
// ================================================================

export function handleGarduSearch(val) {
  garduSearch = val;
  garduPage = 1;
  const masterContent = document.getElementById("master-content");
  if (masterContent) {
    masterContent.innerHTML = renderMasterContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

export function handleGarduPenyulangFilter(val) {
  garduPenyulangFilter = val;
  garduPage = 1;
  const masterContent = document.getElementById("master-content");
  if (masterContent) {
    masterContent.innerHTML = renderMasterContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

export function changeGarduPage(page) {
  garduPage = page;
  const masterContent = document.getElementById("master-content");
  if (masterContent) {
    masterContent.innerHTML = renderMasterContent();
    if (window.lucide) window.lucide.createIcons();
  }
}

export function getUniquePenyulangList() {
  const set = new Set(
    getGarduMaster()
      .map((g) => g.penyulang)
      .filter((p) => p && p.trim() !== ""),
  );
  return Array.from(set).sort();
}

export function getFilteredGarduList() {
  let list = [...getGarduMaster()];

  if (garduPenyulangFilter && garduPenyulangFilter !== "Semua") {
    list = list.filter((g) => g.penyulang === garduPenyulangFilter);
  }

  if (garduSearch) {
    const q = garduSearch.toLowerCase();
    list = list.filter(
      (g) =>
        (g.idNama || "").toLowerCase().includes(q) ||
        (g.kepanjangan || "").toLowerCase().includes(q) ||
        (g.penyulang || "").toLowerCase().includes(q) ||
        (g.merkTrafo || "").toLowerCase().includes(q) ||
        (g.noSeriTrafo || "").toLowerCase().includes(q),
    );
  }
  return list;
}

export function statusBadgeGardu(status) {
  if (status === "Normal") {
    return `<span class="px-2.5 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 rounded-md font-semibold text-[10px]">Normal</span>`;
  } else if (status === "Bermasalah") {
    return `<span class="px-2.5 py-1 bg-red-100 dark:bg-red-950 text-red-600 rounded-md font-semibold text-[10px]">Bermasalah</span>`;
  }
  return `<span class="px-2.5 py-1 bg-amber-100 dark:bg-amber-950 text-amber-600 rounded-md font-semibold text-[10px]">Belum Diukur</span>`;
}

// Muat ExcelJS sekali saja saat pertama kali dibutuhkan (tidak perlu ubah index.html)
export function loadExcelJS() {
  if (window.ExcelJS) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src =
      "https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js";
    s.onload = resolve;
    s.onerror = () => reject(new Error("Gagal memuat library ExcelJS"));
    document.head.appendChild(s);
  });
}
// Pembuat sheet tabel umum (dipakai untuk Siang, Malam, dan Analisa)
export function tambahSheetTabel(
  wb,
  {
    nama,
    judul,
    columns,
    rows,
    headerColor = "FF0369A1",
    statusCols = [],
    footer = null,
  },
) {
  const ws = wb.addWorksheet(nama);
  const lastCol = columns.length;
  const HEADER_ROW = 4;

  const STATUS_WARNA = {
    OVERBLAST: { bg: "FFFEE2E2", fg: "FFDC2626" },
    OVERLOAD: { bg: "FFFFEDD5", fg: "FFEA580C" },
    UNBALANCE: { bg: "FFFEF3C7", fg: "FFD97706" },
    UNDERLOAD: { bg: "FFE2E8F0", fg: "FF475569" },
    NORMAL: { bg: "FFD1FAE5", fg: "FF059669" },
    "BELUM DIUKUR": { bg: "FFF1F5F9", fg: "FF94A3B8" },
  };

  const border = (argb) => ({
    top: { style: "thin", color: { argb } },
    left: { style: "thin", color: { argb } },
    bottom: { style: "thin", color: { argb } },
    right: { style: "thin", color: { argb } },
  });

  // Judul + info
  ws.mergeCells(1, 1, 1, lastCol);
  ws.getCell(1, 1).value = judul;
  ws.getCell(1, 1).font = {
    bold: true,
    size: 14,
    color: { argb: "FF0C4A6E" },
  };
  ws.getRow(1).height = 26;

  ws.mergeCells(2, 1, 2, lastCol);
  ws.getCell(2, 1).value = `Diexport: ${new Date().toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  })}  |  Total: ${rows.length} data`;
  ws.getCell(2, 1).font = {
    italic: true,
    size: 10,
    color: { argb: "FF64748B" },
  };

  // Header
  const headerRow = ws.getRow(HEADER_ROW);
  columns.forEach((c, i) => {
    ws.getColumn(i + 1).width = c.width;
    const cell = headerRow.getCell(i + 1);
    cell.value = c.header;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: headerColor },
    };
    cell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true,
    };
    cell.border = border("FF94A3B8");
  });
  headerRow.height = 34;
  // Baris total (opsional)
  if (footer) {
    const fRow = ws.getRow(HEADER_ROW + 1 + rows.length);
    footer.forEach((val, i) => {
      const cell = fRow.getCell(i + 1);
      cell.value = val;
      cell.font = { bold: true, size: 10 };
      cell.alignment = {
        horizontal: i === 0 ? "left" : columns[i].align || "center",
        vertical: "middle",
      };
      cell.border = border("FF94A3B8");
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE0F2FE" },
      };
      if (columns[i].numFmt && typeof val === "number") {
        cell.numFmt = columns[i].numFmt;
      }
    });
    fRow.height = 22;
  }
  // Isi
  rows.forEach((vals, idx) => {
    const row = ws.getRow(HEADER_ROW + 1 + idx);
    vals.forEach((val, i) => {
      const cell = row.getCell(i + 1);
      cell.value = val;
      cell.font = { size: 10 };
      cell.alignment = {
        horizontal: columns[i].align || "center",
        vertical: "middle",
      };
      cell.border = border("FFE2E8F0");
      if (columns[i].numFmt && typeof val === "number") {
        cell.numFmt = columns[i].numFmt;
      }
      if (idx % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF8FAFC" },
        };
      }
      // Warna status (kolom kesimpulan analisa)
      if (statusCols.includes(i) && STATUS_WARNA[val]) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: STATUS_WARNA[val].bg },
        };
        cell.font = {
          size: 10,
          bold: true,
          color: { argb: STATUS_WARNA[val].fg },
        };
      }
    });
    row.height = 20;
  });

  ws.views = [{ state: "frozen", ySplit: HEADER_ROW, xSplit: 1 }];
  ws.autoFilter = {
    from: { row: HEADER_ROW, column: 1 },
    to: { row: HEADER_ROW + rows.length, column: lastCol },
  };
  return ws;
}
export async function exportGarduToExcel() {
  const list = getFilteredGarduList();
  if (!list.length) {
    showToast("Tidak ada data gardu untuk diexport.", "error");
    return;
  }

  try {
    await loadExcelJS();
  } catch (err) {
    showToast(err.message, "error");
    return;
  }

  const jumlahGarduTotalExport = getGarduMaster().length;
  const jumlahPerPenyulangMapExport = {};
  getGarduMaster().forEach((g) => {
    const key = g.penyulang || "-";
    jumlahPerPenyulangMapExport[key] =
      (jumlahPerPenyulangMapExport[key] || 0) + 1;
  });

  const wb = new window.ExcelJS.Workbook();
  const ws = wb.addWorksheet("Data Gardu");

  // Definisi kolom: header, lebar, dan perataan
  const columns = [
    { header: "Jumlah Gardu Total", width: 14, align: "center" },
    { header: "Jumlah Gardu per Penyulang", width: 16, align: "center" },
    { header: "Penyulang", width: 20, align: "left" },
    { header: "ID/Nama", width: 12, align: "left" },
    { header: "Kepanjangan", width: 30, align: "left" },
    { header: "Latitude", width: 14, align: "center" },
    { header: "Longitude", width: 14, align: "center" },
    { header: "Google Maps", width: 14, align: "center" },
    { header: "Konstruksi", width: 13, align: "center" },
    { header: "Gardu Induk/Trafo", width: 22, align: "left" },
    { header: "Wilayah Rayon", width: 18, align: "left" },
    { header: "Merk Trafo", width: 16, align: "left" },
    { header: "No Seri Trafo", width: 16, align: "center" },
    { header: "Tahun", width: 9, align: "center" },
    { header: "Tipe Trafo", width: 11, align: "center" },
    { header: "Kapasitas Trafo (kVA)", width: 15, align: "center" },
    { header: "Status Trafo (ORI/REV)", width: 15, align: "center" },
    { header: "Tanggal Pasang", width: 14, align: "center" },
    { header: "Terakhir Mutasi", width: 14, align: "center" },
    { header: "Ket Mutasi", width: 28, align: "left" },
    { header: "Jumlah Trafo", width: 11, align: "center" },
  ];
  const lastCol = columns.length;

  // Judul
  ws.mergeCells(1, 1, 1, lastCol);
  const title = ws.getCell(1, 1);
  title.value = "DATA MASTER GARDU";
  title.font = { bold: true, size: 14, color: { argb: "FF0C4A6E" } };
  title.alignment = { horizontal: "left", vertical: "middle" };
  ws.getRow(1).height = 26;

  ws.mergeCells(2, 1, 2, lastCol);
  const sub = ws.getCell(2, 1);
  sub.value = `Diexport: ${new Date().toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  })}  |  Total: ${list.length} gardu`;
  sub.font = { italic: true, size: 10, color: { argb: "FF64748B" } };

  // Header tabel (baris 4)
  const HEADER_ROW = 4;
  const headerRow = ws.getRow(HEADER_ROW);
  columns.forEach((c, i) => {
    ws.getColumn(i + 1).width = c.width;
    const cell = headerRow.getCell(i + 1);
    cell.value = c.header;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0369A1" },
    };
    cell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true,
    };
    cell.border = {
      top: { style: "thin", color: { argb: "FF94A3B8" } },
      left: { style: "thin", color: { argb: "FF94A3B8" } },
      bottom: { style: "thin", color: { argb: "FF94A3B8" } },
      right: { style: "thin", color: { argb: "FF94A3B8" } },
    };
  });
  headerRow.height = 32;

  // Isi data
  list.forEach((g, idx) => {
    const row = ws.getRow(HEADER_ROW + 1 + idx);
    const values = [
      jumlahGarduTotalExport,
      jumlahPerPenyulangMapExport[g.penyulang || "-"] || 0,
      g.penyulang ?? "",
      g.idNama ?? "",
      g.kepanjangan ?? "",
      g.latitude ?? "",
      g.longitude ?? "",
      g.googleMapsLink
        ? { text: "Lihat Peta", hyperlink: g.googleMapsLink }
        : "-",
      g.konstruksi ?? "",
      g.garduIndukTrafo ?? "",
      g.wilayahRayon ?? "",
      g.merkTrafo ?? "",
      String(g.noSeriTrafo ?? ""), // paksa teks supaya "91503-75" tidak jadi tanggal
      String(g.tahun ?? ""),
      g.tipeTrafo ?? "",
      Number(g.kapasitasKva) || "",
      g.statusTrafo ?? "",
      g.tanggalPasang ?? "",
      g.terakhirMutasi ?? "",
      g.ketMutasi ?? "",
      g.jumlahTrafo ?? "",
    ];

    values.forEach((val, i) => {
      const cell = row.getCell(i + 1);
      cell.value = val;
      cell.font = { size: 10 };
      cell.alignment = {
        horizontal: columns[i].align,
        vertical: "middle",
      };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
      if (idx % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF8FAFC" },
        };
      }
    });

    // Link Google Maps dibuat biru + underline
    if (g.googleMapsLink) {
      row.getCell(8).font = {
        size: 10,
        color: { argb: "FF0284C7" },
        underline: true,
      };
    }
    row.height = 20;
  });

  // Baris total kapasitas
  const totalKapasitas = list.reduce(
    (sum, g) => sum + (Number(g.kapasitasKva) || 0),
    0,
  );
  const totalRow = ws.getRow(HEADER_ROW + list.length + 1);
  ws.mergeCells(totalRow.number, 1, totalRow.number, 15);
  totalRow.getCell(1).value = "TOTAL KAPASITAS (kVA)";
  totalRow.getCell(1).alignment = { horizontal: "right" };
  totalRow.getCell(16).value = totalKapasitas;
  for (let i = 1; i <= lastCol; i++) {
    const c = totalRow.getCell(i);
    c.font = { bold: true, size: 10 };
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE0F2FE" },
    };
  }
  totalRow.getCell(16).alignment = { horizontal: "center" };
  totalRow.height = 22;

  // Freeze header + filter otomatis
  ws.views = [{ state: "frozen", ySplit: HEADER_ROW }];
  ws.autoFilter = {
    from: { row: HEADER_ROW, column: 1 },
    to: { row: HEADER_ROW + list.length, column: lastCol },
  };
  // ===== SHEET 2: PENGUKURAN BEBAN SIANG =====
  tambahSheetTabel(wb, {
    nama: "Beban Siang",
    judul: "PENGUKURAN BEBAN SIANG",
    headerColor: "FFD97706",
    columns: [
      { header: "No / Gardu", width: 26, align: "left" },
      { header: "Tanggal", width: 12 },
      { header: "Jam", width: 8 },
      { header: "Nama Petugas", width: 18, align: "left" },
      { header: "Tegangan R-S (V)", width: 11 },
      { header: "Tegangan R-T (V)", width: 11 },
      { header: "Tegangan S-T (V)", width: 11 },
      { header: "Tegangan R-N (V)", width: 11 },
      { header: "Tegangan S-N (V)", width: 11 },
      { header: "Tegangan T-N (V)", width: 11 },
      { header: "Tap", width: 7 },
      { header: "Tahanan N (Ω)", width: 11 },
      { header: "Arus Ground (A)", width: 11 },
      { header: "Beban R (A)", width: 10 },
      { header: "Beban S (A)", width: 10 },
      { header: "Beban T (A)", width: 10 },
      { header: "Beban N (A)", width: 10 },
      { header: "NH Fuse R (A)", width: 10 },
      { header: "NH Fuse S (A)", width: 10 },
      { header: "NH Fuse T (A)", width: 10 },
    ],
    rows: pengukuranSiangList.map((p) => [
      p.noGardu ?? "",
      p.tanggal ?? "",
      p.jam ?? "",
      p.namaPetugas ?? "",
      p.teganganFasaFasa?.rs ?? 0,
      p.teganganFasaFasa?.rt ?? 0,
      p.teganganFasaFasa?.st ?? 0,
      p.teganganFasaTanah?.rn ?? 0,
      p.teganganFasaTanah?.sn ?? 0,
      p.teganganFasaTanah?.tn ?? 0,
      p.tap ?? 0,
      p.tahananN ?? 0,
      p.arusGround ?? 0,
      p.bebanJurusan?.r ?? 0,
      p.bebanJurusan?.s ?? 0,
      p.bebanJurusan?.t ?? 0,
      p.bebanJurusan?.n ?? 0,
      p.nhFuse?.r ?? 0,
      p.nhFuse?.s ?? 0,
      p.nhFuse?.t ?? 0,
    ]),
  });

  // ===== SHEET 3: PENGUKURAN BEBAN MALAM =====
  tambahSheetTabel(wb, {
    nama: "Beban Malam",
    judul: "PENGUKURAN BEBAN MALAM",
    headerColor: "FF4338CA",
    columns: [
      { header: "No / Gardu", width: 26, align: "left" },
      { header: "Tanggal", width: 12 },
      { header: "Jam", width: 8 },
      { header: "Nama Petugas", width: 18, align: "left" },
      { header: "Tegangan R-S (V)", width: 11 },
      { header: "Tegangan R-T (V)", width: 11 },
      { header: "Tegangan S-T (V)", width: 11 },
      { header: "Tegangan R-N (V)", width: 11 },
      { header: "Tegangan S-N (V)", width: 11 },
      { header: "Tegangan T-N (V)", width: 11 },
      { header: "Beban R (A)", width: 10 },
      { header: "Beban S (A)", width: 10 },
      { header: "Beban T (A)", width: 10 },
      { header: "Beban N (A)", width: 10 },
      { header: "NH Fuse R (A)", width: 10 },
      { header: "NH Fuse S (A)", width: 10 },
      { header: "NH Fuse T (A)", width: 10 },
      { header: "Alamat Gardu", width: 32, align: "left" },
    ],
    rows: pengukuranMalamList.map((p) => [
      p.noGardu ?? "",
      p.tanggal ?? "",
      p.jam ?? "",
      p.namaPetugas ?? "",
      p.antarFasa?.rs ?? 0,
      p.antarFasa?.rt ?? 0,
      p.antarFasa?.st ?? 0,
      p.fasaTanah?.rn ?? 0,
      p.fasaTanah?.sn ?? 0,
      p.fasaTanah?.tn ?? 0,
      p.bebanJurusan?.r ?? 0,
      p.bebanJurusan?.s ?? 0,
      p.bebanJurusan?.t ?? 0,
      p.bebanJurusan?.n ?? 0,
      p.nhFuse?.r ?? 0,
      p.nhFuse?.s ?? 0,
      p.nhFuse?.t ?? 0,
      p.alamatGardu ?? "",
    ]),
  });

  // ===== SHEET 4: ANALISA PERHITUNGAN TRAFO =====
  const P = "0.0";
  const W = "0.00";
  tambahSheetTabel(wb, {
    nama: "Analisa Trafo",
    judul: "ANALISA PERHITUNGAN & KONDISI PEMBEBANAN TRAFO",
    headerColor: "FF047857",
    statusCols: [27, 28, 29],
    columns: [
      { header: "Nama Gardu", width: 32, align: "left" },
      { header: "Daya Trafo (kVA)", width: 11 },
      { header: "Jumlah Jurusan", width: 10 },
      { header: "I Nom Trafo (A)", width: 10, numFmt: "0.00" },
      { header: "Umur Trafo (Tahun)", width: 10 },
      { header: "Beban Siang R (A)", width: 10, numFmt: P },
      { header: "Beban Siang S (A)", width: 10, numFmt: P },
      { header: "Beban Siang T (A)", width: 10, numFmt: P },
      { header: "Beban Siang N (A)", width: 10, numFmt: P },
      { header: "Beban Malam R (A)", width: 10, numFmt: P },
      { header: "Beban Malam S (A)", width: 10, numFmt: P },
      { header: "Beban Malam T (A)", width: 10, numFmt: P },
      { header: "Beban Malam N (A)", width: 10, numFmt: P },
      { header: "I Max Siang (%)", width: 10, numFmt: P },
      { header: "I Max Malam (%)", width: 10, numFmt: P },
      { header: "I Rata-Rata Siang (%)", width: 11, numFmt: P },
      { header: "I Rata-Rata Malam (%)", width: 11, numFmt: P },
      { header: "I Unbalance Siang (%)", width: 11, numFmt: P },
      { header: "I Unbalance Malam (%)", width: 11, numFmt: P },
      { header: "Losses Netral Siang (Watt)", width: 12, numFmt: W },
      { header: "Losses Netral Malam (Watt)", width: 12, numFmt: W },
      { header: "Losses Ground Siang (Watt)", width: 12, numFmt: W },
      { header: "Losses Ground Malam (Watt)", width: 12, numFmt: W },
      { header: "Total Losses Siang (Watt)", width: 12, numFmt: W },
      { header: "Total Losses Malam (Watt)", width: 12, numFmt: W },
      { header: "Total Losses 1 Hari Siang (kWh)", width: 13, numFmt: W },
      { header: "Total Losses 1 Hari Malam (kWh)", width: 13, numFmt: W },
      { header: "Analisa Siang", width: 15 },
      { header: "Analisa Malam", width: 15 },
      { header: "Analisa Rekap", width: 15 },
      { header: "Kesimpulan", width: 60, align: "left" },
    ],
    rows: getAnalisaTrafoData().map((a) => [
      a.namaGardu,
      a.kapasitasKva || "-",
      a.jumlahJurusan || 0,
      a.iNom || 0,
      a.umurTrafo ?? "-",
      a.bebanSiang.r,
      a.bebanSiang.s,
      a.bebanSiang.t,
      a.bebanSiang.n,
      a.bebanMalam.r,
      a.bebanMalam.s,
      a.bebanMalam.t,
      a.bebanMalam.n,
      a.iMaxSiangPersen,
      a.iMaxMalamPersen,
      a.iRataSiangPersen,
      a.iRataMalamPersen,
      a.unbalanceSiang,
      a.unbalanceMalam,
      a.lossesNetralSiang,
      a.lossesNetralMalam,
      a.lossesGroundSiang,
      a.lossesGroundMalam,
      a.lossesTotalSiang,
      a.lossesTotalMalam,
      a.lossesHariSiang,
      a.lossesHariMalam,
      a.statusSiang,
      a.statusMalam,
      a.statusRekap,
      a.kesimpulan,
    ]),
  });
  // Download
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `data-gardu-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast(
    "Data gardu, beban siang, beban malam & analisa berhasil diexport.",
    "success",
  );
}

export function renderGarduTable() {
  const filtered = getFilteredGarduList();
  const totalPages = Math.max(1, Math.ceil(filtered.length / GARDU_PAGE_SIZE));
  if (garduPage > totalPages) garduPage = totalPages;
  const start = (garduPage - 1) * GARDU_PAGE_SIZE;
  const pageItems = filtered.slice(start, start + GARDU_PAGE_SIZE);

  const v = (val) =>
    val === undefined || val === null || val === "" ? "-" : val;

  const totalKapasitas = filtered.reduce(
    (sum, g) => sum + (Number(g.kapasitasKva) || 0),
    0,
  );

  const jumlahGarduTotal = getGarduMaster().length;
  const jumlahPerPenyulangMap = {};
  getGarduMaster().forEach((g) => {
    const key = g.penyulang || "-";
    jumlahPerPenyulangMap[key] = (jumlahPerPenyulangMap[key] || 0) + 1;
  });

  const rows = pageItems.length
    ? pageItems
        .map(
          (g) => `
    <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
      <td class="p-3.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">${jumlahGarduTotal}</td>
      <td class="p-3.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">${jumlahPerPenyulangMap[g.penyulang || "-"] || 0}</td>
      <td class="p-3.5 font-semibold text-sky-700 dark:text-sky-400 whitespace-nowrap">${v(g.penyulang)}</td>
      <td class="p-3.5 font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">${v(g.idNama)}</td>
      <td class="p-3.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">${v(g.kepanjangan)}</td>
      <td class="p-3.5 text-center whitespace-nowrap">${v(g.latitude)}</td>
      <td class="p-3.5 text-center whitespace-nowrap">${v(g.longitude)}</td>
      <td class="p-3.5 text-center whitespace-nowrap">
        ${
          g.googleMapsLink
            ? `<a href="${g.googleMapsLink}" target="_blank" rel="noopener" class="text-sky-600 dark:text-sky-400 underline inline-flex items-center gap-1">
                 <i data-lucide="external-link" class="w-3.5 h-3.5"></i>Lihat Peta
               </a>`
            : "-"
        }
      </td>
      <td class="p-3.5 text-center whitespace-nowrap">${v(g.konstruksi)}</td>
      <td class="p-3.5 whitespace-nowrap">${v(g.garduIndukTrafo)}</td>
      <td class="p-3.5 whitespace-nowrap">${v(g.wilayahRayon)}</td>
      <td class="p-3.5 whitespace-nowrap">${v(g.merkTrafo)}</td>
      <td class="p-3.5 whitespace-nowrap">${v(g.noSeriTrafo)}</td>
      <td class="p-3.5 text-center whitespace-nowrap">${v(g.tahun)}</td>
      <td class="p-3.5 text-center whitespace-nowrap">${v(g.tipeTrafo)}</td>
      <td class="p-3.5 text-center font-semibold whitespace-nowrap">${g.kapasitasKva ? `${g.kapasitasKva} kVA` : "-"}</td>
      <td class="p-3.5 text-center whitespace-nowrap">${v(g.statusTrafo)}</td>
      <td class="p-3.5 text-center whitespace-nowrap">${v(g.tanggalPasang)}</td>
      <td class="p-3.5 text-center whitespace-nowrap">${v(g.terakhirMutasi)}</td>
      <td class="p-3.5 whitespace-nowrap">${v(g.ketMutasi)}</td>
      <td class="p-3.5 text-center whitespace-nowrap">${v(g.jumlahTrafo)}</td>
      <td class="p-3.5 text-center">${statusBadgeGardu(g.status)}</td>
      <td class="p-3.5 text-center">
        <div class="flex items-center justify-center gap-2">
          <button onclick="openEditGarduModal('${g.id}')" class="p-1.5 rounded-lg bg-sky-50 dark:bg-slate-700 text-sky-600 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-slate-600 transition-colors" title="Edit">
            <i data-lucide="pencil" class="w-4 h-4"></i>
          </button>
          <button onclick="deleteGardu('${g.id}')" class="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors" title="Hapus">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      </td>
    </tr>
  `,
        )
        .join("")
    : `<tr><td colspan="23" class="p-6 text-center text-slate-400 italic">Data gardu tidak ditemukan.</td></tr>`;

  return `
    <div class="space-y-4">
      <!-- Toolbar: Search, Filter Penyulang, Export & Tambah -->
      <div class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div class="relative flex-1 max-w-3xl">
            <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
            <input
              type="text"
              value="${garduSearch}"
              oninput="handleGarduSearch(this.value)"
              placeholder="Cari data gardu (ID, Nama, Penyulang, Merk, NO Seri)..."
              class="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100"
            />
          </div>

        </div>
        <div class="flex items-center gap-2">
          <button onclick="exportGarduToExcel()" class="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-all shadow-sm whitespace-nowrap">
            <i data-lucide="file-spreadsheet" class="w-4 h-4"></i>
            Export Excel
          </button>
          <button onclick="openAddGarduModal()" class="flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-700 hover:bg-sky-800 text-white rounded-xl text-sm font-semibold transition-all shadow-sm whitespace-nowrap">
            <i data-lucide="plus" class="w-4 h-4"></i>
            Tambah Gardu
          </button>
        </div>
      </div>

      <!-- Tabel -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-50 dark:bg-slate-700/50 text-slate-400 font-semibold border-b border-slate-100 dark:border-slate-700 uppercase tracking-wider">
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Jumlah
              GARDU TOTAL</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Jumlah Gardu per Penyulang</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Penyulang</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">ID / Nama</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Kepanjangan</th>
              <th colspan="3" class="p-2 text-center bg-sky-50 dark:bg-sky-950/30 whitespace-nowrap">Koordinat</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Konstruksi</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Gardu Induk/Trafo</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Wilayah Rayon</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Merk Trafo</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">No Seri Trafo</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Tahun</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Tipe Trafo (OD/ID)</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Kapasitas Trafo (kVA)</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Status Trafo (ORI/REV)</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Tanggal Pasang</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Terakhir Mutasi</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Ket Mutasi</th>
              <th rowspan="2" class="p-3.5 whitespace-nowrap">Jumlah Trafo</th>
              <th rowspan="2" class="p-3.5 text-center whitespace-nowrap">Status</th>
              <th rowspan="2" class="p-3.5 text-center whitespace-nowrap">Aksi</th>
            </tr>
            <tr class="bg-slate-50 dark:bg-slate-700/50 text-slate-400 font-semibold border-b border-slate-100 dark:border-slate-700 uppercase tracking-wider">
              <th class="p-2 text-center bg-sky-50 dark:bg-sky-950/30">Latitude</th>
              <th class="p-2 text-center bg-sky-50 dark:bg-sky-950/30">Longitude</th>
              <th class="p-2 text-center bg-sky-50 dark:bg-sky-950/30">Google Maps</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/50">
            ${rows}
          </tbody>
        </table>

        <!-- Footer: Info & Pagination -->
        <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 px-4 py-3 border-t border-slate-100 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
          <span>Total Records: <strong class="text-slate-700 dark:text-slate-200">${filtered.length}</strong>&nbsp;&nbsp;Total Kapasitas: <strong class="text-emerald-600 dark:text-emerald-400">${totalKapasitas.toLocaleString("id-ID")} kVA</strong></span>
          <div class="flex items-center gap-2">
            <button
              onclick="changeGarduPage(${garduPage - 1})"
              ${garduPage <= 1 ? "disabled" : ""}
              class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 font-medium ${garduPage <= 1 ? "text-slate-300 dark:text-slate-600 cursor-not-allowed" : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"}"
            >Prev</button>
            <span class="font-medium">Halaman ${garduPage} dari ${totalPages}</span>
            <button
              onclick="changeGarduPage(${garduPage + 1})"
              ${garduPage >= totalPages ? "disabled" : ""}
              class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 font-medium ${garduPage >= totalPages ? "text-slate-300 dark:text-slate-600 cursor-not-allowed" : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"}"
            >Next</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// sumber: "gardu" (default, dari tab Data Gardu) atau "analisa" (dari tab Analisa)
export function openAddGarduModal(sumber = "gardu") {
  renderGarduModal(null, sumber);
}

export function openEditGarduModal(id) {
  const gardu = garduList.find((g) => g.id === id);
  if (!gardu) {
    showToast("Data gardu tidak ditemukan.", "error");
    return;
  }
  renderGarduModal(gardu);
}
// Buat 1 baris pengukuran kosong (siang + malam) untuk gardu baru,
// supaya langsung muncul di tab Beban Siang, Beban Malam, dan Analisa.
async function buatPengukuranKosong(gardu) {
  const now = new Date();
  const dasar = {
    noGardu: gardu.idNama,
    namaGardu: gardu.idNama,
    garduId: gardu.id,
    tanggal: now.toISOString().slice(0, 10),
    jam: now.toTimeString().slice(0, 5),
    namaPetugas: "-",
    bebanJurusan: { r: 0, s: 0, t: 0, n: 0 },
    nhFuse: { r: 0, s: 0, t: 0 },
  };

  await createPengukuranSiang({
    ...dasar,
    teganganFasaFasa: { rs: 0, rt: 0, st: 0 },
    teganganFasaTanah: { rn: 0, sn: 0, tn: 0 },
    tap: 0,
    tahananN: 0,
    arusGround: 0,
  });

  await createPengukuranMalam({
    ...dasar,
    alamatGardu: "",
    antarFasa: { rs: 0, rt: 0, st: 0 },
    fasaTanah: { rn: 0, sn: 0, tn: 0 },
  });
}

function renderGarduModal(gardu, sumber = "gardu") {
  const isEdit = !!gardu;
  const container = document.getElementById("modal-container");
  if (!container) return;

  const v = (val) => (val === undefined || val === null ? "" : val);

  container.innerHTML = `
    <div class="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4" onclick="if(event.target===this) closeModal()">
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
          <h3 class="font-bold text-slate-800 dark:text-white">${isEdit ? "Edit Data Gardu" : "Tambah Gardu Baru"}</h3>
          <button onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>
        <form id="form-gardu" class="p-5 space-y-4">

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">ID / Nama</label>
              <input required id="gardu-idNama" type="text" value="${v(isEdit ? gardu.idNama : "")}" placeholder="BAK" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Kepanjangan</label>
              <input required id="gardu-kepanjangan" type="text" value="${v(isEdit ? gardu.kepanjangan : "")}" placeholder="BANTAR KARET - K" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Penyulang</label>
              <input required id="gardu-penyulang" type="text" value="${v(isEdit ? gardu.penyulang : "")}" placeholder="ARSENAL" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Wilayah Rayon</label>
              <input id="gardu-wilayahRayon" type="text" value="${v(isEdit ? gardu.wilayahRayon : "")}" placeholder="EUWILIANG" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Jumlah Gardu per Penyulang</label>
              <input id="gardu-jumlahPerPenyulang" type="number" min="0" value="${v(isEdit ? gardu.jumlahGarduPerPenyulang : "")}" placeholder="Dihitung otomatis dari data" disabled class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 text-slate-400 dark:text-slate-500 cursor-not-allowed" />
              <p class="text-[11px] text-slate-400 mt-1">Angka ini dihitung otomatis dari jumlah gardu per penyulang — tidak perlu diisi manual.</p>
            </div>
            <div>
            </div>
          </div>

          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Koordinat</p>
            <div class="grid grid-cols-2 gap-2 mb-2">
              <input id="gardu-latitude" type="text" value="${v(isEdit ? gardu.latitude : "")}" placeholder="Latitude, mis. -6.63448" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
              <input id="gardu-longitude" type="text" value="${v(isEdit ? gardu.longitude : "")}" placeholder="Longitude, mis. 106.56043" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
            <input id="gardu-googleMapsLink" type="text" value="${v(isEdit ? gardu.googleMapsLink : "")}" placeholder="Link Google Maps (mis. https://maps.app.goo.gl/...)" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Konstruksi</label>
              <select id="gardu-konstruksi" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100">
                <option value="CANTOL" ${isEdit && gardu.konstruksi === "CANTOL" ? "selected" : ""}>CANTOL</option>
                <option value="PORTAL" ${isEdit && gardu.konstruksi === "PORTAL" ? "selected" : ""}>PORTAL</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Gardu Induk/Trafo</label>
              <input id="gardu-garduIndukTrafo" type="text" value="${v(isEdit ? gardu.garduIndukTrafo : "")}" placeholder="BUNAR BARU - 2" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Merk Trafo</label>
              <input id="gardu-merkTrafo" type="text" value="${v(isEdit ? gardu.merkTrafo : "")}" placeholder="STARLITE" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">No Seri Trafo</label>
              <input id="gardu-noSeriTrafo" type="text" value="${v(isEdit ? gardu.noSeriTrafo : "")}" placeholder="91503-75" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Tahun</label>
              <input id="gardu-tahun" type="text" value="${v(isEdit ? gardu.tahun : "")}" placeholder="1991" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Tipe Trafo (OD/ID)</label>
              <input id="gardu-tipeTrafo" type="text" value="${v(isEdit ? gardu.tipeTrafo : "")}" placeholder="OD" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Kapasitas Trafo (kVA)</label>
              <input required id="gardu-kapasitasKva" type="number" min="0" value="${isEdit ? gardu.kapasitasKva : ""}" placeholder="400" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Status Trafo (ORI/REV)</label>
              <select id="gardu-statusTrafo" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100">
                <option value="ORI" ${isEdit && gardu.statusTrafo === "ORI" ? "selected" : ""}>ORI</option>
                <option value="REV" ${isEdit && gardu.statusTrafo === "REV" ? "selected" : ""}>REV</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Status Operasional</label>
              <select id="gardu-status" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100">
                <option value="Normal" ${isEdit && gardu.status === "Normal" ? "selected" : ""}>Normal</option>
                <option value="Bermasalah" ${isEdit && gardu.status === "Bermasalah" ? "selected" : ""}>Bermasalah</option>
                <option value="Belum Diukur" ${isEdit && gardu.status === "Belum Diukur" ? "selected" : ""}>Belum Diukur</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Tanggal Pasang</label>
              <input id="gardu-tanggalPasang" type="date" value="${v(isEdit ? gardu.tanggalPasang : "")}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Terakhir Mutasi</label>
              <input id="gardu-terakhirMutasi" type="date" value="${v(isEdit ? gardu.terakhirMutasi : "")}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Ket Mutasi</label>
              <input id="gardu-ketMutasi" type="text" value="${v(isEdit ? gardu.ketMutasi : "")}" placeholder="mis. Ganti trafo 200 kVA ke 400 kVA" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Jumlah Trafo</label>
              <input id="gardu-jumlahTrafo" type="number" min="0" value="${v(isEdit ? gardu.jumlahTrafo : "")}" placeholder="1" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 dark:text-slate-100" />
            </div>
          </div>
          <div class="flex items-center justify-end gap-3 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">Batal</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-sky-700 hover:bg-sky-800 text-white shadow-sm transition-colors">${isEdit ? "Simpan Perubahan" : "Tambah Gardu"}</button>
          </div>
        </form>
      </div>
    </div>
  `;

  if (window.lucide) window.lucide.createIcons();

  document.getElementById("form-gardu").onsubmit = async (e) => {
    e.preventDefault();

    const idNamaVal = document.getElementById("gardu-idNama").value.trim();
    if (!idNamaVal) {
      showToast("ID / Nama gardu tidak boleh kosong.", "error");
      return;
    }

    const payload = {
      idNama: document.getElementById("gardu-idNama").value.trim(),
      kepanjangan: document.getElementById("gardu-kepanjangan").value.trim(),
      penyulang: document.getElementById("gardu-penyulang").value.trim(),
      wilayahRayon: document.getElementById("gardu-wilayahRayon").value.trim(),
      latitude: document.getElementById("gardu-latitude").value.trim(),
      longitude: document.getElementById("gardu-longitude").value.trim(),
      googleMapsLink: document
        .getElementById("gardu-googleMapsLink")
        .value.trim(),
      konstruksi: document.getElementById("gardu-konstruksi").value,
      garduIndukTrafo: document
        .getElementById("gardu-garduIndukTrafo")
        .value.trim(),
      merkTrafo: document.getElementById("gardu-merkTrafo").value.trim(),
      noSeriTrafo: document.getElementById("gardu-noSeriTrafo").value.trim(),
      tahun: document.getElementById("gardu-tahun").value.trim(),
      tipeTrafo: document.getElementById("gardu-tipeTrafo").value.trim(),
      kapasitasKva: Number(document.getElementById("gardu-kapasitasKva").value),
      statusTrafo: document.getElementById("gardu-statusTrafo").value,
      tanggalPasang:
        document.getElementById("gardu-tanggalPasang").value || null,
      terakhirMutasi:
        document.getElementById("gardu-terakhirMutasi").value || null,
      ketMutasi: document.getElementById("gardu-ketMutasi").value.trim(),
      jumlahTrafo: document.getElementById("gardu-jumlahTrafo").value,
      status: document.getElementById("gardu-status").value,
      // Label asal data: saat edit, pertahankan label lama;
      // saat tambah baru, pakai label dari tombol yang diklik.
      sumber: isEdit ? getSumber(gardu) : sumber,
    };

    try {
      if (isEdit) {
        await updateGardu(gardu.id, payload);
        showToast(`Data ${payload.idNama} berhasil diperbarui!`, "success");
      } else {
        const garduBaru = await createGardu(payload);
        await buatPengukuranKosong({
          idNama: payload.idNama,
          id: garduBaru && garduBaru.id, // <-- rawan undefined
        });
        showToast(`Gardu ${payload.idNama} berhasil ditambahkan!`, "success");
      }

      const [freshGardu, freshSiang, freshMalam] = await Promise.all([
        getGardu(),
        getPengukuranSiang(),
        getPengukuranMalam(),
      ]);
      garduList.length = 0;
      garduList.push(...freshGardu);
      pengukuranSiangList.length = 0;
      pengukuranSiangList.push(...freshSiang);
      pengukuranMalamList.length = 0;
      pengukuranMalamList.push(...freshMalam);
    } catch (err) {
      showToast("Gagal menyimpan data gardu: " + err.message, "error");
      return;
    }
    closeModal();
    garduPage = 1;
    const masterContent = document.getElementById("master-content");
    if (masterContent) {
      masterContent.innerHTML = renderMasterContent();
      if (window.lucide) window.lucide.createIcons();
    }
    if (window.render) window.render();
  };
}
export function openAddGarduAnalisaModal() {
  renderGarduAnalisaModal(null, null, null);
}

export function openEditGarduAnalisaModal(garduId, siangId, malamId) {
  const gardu = garduId ? garduList.find((g) => g.id === garduId) : null;
  const siang = siangId
    ? pengukuranSiangList.find((p) => p.id === siangId)
    : null;
  const malam = malamId
    ? pengukuranMalamList.find((p) => p.id === malamId)
    : null;
  if (!gardu) {
    showToast("Data gardu tidak ditemukan.", "error");
    return;
  }
  renderGarduAnalisaModal(gardu, siang, malam);
}

function renderGarduAnalisaModal(gardu, siang, malam) {
  const isEdit = !!gardu;
  const container = document.getElementById("modal-container");
  if (!container) return;
  const v = (val) => (val === undefined || val === null ? "" : val);
  const vn = (val) => (val === undefined || val === null ? 0 : val);

  container.innerHTML = `
    <div class="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4" onclick="if(event.target===this) closeModal()">
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
          <h3 class="font-bold text-slate-800 dark:text-white">${isEdit ? "Edit Gardu & Pengukuran (Analisa)" : "Tambah Gardu untuk Analisa"}</h3>
          <button onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>
        <form id="form-gardu-analisa" class="p-5 space-y-5">

          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Data Gardu</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Nama Gardu</label>
                <input required id="ga-idNama" type="text" value="${v(isEdit ? gardu.idNama : "")}" placeholder="mis. GD 2026" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Kapasitas Trafo (kVA)</label>
                <input required id="ga-kapasitasKva" type="number" min="0" value="${isEdit ? gardu.kapasitasKva : ""}" placeholder="400" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Tahun Pembuatan</label>
                <input id="ga-tahun" type="text" value="${v(isEdit ? gardu.tahun : "")}" placeholder="1991" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
                <p class="text-[11px] text-slate-400 mt-1">Umur Trafo dihitung otomatis dari tahun ini.</p>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Status Trafo (ORI/REV)</label>
                <select id="ga-statusTrafo" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100">
                  <option value="ORI" ${isEdit && gardu.statusTrafo === "ORI" ? "selected" : ""}>ORI</option>
                  <option value="REV" ${isEdit && gardu.statusTrafo === "REV" ? "selected" : ""}>REV</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Jumlah Jurusan</label>
                <input id="ga-jumlahJurusan" type="number" min="0" value="${v(isEdit ? gardu.jumlahJurusan : "")}" placeholder="mis. 3" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              </div>
            </div>
          </div>

          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Beban Siang (A) — R / S / T / N</p>
            <div class="grid grid-cols-4 gap-2">
              <input id="ga-siang-r" type="number" value="${vn(siang?.bebanJurusan?.r)}" placeholder="R" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ga-siang-s" type="number" value="${vn(siang?.bebanJurusan?.s)}" placeholder="S" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ga-siang-t" type="number" value="${vn(siang?.bebanJurusan?.t)}" placeholder="T" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ga-siang-n" type="number" value="${vn(siang?.bebanJurusan?.n)}" placeholder="N" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div>
            <p class="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Beban Malam (A) — R / S / T / N</p>
            <div class="grid grid-cols-4 gap-2">
              <input id="ga-malam-r" type="number" value="${vn(malam?.bebanJurusan?.r)}" placeholder="R" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ga-malam-s" type="number" value="${vn(malam?.bebanJurusan?.s)}" placeholder="S" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ga-malam-t" type="number" value="${vn(malam?.bebanJurusan?.t)}" placeholder="T" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
              <input id="ga-malam-n" type="number" value="${vn(malam?.bebanJurusan?.n)}" placeholder="N" class="px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Tahanan Netral (&Omega;)</label>
              <input id="ga-tahananN" type="number" step="0.01" value="${vn(siang?.tahananN)}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Arus Ground (A)</label>
              <input id="ga-arusGround" type="number" step="0.01" value="${vn(siang?.arusGround)}" class="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100" />
            </div>
          </div>

          <div class="flex items-center justify-end gap-3 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">Batal</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-sky-700 hover:bg-sky-800 text-white shadow-sm transition-colors">${isEdit ? "Simpan Perubahan" : "Tambah Gardu"}</button>
          </div>
        </form>
      </div>
    </div>
  `;

  if (window.lucide) window.lucide.createIcons();

  document.getElementById("form-gardu-analisa").onsubmit = async (e) => {
    e.preventDefault();
    const idNamaVal = document.getElementById("ga-idNama").value.trim();
    if (!idNamaVal) {
      showToast("Nama gardu tidak boleh kosong.", "error");
      return;
    }

    const garduPayload = {
      idNama: idNamaVal,
      kepanjangan: idNamaVal,
      kapasitasKva: Number(document.getElementById("ga-kapasitasKva").value),
      tahun: document.getElementById("ga-tahun").value.trim(),
      statusTrafo: document.getElementById("ga-statusTrafo").value,
      jumlahJurusan: document.getElementById("ga-jumlahJurusan").value,
      sumber: isEdit ? getSumber(gardu) : "analisa",
    };

    const now = new Date();
    const bebanSiang = {
      r: Number(document.getElementById("ga-siang-r").value) || 0,
      s: Number(document.getElementById("ga-siang-s").value) || 0,
      t: Number(document.getElementById("ga-siang-t").value) || 0,
      n: Number(document.getElementById("ga-siang-n").value) || 0,
    };
    const bebanMalam = {
      r: Number(document.getElementById("ga-malam-r").value) || 0,
      s: Number(document.getElementById("ga-malam-s").value) || 0,
      t: Number(document.getElementById("ga-malam-t").value) || 0,
      n: Number(document.getElementById("ga-malam-n").value) || 0,
    };
    const tahananN = Number(document.getElementById("ga-tahananN").value) || 0;
    const arusGround =
      Number(document.getElementById("ga-arusGround").value) || 0;

    try {
      let garduIdAktif = isEdit ? gardu.id : null;

      if (isEdit) {
        await updateGardu(gardu.id, garduPayload);
      } else {
        const garduBaru = await createGardu(garduPayload);
        garduIdAktif = garduBaru && garduBaru.id;
      }

      const siangPayload = {
        noGardu: idNamaVal,
        namaGardu: idNamaVal,
        garduId: garduIdAktif,
        tanggal: siang?.tanggal || now.toISOString().slice(0, 10),
        jam: siang?.jam || now.toTimeString().slice(0, 5),
        namaPetugas: siang?.namaPetugas || "-",
        teganganFasaFasa: siang?.teganganFasaFasa || { rs: 0, rt: 0, st: 0 },
        teganganFasaTanah: siang?.teganganFasaTanah || { rn: 0, sn: 0, tn: 0 },
        tap: siang?.tap || 0,
        tahananN,
        arusGround,
        bebanJurusan: bebanSiang,
        nhFuse: siang?.nhFuse || { r: 0, s: 0, t: 0 },
      };
      if (siang) {
        await updatePengukuranSiang(siang.id, siangPayload);
      } else {
        await createPengukuranSiang(siangPayload);
      }

      const malamPayload = {
        noGardu: idNamaVal,
        namaGardu: idNamaVal,
        garduId: garduIdAktif,
        tanggal: malam?.tanggal || now.toISOString().slice(0, 10),
        jam: malam?.jam || now.toTimeString().slice(0, 5),
        namaPetugas: malam?.namaPetugas || "-",
        alamatGardu: malam?.alamatGardu || "",
        antarFasa: malam?.antarFasa || { rs: 0, rt: 0, st: 0 },
        fasaTanah: malam?.fasaTanah || { rn: 0, sn: 0, tn: 0 },
        bebanJurusan: bebanMalam,
        nhFuse: malam?.nhFuse || { r: 0, s: 0, t: 0 },
      };
      if (malam) {
        await updatePengukuranMalam(malam.id, malamPayload);
      } else {
        await createPengukuranMalam(malamPayload);
      }

      showToast(
        `Gardu ${idNamaVal} berhasil ${isEdit ? "diperbarui" : "ditambahkan"} untuk analisa!`,
        "success",
      );

      const [freshGardu, freshSiang, freshMalam] = await Promise.all([
        getGardu(),
        getPengukuranSiang(),
        getPengukuranMalam(),
      ]);
      garduList.length = 0;
      garduList.push(...freshGardu);
      pengukuranSiangList.length = 0;
      pengukuranSiangList.push(...freshSiang);
      pengukuranMalamList.length = 0;
      pengukuranMalamList.push(...freshMalam);
    } catch (err) {
      showToast("Gagal menyimpan data: " + err.message, "error");
      return;
    }

    closeModal();
    analisaPageNum = 1;
    const masterContent = document.getElementById("master-content");
    if (masterContent) {
      masterContent.innerHTML = renderMasterContent();
      if (window.lucide) window.lucide.createIcons();
    }
    if (window.render) window.render();
  };
}
export function deleteGardu(id) {
  const gardu = garduList.find((g) => g.id === id);
  if (!gardu) return;

  const container = document.getElementById("modal-container");
  container.innerHTML = `
    <div class="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4" onclick="if(event.target===this) closeModal()">
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-sm p-5">
        <div class="flex items-center gap-3 mb-3">
          <div class="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/50 flex items-center justify-center flex-shrink-0">
            <i data-lucide="alert-triangle" class="w-5 h-5 text-red-500"></i>
          </div>
          <h3 class="font-bold text-slate-800 dark:text-white">Hapus Data Gardu?</h3>
        </div>
        <p class="text-sm text-slate-500 dark:text-slate-400 mb-5">Yakin ingin menghapus <strong>${gardu.idNama} - ${gardu.kepanjangan}</strong>? Tindakan ini tidak dapat dibatalkan.</p>
        <div class="flex items-center justify-end gap-3">
          <button onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">Batal</button>
          <button onclick="confirmDeleteGardu('${id}')" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white shadow-sm transition-colors">Ya, Hapus</button>
        </div>
      </div>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons();
}

export async function confirmDeleteGardu(id) {
  const gardu = garduList.find((g) => g.id === id);
  try {
    if (gardu) {
      const kode = (gardu.idNama || "").trim().toLowerCase();
      const cocok = (p) =>
        p.garduId === id ||
        (p.noGardu || "").split(" - ")[0].trim().toLowerCase() === kode;

      for (const p of pengukuranSiangList.filter(cocok))
        await deletePengukuranSiangApi(p.id);
      for (const p of pengukuranMalamList.filter(cocok))
        await deletePengukuranMalamApi(p.id);
    }
    await deleteGarduApi(id);

    const [freshGardu, freshSiang, freshMalam] = await Promise.all([
      getGardu(),
      getPengukuranSiang(),
      getPengukuranMalam(),
    ]);
    garduList.length = 0;
    garduList.push(...freshGardu);
    pengukuranSiangList.length = 0;
    pengukuranSiangList.push(...freshSiang);
    pengukuranMalamList.length = 0;
    pengukuranMalamList.push(...freshMalam);

    showToast(`Data ${gardu ? gardu.idNama : ""} berhasil dihapus.`, "success");
  } catch (err) {
    showToast("Gagal menghapus data: " + err.message, "error");
  }
  closeModal();
  const masterContent = document.getElementById("master-content");
  if (masterContent) {
    masterContent.innerHTML = renderMasterContent();
    if (window.lucide) window.lucide.createIcons();
  }
  if (window.render) window.render();
}

// Catatan: fungsi ini nyari form dengan id="form-pengukuran", tapi form itu
// belum ada di tab manapun saat ini (kemungkinan untuk fitur input pengukuran
// cepat yang belum dibangun). Tidak error, cuma tidak aktif sampai form-nya dibuat.
export function bindInputFormEvents() {
  const form = document.getElementById("form-pengukuran");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const noGardu = document.getElementById("input-gardu").value;
    const tgVal = document.getElementById("input-tegangan").value;
    const tegangan = Number(tgVal);
    const r = Number(document.getElementById("input-arus-r").value);
    const s = Number(document.getElementById("input-arus-s").value);
    const t = Number(document.getElementById("input-arus-t").value);

    const avgArus = (r + s + t) / 3;
    const calculatedKva = Math.round(
      (Math.sqrt(3) * tegangan * avgArus) / 1000,
    );
    const bebanPersen = Number(((calculatedKva / 250) * 100).toFixed(1));

    const newEntry = {
      id: `PGK-${Date.now().toString().slice(-6)}`,
      noGardu,
      tanggal: new Date().toISOString().split("T")[0],
      petugas: "Budi Santoso",
      tegangan,
      arusR: r,
      arusS: s,
      arusT: t,
      bebanKva: calculatedKva,
      bebanPersen,
      status: bebanPersen > 80 ? "Bermasalah" : "Normal",
    };

    pengukuranList.unshift(newEntry);
    showToast(`Data pengukuran ${noGardu} berhasil disimpan!`, "success");
    if (window.setActiveTab) window.setActiveTab("dashboard");
  });
}

// ================================================================
// 🟢 BIND SEMUA FUNGSI YANG DIPAKAI DI onclick="..." / oninput="..." KE window
// ================================================================
if (typeof window !== "undefined") {
  Object.assign(window, {
    setMasterSubTab,
    handleSiangSearch,
    changeSiangPage,
    openAddPengukuranSiangModal,
    openEditPengukuranSiangModal,
    deletePengukuranSiang,
    confirmDeletePengukuranSiang,
    handleMalamSearch,
    changeMalamPage,
    openAddPengukuranMalamModal,
    openEditPengukuranMalamModal,
    deletePengukuranMalam,
    confirmDeletePengukuranMalam,
    handleAnalisaSearch,
    changeAnalisaPage,
    editAnalisaRow,
    deleteAnalisaRow,
    confirmDeleteAnalisaRow,
    handleGarduSearch,
    handleGarduPenyulangFilter,
    changeGarduPage,
    exportGarduToExcel,
    openAddGarduModal,
    openEditGarduModal,
    openAddGarduAnalisaModal,
    openEditGarduAnalisaModal,
    deleteGardu,
    confirmDeleteGardu,
  });
}
