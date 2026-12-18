import {
  garduList,
  activityLogList,
  pengukuranSiangList,
  pengukuranMalamList,
} from "./data.js";
import {
  cariGarduInduk,
  hitungINomTrafo,
  hitungIMaxFasa,
  hitungUnbalancePersen,
  tentukanStatusTrafo,
  renderStatusBadgeTrafo,
} from "./master-gardu.js";

export let measurementChart = null;
export let garduStatusChart = null;

// Tahun yang lagi dipilih di grafik (state kecil khusus dashboard)
let tahunChartAktif = new Date().getFullYear();

// ==========================================
// DASHBOARD
// ==========================================

function getPengukuranTerbaruGabungan() {
  const siang = pengukuranSiangList.map((item) => ({
    ...item,
    jenis: "siang",
  }));
  const malam = pengukuranMalamList.map((item) => ({
    ...item,
    jenis: "malam",
  }));

  return [...siang, ...malam]
    .sort((a, b) => {
      const kunciA = `${a.tanggal || ""} ${a.jam || ""}`;
      const kunciB = `${b.tanggal || ""} ${b.jam || ""}`;
      return kunciB.localeCompare(kunciA);
    })
    .slice(0, 5);
}

function hitungStatusPengukuran(item) {
  const garduInduk = cariGarduInduk(item.noGardu);
  const kapasitasKva = garduInduk ? Number(garduInduk.kapasitasKva) || 0 : 0;
  const iNom = hitungINomTrafo(kapasitasKva);

  const beban = item.bebanJurusan || { r: 0, s: 0, t: 0 };
  const iMax = hitungIMaxFasa(beban.r, beban.s, beban.t);
  const iMaxPersen = iNom > 0 ? (iMax / iNom) * 100 : 0;
  const unbalance = hitungUnbalancePersen(beban.r, beban.s, beban.t);

  return tentukanStatusTrafo(iMaxPersen, unbalance);
}

// ============================================================
// GRAFIK: hitung jumlah pengukuran per bulan dari data ASLI
// (gabungan pengukuranSiangList + pengukuranMalamList), bukan
// lagi angka karangan dari dataPerTahun. Otomatis mengikuti data
// yang beneran ada di database.
// ============================================================
function getPengukuranPerBulan(tahun) {
  const hitung = Array(12).fill(0);

  [...pengukuranSiangList, ...pengukuranMalamList].forEach((item) => {
    if (!item.tanggal) return;
    const [thn, bln] = item.tanggal.split("-");
    if (Number(thn) === Number(tahun)) {
      const idxBulan = Number(bln) - 1;
      if (idxBulan >= 0 && idxBulan < 12) hitung[idxBulan]++;
    }
  });

  return hitung;
}

// Daftar tahun yang muncul di dropdown filter - diambil dari tahun-tahun
// yang beneran ada datanya, plus tahun berjalan (biar dropdown tidak kosong
// kalau belum ada data sama sekali).
const TAHUN_STORAGE_KEY = "pln_daftar_tahun_dibuat"; // key sama persis kayak di laporan.js

function getDaftarTahunTersedia() {
  const tahunSet = new Set([new Date().getFullYear()]);

  [...pengukuranSiangList, ...pengukuranMalamList].forEach((item) => {
    if (item.tanggal) {
      const thn = Number(item.tanggal.split("-")[0]);
      if (thn) tahunSet.add(thn);
    }
  });
  try {
    const saved = JSON.parse(localStorage.getItem(TAHUN_STORAGE_KEY));
    if (Array.isArray(saved)) saved.forEach((t) => tahunSet.add(Number(t)));
  } catch (e) {}

  return Array.from(tahunSet).sort((a, b) => b - a);
}

