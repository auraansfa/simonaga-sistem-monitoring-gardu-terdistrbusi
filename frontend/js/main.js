// ==========================================
// MAIN APPLICATION CONTROLLER
// ==========================================

import { showToast, closeModal } from "./helpers.js";
import {
  renderDashboard,
  initMeasurementChart,
  initGarduStatusChart,
  updateChartYear,
} from "./dashboard.js";
import {
  renderInfoGardu,
  setInfoSubTab,
  handleSelectInfoGarduTrafo,
  openEditBebanGarduModal,
  resetBebanGardu,
  exportBebanGarduToCSV,
  printBebanGardu,
  handleSelectInfoGardu,
  printInfoGardu,
  openEditInfoGarduModal,
} from "./info-gardu.js";
import {
  renderInputForm,
  bindInputFormEvents,
  setMasterSubTab,
  handleGarduSearch,
  changeGarduPage,
  openEditGarduModal,
  deleteGardu,
  openAddGarduModal,
  confirmDeleteGardu,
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
} from "./master-gardu.js";
import {
  renderLaporan,
  setReportSubTab,
  handleReportSearch,
  handlePenyulangFilter,
  exportToCSV,
  tinjauLaporan,
} from "./laporan.js";

// ==========================================
// AUTH - role & user sekarang berasal dari LOGIN, bukan tombol manual
// ==========================================

function getLoggedInUser() {
  const raw = localStorage.getItem("user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function requireLogin() {
  const token = localStorage.getItem("token");
  const user = getLoggedInUser();
  if (!token || !user) {
    window.location.href = "index2login.html";
    return null;
  }
  return user;
}

export function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "index2login.html";
}

// Menu yang HANYA boleh diakses role tertentu (sesuai aturan role project ini)
const MENU_PERMISSIONS = {
  laporan: ["ADMIN", "SUPERVISOR"], // Rekap Pengukuran Gardu
  settings: ["ADMIN", "SUPERVISOR"],
};

function isAllowed(menuKey, role) {
  const allowedRoles = MENU_PERMISSIONS[menuKey];
  if (!allowedRoles) return true; // menu tanpa batasan = semua boleh
  return allowedRoles.includes(role);
}

// Global UI State
export let activeTab = "dashboard";
export let currentUser = null;
export let userRole = "PETUGAS"; // default paling terbatas, ditimpa setelah login dicek
export let isDarkMode = false;
export let isSidebarOpen = true;

// DOM Elements Initialization
import {
  getGardu,
  getKubikel,
  getPengukuran,
  getPengukuranSiang,
  getPengukuranMalam,
  getActivityLog,
  refreshActivityLog,
} from "./api.js";
import {
  garduList,
  kubikelList,
  pengukuranList,
  pengukuranSiangList,
  pengukuranMalamList,
  activityLogList,
} from "./data.js";

document.addEventListener("DOMContentLoaded", async () => {
  const user = requireLogin();
  if (!user) return; // sudah diarahkan ke halaman login

  currentUser = user;
  userRole = user.role; // ADMIN / SUPERVISOR / PETUGAS - dari token asli, bukan tombol

  initEvents();
  updateRoleUI();
  applyMenuPermissions();

  try {
    const freshGardu = await getGardu();
    garduList.length = 0;
    garduList.push(...freshGardu);
  } catch (err) {
    showToast("Gagal memuat data gardu dari server: " + err.message, "error");
  }

  try {
    const freshKubikel = await getKubikel();
    kubikelList.length = 0;
    kubikelList.push(...freshKubikel);
  } catch (err) {
    showToast("Gagal memuat data kubikel dari server: " + err.message, "error");
  }

  try {
    const freshPengukuran = await getPengukuran();
    pengukuranList.length = 0;
    pengukuranList.push(...freshPengukuran);
  } catch (err) {
    showToast(
      "Gagal memuat data pengukuran dari server: " + err.message,
      "error",
    );
  }

  try {
    const freshSiang = await getPengukuranSiang();
    pengukuranSiangList.length = 0;
    pengukuranSiangList.push(...freshSiang);
  } catch (err) {
    showToast(
      "Gagal memuat data pengukuran siang dari server: " + err.message,
      "error",
    );
  }

  try {
    const freshMalam = await getPengukuranMalam();
    pengukuranMalamList.length = 0;
    pengukuranMalamList.push(...freshMalam);
  } catch (err) {
    showToast(
      "Gagal memuat data pengukuran malam dari server: " + err.message,
      "error",
    );
  }

  // Activity Log cuma bisa diakses ADMIN & SUPERVISOR - Petugas dilewatin,
  // biar tidak muncul error 403 di layar
  if (userRole === "ADMIN" || userRole === "SUPERVISOR") {
    try {
      const freshLog = await getActivityLog(5);
      activityLogList.length = 0;
      activityLogList.push(...freshLog);
    } catch (err) {
      // Gagal ambil log tidak perlu bikin toast error - bukan data krusial
      console.error("Gagal memuat activity log:", err.message);
    }
  }

  render();
});