// Format waktu relatif sederhana dari created_at ("2026-09-20T05:08:41.783Z")
// jadi jam:menit saja, biar konsisten sama tampilan lama.
function formatJamLog(createdAt) {
  if (!createdAt) return "";
  const d = new Date(createdAt);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

// Terjemahin kode aksi (TAMBAH/UBAH/HAPUS) jadi kalimat yang enak dibaca
function formatDetailLog(log) {
  return log.detail || `${log.aksi} data ${log.modul}`;
}

// ============================================================
// HALAMAN UTAMA DASHBOARD
// ============================================================
export function renderDashboard() {
  const total = garduList.length;
  const normal = garduList.filter((g) => g.status === "Normal").length;
  const bermasalah = garduList.filter((g) => g.status === "Bermasalah").length;
  const belumDiukur = garduList.filter(
    (g) => g.status === "Belum Diukur",
  ).length;

  const gardusBermasalah = garduList.filter((g) => g.status === "Bermasalah");
  const prioritasGardu = gardusBermasalah.length
    ? gardusBermasalah[0].noGardu
    : null;

  const totalInspeksi = pengukuranSiangList.length + pengukuranMalamList.length;
  const pengukuranTerbaru = getPengukuranTerbaruGabungan();

  // Riwayat Aktivitas Terbaru - sekarang dari Activity Log asli (Fase 5),
  // bukan data karangan lagi. Kalau kosong (misal role Petugas, atau
  // memang belum ada aktivitas), tampilkan pesan yang jelas.
  const aktivitasTerbaru = [...activityLogList].slice(0, 5);

  const daftarTahun = getDaftarTahunTersedia();
  const dataBulanIni = getPengukuranPerBulan(tahunChartAktif);
  const rataRataAwal = Math.round(dataBulanIni.reduce((a, b) => a + b, 0) / 12);

  return `
    <div class="space-y-6">
      ${
        bermasalah > 0
          ? `
        <div class="p-4 rounded-2xl bg-gradient-to-r from-red-600 to-amber-600 text-white shadow-lg flex items-center justify-between">
          <div class="flex items-center gap-3">
            <i data-lucide="alert-triangle" class="w-6 h-6 text-yellow-300"></i>
            <div>
              <h3 class="font-bold text-base">Peringatan: ${bermasalah} Gardu Overload!</h3>
              <p class="text-xs text-red-100">Beban trafo atau suhu melebihi batas aman PLN (80%-100%+).</p>
            </div>
          </div>
          <button onclick="setActiveTab('laporan')" class="px-4 py-2 bg-white text-red-700 text-xs font-bold rounded-xl shadow-md">Tinjau Laporan &rarr;</button>
        </div>
      `
          : ""
      }

      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border-l-4 border-sky-500">
          <p class="text-xs text-slate-500">Total Gardu</p>
          <p class="text-2xl font-black">${total}</p>
        </div>
        <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border-l-4 border-emerald-500">
          <p class="text-xs text-slate-500">Gardu Normal</p>
          <p class="text-2xl font-black text-emerald-600">${normal}</p>
        </div>
        <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border-l-4 border-red-500">
          <p class="text-xs text-slate-500">Gardu Bermasalah</p>
          <p class="text-2xl font-black text-red-600">${bermasalah}</p>
        </div>
        <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border-l-4 border-indigo-500">
          <p class="text-xs text-slate-500">Total Inspeksi</p>
          <p class="text-2xl font-black">${totalInspeksi}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <div class="lg:col-span-2 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <div class="flex justify-between items-center mb-4">
            <div>
              <h3 class="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <i data-lucide="trending-up" class="w-4 h-4 text-sky-500"></i>
                Grafik Jumlah Pengukuran per Bulan (<span id="selected-year">${tahunChartAktif}</span>)
              </h3>
              <p class="text-xs text-slate-400">Tren pemeriksaan kondisi beban trafo dan kubikel</p>
            </div>
            <select id="year-filter" onchange="updateChartYear(this.value)" class="text-xs border-none rounded-lg p-1.5 bg-slate-50 dark:bg-slate-700 text-sky-600 font-medium focus:ring-2 focus:ring-sky-500 cursor-pointer">
              ${daftarTahun
                .map(
                  (t) =>
                    `<option value="${t}" ${t === tahunChartAktif ? "selected" : ""}>Tahun ${t}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="relative" style="height: 220px; max-height: 220px;">
            <canvas id="measurementChart" style="width: 100%; height: 100%; max-height: 220px;"></canvas>
          </div>
          <div class="flex justify-between items-center mt-4 pt-4 border-t border-slate-100 dark:border-slate-700 text-xs">
            <span class="text-slate-500 dark:text-slate-400">Rata-rata: <strong id="avg-measurement" class="text-slate-800 dark:text-white">${rataRataAwal}</strong> Pengukuran/Bulan</span>
          </div>
        </div>

        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div>
            <h3 class="font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <i data-lucide="pie-chart" class="w-4 h-4 text-sky-500"></i> Persentase Kondisi Gardu
            </h3>
            <p class="text-xs text-slate-400 mb-4">Distribusi kesehatan aset trafo & kubikel</p>

            <div class="relative flex justify-center items-center" style="height: 180px;">
              <canvas id="garduStatusChart" style="max-height: 180px;"></canvas>
              <div class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span class="text-xl font-black text-slate-800 dark:text-white">${total}</span>
                <span class="text-[10px] text-slate-400">Total Gardu</span>
              </div>
            </div>

            <div class="flex flex-wrap justify-center gap-x-4 gap-y-2 mt-4">
              <div class="flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span>
                <span class="text-[11px] text-slate-600 dark:text-slate-300">Normal (${normal})</span>
              </div>
              <div class="flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-sm bg-red-500"></span>
                <span class="text-[11px] text-slate-600 dark:text-slate-300">Bermasalah (${bermasalah})</span>
              </div>
              <div class="flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-sm bg-amber-500"></span>
                <span class="text-[11px] text-slate-600 dark:text-slate-300">Belum Diukur (${belumDiukur})</span>
              </div>
            </div>
          </div>

          ${
            prioritasGardu
              ? `
          <div class="mt-6 p-3.5 bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900 rounded-xl">
            <h4 class="text-xs font-bold text-sky-800 dark:text-sky-300 mb-1">Saran Pemeliharaan Lapangan:</h4>
            <p class="text-[11px] text-sky-700 dark:text-sky-400 leading-relaxed">Prioritaskan pelepasan / pemindahan beban pada ${prioritasGardu} dalam kurun 1x24 jam.</p>
          </div>
          `
              : ""
          }
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <div class="lg:col-span-2 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <div class="flex justify-between items-center mb-4">
            <h3 class="font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <i data-lucide="activity" class="w-4 h-4 text-sky-500"></i> Pengukuran Terbaru
            </h3>
            <a href="#" onclick="setActiveTab('input'); return false;" class="text-xs font-semibold text-sky-500 hover:underline">Lihat Semua &rarr;</a>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="bg-slate-50 dark:bg-slate-700/50 text-slate-400 font-semibold border-b border-slate-100 dark:border-slate-700">
                  <th class="p-3">Gardu</th>
                  <th class="p-3">Petugas</th>
                  <th class="p-3">TGL</th>
                  <th class="p-3">Beban Jurusan (A)</th>
                  <th class="p-3">Tegangan (V)</th>
                  <th class="p-3">Arus / NH Fuse (A)</th>
                  <th class="p-3">STATUS</th>
                  <th class="p-3 text-center">AKSI</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-700 text-slate-700 dark:text-slate-200">
                ${
                  pengukuranTerbaru.length
                    ? pengukuranTerbaru
                        .map((item) => {
                          const isSiang = item.jenis === "siang";
                          const status = hitungStatusPengukuran(item);
                          const beban = item.bebanJurusan || {
                            r: 0,
                            s: 0,
                            t: 0,
                            n: 0,
                          };
                          const fuse = item.nhFuse || { r: 0, s: 0, t: 0 };
                          const tegFasaFasa = isSiang
                            ? item.teganganFasaFasa
                            : item.antarFasa;
                          const tegFasaTanah = isSiang
                            ? item.teganganFasaTanah
                            : item.fasaTanah;
                          const jenisBadge = isSiang
                            ? `<span class="inline-block mt-0.5 px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 text-[9px] font-bold uppercase tracking-wide">Siang</span>`
                            : `<span class="inline-block mt-0.5 px-1.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 text-[9px] font-bold uppercase tracking-wide">Malam</span>`;
                          const aksiOnclick = isSiang
                            ? `openEditPengukuranSiangModal('${item.id}')`
                            : `openEditPengukuranMalamModal('${item.id}')`;

                          return `
                <tr>
                  <td class="p-3 whitespace-nowrap">
                    <div class="font-bold text-sky-600 dark:text-sky-400">${item.noGardu}</div>
                    ${jenisBadge}
                  </td>
                  <td class="p-3">${item.namaPetugas}</td>
                  <td class="p-3 text-slate-400 whitespace-nowrap">${item.tanggal}${item.jam ? ` &middot; ${item.jam}` : ""}</td>
                  <td class="p-3 whitespace-nowrap">
                    <div class="font-medium">R:${beban.r} S:${beban.s} T:${beban.t}</div>
                    <div class="text-[10px] text-slate-400">N:${beban.n ?? "-"}</div>
                  </td>
                  <td class="p-3 whitespace-nowrap">
                    <div class="font-medium">${tegFasaFasa ? `${tegFasaFasa.rs}/${tegFasaFasa.rt}/${tegFasaFasa.st}` : "-"}</div>
                    <div class="text-[10px] text-slate-400">${tegFasaTanah ? `${tegFasaTanah.rn}/${tegFasaTanah.sn}/${tegFasaTanah.tn}` : "-"}</div>
                  </td>
                  <td class="p-3 whitespace-nowrap">R:${fuse.r} S:${fuse.s} T:${fuse.t}</td>
                  <td class="p-3">${renderStatusBadgeTrafo(status)}</td>
                  <td class="p-3 text-center"><button onclick="${aksiOnclick}" class="px-3 py-1 bg-sky-50 dark:bg-slate-700 text-sky-600 dark:text-sky-300 rounded-md font-medium text-xs">Detail</button></td>
                </tr>
                `;
                        })
                        .join("")
                    : `<tr><td colspan="8" class="p-6 text-center text-slate-400 italic">Belum ada data pengukuran siang/malam.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <h3 class="font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-5">
            <i data-lucide="clock" class="w-4 h-4 text-sky-500"></i> Riwayat Aktivitas Terbaru
          </h3>

          ${
            aktivitasTerbaru.length
              ? `
          <div class="relative pl-4 border-l-2 border-sky-500 space-y-5">
            ${aktivitasTerbaru
              .map((log) => {
                return `
            <div>
              <div class="flex justify-between items-center">
                <h4 class="font-bold text-slate-800 dark:text-white text-xs">${log.user_name}</h4>
                <span class="text-[10px] text-slate-400">${formatJamLog(log.created_at)}</span>
              </div>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${formatDetailLog(log)}</p>
            </div>
            `;
              })
              .join("")}
          </div>
          `
              : `<p class="text-xs text-slate-400 italic">Belum ada aktivitas tercatat.</p>`
          }
        </div>

      </div>
    </div>
  `;
}

export function initMeasurementChart() {
  const canvas = document.getElementById("measurementChart");
  if (!canvas || typeof Chart === "undefined") return;

  const ctx = canvas.getContext("2d");

  const gradient = ctx.createLinearGradient(0, 0, 0, 250);
  gradient.addColorStop(0, "#27a8e1");
  gradient.addColorStop(1, "#27a8e1");

  if (measurementChart) {
    measurementChart.destroy();
  }

  measurementChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "Mei",
        "Jun",
        "Jul",
        "Agu",
        "Sep",
        "Okt",
        "Nov",
        "Des",
      ],
      datasets: [
        {
          label: "Jumlah Pengukuran",
          data: getPengukuranPerBulan(tahunChartAktif),
          backgroundColor: gradient,
          borderRadius: 6,
          categoryPercentage: 0.85,
          barPercentage: 0.95,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: "#27a8e1" },
        },
        y: {
          display: false,
          beginAtZero: true,
        },
      },
    },
  });
}

export function initGarduStatusChart() {
  const canvas = document.getElementById("garduStatusChart");
  if (!canvas || typeof Chart === "undefined") return;

  const ctx = canvas.getContext("2d");

  const normal = garduList.filter((g) => g.status === "Normal").length;
  const bermasalah = garduList.filter((g) => g.status === "Bermasalah").length;
  const belumDiukur = garduList.filter(
    (g) => g.status === "Belum Diukur",
  ).length;

  if (garduStatusChart) {
    garduStatusChart.destroy();
  }

  garduStatusChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Normal", "Bermasalah", "Belum Diukur"],
      datasets: [
        {
          data: [normal, bermasalah, belumDiukur],
          backgroundColor: ["#10b981", "#ef4444", "#f59e0b"],
          borderWidth: 0,
          hoverOffset: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "70%",
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => {
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const value = context.parsed;
              const pct = total ? Math.round((value / total) * 100) : 0;
              return `${context.label}: ${value} (${pct}%)`;
            },
          },
        },
      },
    },
  });
}

// Dipanggil dari dropdown tahun - sekarang menghitung ulang dari data asli,
// bukan lookup ke object dataPerTahun yang statis.
export function updateChartYear(tahun) {
  tahunChartAktif = Number(tahun);

  const selectedYearEl = document.getElementById("selected-year");
  if (selectedYearEl) {
    selectedYearEl.innerText = tahun;
  }

  const dataBaru = getPengukuranPerBulan(tahunChartAktif);

  if (measurementChart) {
    measurementChart.data.datasets[0].data = dataBaru;
    measurementChart.update();

    const avgEl = document.getElementById("avg-measurement");
    if (avgEl) {
      const total = dataBaru.reduce((a, b) => a + b, 0);
      avgEl.innerText = Math.round(total / 12);
    }
  }
}