export function initEvents() {
  // Navigation Tabs
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const navBtn = e.target.closest(".nav-btn");
      if (navBtn) {
        const tab = navBtn.getAttribute("data-tab");
        if (tab) {
          if (!isAllowed(tab, userRole)) {
            showToast("Kamu tidak punya izin untuk membuka menu ini", "error");
            return;
          }
          setActiveTab(tab);
        }
      }
    });
  });

  // Logout button
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", logout);
  }

  // Settings button - hanya ADMIN & SUPERVISOR
  const settingsBtn = document.getElementById("settings-nav-btn");
  if (settingsBtn) {
    settingsBtn.addEventListener("click", () => {
      if (!isAllowed("settings", userRole)) {
        showToast("Kamu tidak punya izin membuka Settings", "error");
        return;
      }
      window.location.href = "index3setting.html";
    });
  }

  // Dark Mode Toggle
  const darkBtn = document.getElementById("toggle-dark-btn");
  if (darkBtn) {
    darkBtn.addEventListener("click", () => {
      isDarkMode = !isDarkMode;
      document.documentElement.classList.toggle("dark", isDarkMode);
    });
  }

  // Sidebar Toggle
  const sidebarBtn = document.getElementById("toggle-sidebar-btn");
  if (sidebarBtn) {
    sidebarBtn.addEventListener("click", () => {
      isSidebarOpen = !isSidebarOpen;
      const sidebar = document.getElementById("sidebar");
      if (sidebar) {
        if (isSidebarOpen) {
          sidebar.classList.remove("w-20");
          sidebar.classList.add("w-64");
          document
            .querySelectorAll(".sidebar-text")
            .forEach((el) => el.classList.remove("hidden"));
        } else {
          sidebar.classList.remove("w-64");
          sidebar.classList.add("w-20");
          document
            .querySelectorAll(".sidebar-text")
            .forEach((el) => el.classList.add("hidden"));
        }
      }
    });
  }
}

export function setActiveTab(tab) {
  activeTab = tab;

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    const isCurrent = btn.getAttribute("data-tab") === tab;
    if (isCurrent) {
      btn.className =
        "nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all bg-gradient-to-r from-sky-600 to-sky-700 text-white shadow-md";
    } else {
      btn.className =
        "nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-sky-200/80 hover:bg-sky-900/60 hover:text-white transition-all";
    }
  });

  render();
}

// Sembunyiin menu yang nggak boleh diakses role yang lagi login
function applyMenuPermissions() {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    const tab = btn.getAttribute("data-tab");
    if (tab && !isAllowed(tab, userRole)) {
      btn.classList.add("hidden");
    }
  });

  const settingsBtn = document.getElementById("settings-nav-btn");
  if (settingsBtn && !isAllowed("settings", userRole)) {
    settingsBtn.classList.add("hidden");
  }
}

export function updateRoleUI() {
  const nameEl = document.getElementById("user-name-display");
  if (nameEl) nameEl.innerText = currentUser?.username || "Profil";

  const badgeEl = document.getElementById("user-role-badge");
  if (badgeEl) badgeEl.innerText = `${userRole} PLN`;

  const avatarEl = document.getElementById("user-avatar");
  if (avatarEl) {
    avatarEl.innerText = (currentUser?.username || "?").charAt(0).toUpperCase();
  }
}

// Gambar isi Dashboard + inisialisasi grafiknya
function drawDashboard(mainContent) {
  mainContent.innerHTML = renderDashboard();

  setTimeout(() => {
    initMeasurementChart();
    initGarduStatusChart();
  }, 50);
}

// Main Render Switcher
export function render() {
  const mainContent = document.getElementById("main-content");
  const pageTitle = document.getElementById("page-title");
  if (!mainContent || !pageTitle) return;

  // Kalau lagi buka tab yang ternyata nggak diizinkan (misal role berubah), tolak render
  if (!isAllowed(activeTab, userRole)) {
    mainContent.innerHTML = `<div class="p-8 text-center text-red-500">Kamu tidak punya izin mengakses halaman ini.</div>`;
    return;
  }

  if (activeTab === "dashboard") {
    pageTitle.innerHTML = `<i data-lucide="home" class="w-5 h-5 text-sky-600"></i><span>Dashboard Monitoring Gardu</span>`;
    drawDashboard(mainContent);

    // Setiap Dashboard dibuka, ambil ulang Activity Log dari server.
    // Kalau isinya berubah (ada aktivitas baru), gambar ulang Dashboard.
    refreshActivityLog().then((berubah) => {
      if (berubah && activeTab === "dashboard") {
        const el = document.getElementById("main-content");
        if (el) {
          drawDashboard(el);
          if (window.lucide) window.lucide.createIcons();
        }
      }
    });
  } else if (activeTab === "master") {
    pageTitle.innerHTML = `<i data-lucide="grid" class="w-5 h-5 text-sky-600"></i><span>Info Gardu</span>`;
    mainContent.innerHTML = renderInfoGardu();
  } else if (activeTab === "input") {
    pageTitle.innerHTML = `<i data-lucide="database" class="w-5 h-5 text-sky-600"></i><span>Master Gardu</span>`;
    mainContent.innerHTML = renderInputForm();
    bindInputFormEvents();
  } else if (activeTab === "laporan") {
    pageTitle.innerHTML = `<i data-lucide="file-text" class="w-5 h-5 text-sky-600"></i><span>Rekap Pengukuran Gardu</span>`;
    mainContent.innerHTML = renderLaporan();
  } else {
    mainContent.innerHTML = `<div class="p-8 text-center text-slate-500">Halaman (${activeTab.toUpperCase()}) Siap Digunakan.</div>`;
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// Assign key callbacks/modules to the global window scope
window.setActiveTab = setActiveTab;
window.updateRoleUI = updateRoleUI;
window.showToast = showToast;
window.closeModal = closeModal;
window.render = render;
window.logout = logout;

// Dashboard
window.updateChartYear = updateChartYear;

// Info Gardu
window.setInfoSubTab = setInfoSubTab;
window.handleSelectInfoGarduTrafo = handleSelectInfoGarduTrafo;
window.openEditBebanGarduModal = openEditBebanGarduModal;
window.resetBebanGardu = resetBebanGardu;
window.exportBebanGarduToCSV = exportBebanGarduToCSV;
window.printBebanGardu = printBebanGardu;
window.handleSelectInfoGardu = handleSelectInfoGardu;
window.printInfoGardu = printInfoGardu;
window.openEditInfoGarduModal = openEditInfoGarduModal;

// Master Gardu
window.setMasterSubTab = setMasterSubTab;
window.handleGarduSearch = handleGarduSearch;
window.changeGarduPage = changeGarduPage;
window.openEditGarduModal = openEditGarduModal;
window.deleteGardu = deleteGardu;
window.openAddGarduModal = openAddGarduModal;
window.confirmDeleteGardu = confirmDeleteGardu;

// Master Gardu — Pengukuran Beban Siang
window.handleSiangSearch = handleSiangSearch;
window.changeSiangPage = changeSiangPage;
window.openAddPengukuranSiangModal = openAddPengukuranSiangModal;
window.openEditPengukuranSiangModal = openEditPengukuranSiangModal;
window.deletePengukuranSiang = deletePengukuranSiang;
window.confirmDeletePengukuranSiang = confirmDeletePengukuranSiang;

// Pengukuran Beban Malam
window.handleMalamSearch = handleMalamSearch;
window.changeMalamPage = changeMalamPage;
window.openAddPengukuranMalamModal = openAddPengukuranMalamModal;
window.openEditPengukuranMalamModal = openEditPengukuranMalamModal;
window.deletePengukuranMalam = deletePengukuranMalam;
window.confirmDeletePengukuranMalam = confirmDeletePengukuranMalam;

// Laporan
window.setReportSubTab = setReportSubTab;
window.handleReportSearch = handleReportSearch;
window.handlePenyulangFilter = handlePenyulangFilter;
window.exportToCSV = exportToCSV;
window.tinjauLaporan = tinjauLaporan;
