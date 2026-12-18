import React, { useState, useEffect } from "react";

export interface TrafoData {
  id: string;
  gardu: string;
  ulp: string;
  penyulang: string;
  daya: number; // in kVA
  inom: number; // in Ampere
  merek: string;
  noSeri: string;
  type: string;
  tahunPembuatan: number;
  konstruksi: string;
  jumlahJurusan: string;
  alamat: string;
  tanggalPasang: string; // YYYY-MM-DD
  tanggalUkurSiang: string; // YYYY-MM-DD
  tanggalUkurMalam: string; // YYYY-MM-DD
  // Metric pendukung tambahan untuk dashboard PLN
  bebanSiangPercent?: number;
  bebanMalamPercent?: number;
  statusOperasi?: "NORMAL" | "WASPADA" | "CRITICAL";
  catatanPetugas?: string;
}

export interface FormErrors {
  [key: string]: string;
}

// Service backend yang siap dihubungkan ke REST API / Axios Anda
export const trafoService = {
  // Simulasi fetch detail trafo berdasarkan ID atau Kode Gardu
  async getTrafoById(id: string): Promise<TrafoData> {
    // Jika nanti API Backend siap, ganti dengan:
    // const response = await axios.get(`/api/v1/trafo/${id}`);
    // return response.data;

    return new Promise((resolve) => {
      setTimeout(() => {
        const stored = localStorage.getItem(`trafo_${id}`);
        if (stored) {
          resolve(JSON.parse(stored));
        } else {
          // Data Default Referensi User
          const defaultData: TrafoData = {
            id: "KLO",
            gardu: "KLO",
            ulp: "LEUWILIANG",
            penyulang: "REAL MADRID",
            daya: 200,
            inom: 288.68,
            merek: "MASTER GREEN",
            noSeri: "212003025",
            type: "OD",
            tahunPembuatan: 2021,
            konstruksi: "CANTOL",
            jumlahJurusan: "2 JURUSAN",
            alamat:
              "Jl. Raya Leuwiliang No. 45, District Leuwiliang, Kab. Bogor",
            tanggalPasang: "1900-01-00", // Sesuai format 00 Januari 1900
            tanggalUkurSiang: "2026-03-26",
            tanggalUkurMalam: "2026-01-30",
            bebanSiangPercent: 68,
            bebanMalamPercent: 82,
            statusOperasi: "NORMAL",
            catatanPetugas:
              "Pengukuran rutin semesteran. Kondisi fisik trafo & minyak trafo baik.",
          };
          resolve(defaultData);
        }
      }, 300);
    });
  },

  // Simulasi update data trafo
  async updateTrafo(
    id: string,
    data: TrafoData,
  ): Promise<{ success: boolean; message: string }> {
    return new Promise((resolve) => {
      setTimeout(() => {
        localStorage.setItem(`trafo_${id}`, JSON.stringify(data));
        // Ganti dengan call API sesungguhnya:
        // await axios.put(`/api/v1/trafo/${id}`, data);
        resolve({
          success: true,
          message: "Data Trafo berhasil disimpan ke database!",
        });
      }, 500);
    });
  },

  // Daftar sampel Gardu untuk switcher
  async getGarduList(): Promise<{ id: string; name: string; ulp: string }[]> {
    return [
      { id: "KLO", name: "GARDU KLO", ulp: "LEUWILIANG" },
      { id: "LWL-012", name: "GARDU LWL-012", ulp: "LEUWILIANG" },
      { id: "CBA-004", name: "GARDU CBA-004", ulp: "CIAMPEA" },
      { id: "BGR-105", name: "GARDU BGR-105", ulp: "BOGOR KOTA" },
    ];
  },
};

const formatDateIndonesian = (dateString: string): string => {
  if (
    !dateString ||
    dateString === "00 Januari 1900" ||
    dateString.startsWith("1900-01-00")
  ) {
    return "00 Januari 1900";
  }
  try {
    const parts = dateString.split("-");
    if (parts.length === 3) {
      const year = parts[0];
      const monthIdx = parseInt(parts[1], 10) - 1;
      const day = parts[2];
      const months = [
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
      if (monthIdx >= 0 && monthIdx < 12) {
        return `${day} ${months[monthIdx]} ${year}`;
      }
    }
    return dateString;
  } catch (e) {
    return dateString;
  }
};

const formatNumberId = (val: number, decimals: number = 2): string => {
  if (isNaN(val)) return "0";
  return val.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

export default function DataTrafo() {
  // State Management
  const [selectedId, setSelectedId] = useState<string>("KLO");
  const [garduList, setGarduList] = useState<
    { id: string; name: string; ulp: string }[]
  >([]);
  const [trafo, setTrafo] = useState<TrafoData | null>(null);
  const [formData, setFormData] = useState<TrafoData | null>(null);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);

  // Load Initial Data
  useEffect(() => {
    loadGarduList();
    fetchTrafoData(selectedId);
  }, [selectedId]);

  const loadGarduList = async () => {
    const list = await trafoService.getGarduList();
    setGarduList(list);
  };

  const fetchTrafoData = async (id: string) => {
    setIsLoading(true);
    try {
      const data = await trafoService.getTrafoById(id);
      setTrafo(data);
      setFormData(data);
      setIsEditing(false);
      setErrors({});
    } catch (err) {
      showNotification("error", "Gagal mengambil data trafo dari server.");
    } finally {
      setIsLoading(false);
    }
  };

  const showNotification = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const validateForm = (): boolean => {
    if (!formData) return false;
    const newErrors: FormErrors = {};

    if (!formData.gardu.trim())
      newErrors.gardu = "Nama Gardu tidak boleh kosong";
    if (!formData.ulp.trim()) newErrors.ulp = "ULP wajib diisi";
    if (!formData.penyulang.trim())
      newErrors.penyulang = "Penyulang wajib diisi";

    if (!formData.daya || formData.daya <= 0) {
      newErrors.daya = "Daya harus lebih besar dari 0 kVA";
    }

    if (!formData.inom || formData.inom <= 0) {
      newErrors.inom = "Inom (Arus Nominal) harus valid";
    }

    if (!formData.merek.trim()) newErrors.merek = "Merek Trafo wajib diisi";
    if (!formData.noSeri.trim()) newErrors.noSeri = "No Seri Trafo wajib diisi";
    if (!formData.tahunPembuatan || formData.tahunPembuatan < 1950) {
      newErrors.tahunPembuatan = "Tahun pembuatan tidak valid";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof TrafoData, value: any) => {
    if (!formData) return;

    let updated = { ...formData, [field]: value };

    // Otomatis hitung Inom jika Daya berubah (Formula 3 Phase: Inom = Daya / (sqrt(3) * 0.4 kV))
    if (field === "daya" && typeof value === "number" && value > 0) {
      const calculatedInom = value / (Math.sqrt(3) * 0.4);
      updated.inom = parseFloat(calculatedInom.toFixed(2));
    }

    setFormData(updated);

    // Clear error label when user edits field
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleSave = async () => {
    if (!validateForm() || !formData) return;

    setIsSaving(true);
    try {
      const result = await trafoService.updateTrafo(formData.id, formData);
      if (result.success) {
        setTrafo(formData);
        setIsEditing(false);
        showNotification("success", "Perubahan Data Trafo berhasil disimpan!");
      }
    } catch (err) {
      showNotification("error", "Gagal menyimpan perubahan ke database.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData(trafo);
    setIsEditing(false);
    setErrors({});
  };

  const handleBack = () => {
    // Navigasi kembali ke daftar gardu / dashboard
    if (window.history.length > 1) {
      window.history.back();
    } else {
      alert("Kembali ke Halaman Utama Dashboard PLN");
    }
  };

  if (isLoading || !trafo || !formData) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-amber-400 rounded-full animate-spin mb-4"></div>
        <p className="text-slate-600 font-medium animate-pulse">
          Memuat Data Trafo PLN...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800 pb-16">
      {}
      <header className="bg-gradient-to-r from-sky-900 via-blue-900 to-sky-800 text-white shadow-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo Brand PLN */}
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-yellow-400 rounded-md flex items-center justify-center shadow-lg transform -rotate-3">
                <svg
                  className="w-6 h-6 text-blue-900"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M13 2L3 14h7v8l10-12h-7V2z" />
                </svg>
              </div>
              <div>
                <h1 className="font-extrabold tracking-wider text-lg leading-none text-white">
                  PT PLN{" "}
                  <span className="text-yellow-400 font-bold">(PERSERO)</span>
                </h1>
                <p className="text-xs text-sky-200 tracking-wider uppercase mt-0.5">
                  Sistem Informasi Distribusi & Aset Gardu
                </p>
              </div>
            </div>

            {/* Trafo Quick Select & Actions */}
            <div className="flex items-center space-x-3">
              <div className="hidden sm:flex items-center bg-blue-950/60 backdrop-blur border border-sky-700/50 rounded-lg px-3 py-1.5 text-xs text-sky-100">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping mr-2"></span>
                <span>Sistem Online</span>
              </div>

              {/* Selector Gardu */}
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                disabled={isEditing}
                className="bg-blue-950 text-sky-100 text-xs font-semibold rounded-lg border border-sky-700 focus:ring-2 focus:ring-yellow-400 focus:outline-none px-3 py-1.5 cursor-pointer disabled:opacity-50"
              >
                {garduList.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.ulp})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      {}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 transition-all transform translate-y-0 duration-300">
          <div
            className={`flex items-center space-x-3 px-4 py-3 rounded-xl shadow-2xl border text-sm font-medium ${
              toast.type === "success"
                ? "bg-emerald-900 text-emerald-100 border-emerald-600"
                : "bg-rose-900 text-rose-100 border-rose-600"
            }`}
          >
            {toast.type === "success" ? (
              <svg
                className="w-5 h-5 text-emerald-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            ) : (
              <svg
                className="w-5 h-5 text-rose-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Breadcrumb & Navigation Top Bar */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-medium text-slate-500 mb-1">
              <span>Aset Distribusi</span>
              <span>/</span>
              <span>Gardu Distribusi</span>
              <span>/</span>
              <span className="text-blue-700 font-semibold">
                Data Trafo {trafo.gardu}
              </span>
            </div>
            <div className="flex items-center space-x-3">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                DATA TRAFO{" "}
                <span className="text-blue-700">[{trafo.gardu}]</span>
              </h2>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                {trafo.statusOperasi || "NORMAL"}
              </span>
            </div>
          </div>

          {/* Action Button Bar */}
          <div className="flex items-center flex-wrap gap-2">
            <button
              onClick={handleBack}
              disabled={isEditing}
              className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-bold bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 transition shadow-sm active:scale-95 disabled:opacity-50"
            >
              <svg
                className="w-4 h-4 mr-1.5 text-slate-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              Kembali
            </button>

            <button
              onClick={() => setShowPrintModal(true)}
              className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-800 text-white hover:bg-slate-900 transition shadow-sm active:scale-95"
            >
              <svg
                className="w-4 h-4 mr-1.5 text-yellow-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 000-4h-6a2 2 0 000 4zm3-13V4a2 2 0 00-2-2H9a2 2 0 00-2 2v3m12 0H5"
                />
              </svg>
              Cetak PDF
            </button>

            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center px-4 py-2 rounded-lg text-xs font-bold bg-blue-700 text-white hover:bg-blue-800 shadow-md hover:shadow-lg transition active:scale-95"
              >
                <svg
                  className="w-4 h-4 mr-1.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                Edit Data
              </button>
            ) : (
              <>
                <button
                  onClick={handleCancel}
                  disabled={isSaving}
                  className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-bold bg-white text-rose-700 border border-rose-300 hover:bg-rose-50 transition active:scale-95 disabled:opacity-50"
                >
                  <svg
                    className="w-4 h-4 mr-1.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                  Batal
                </button>

                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="inline-flex items-center px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-md transition active:scale-95 disabled:opacity-50"
                >
                  {isSaving ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-4 h-4 mr-1.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      Simpan Perubahan
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-lg">
              ⚡
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Kapasitas Daya
              </p>
              <p className="text-xl font-extrabold text-slate-900">
                {trafo.daya}{" "}
                <span className="text-xs font-medium text-slate-500">kVA</span>
              </p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-lg">
              🔌
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Arus Nominal (Inom)
              </p>
              <p className="text-xl font-extrabold text-slate-900">
                {formatNumberId(trafo.inom)}{" "}
                <span className="text-xs font-medium text-slate-500">A</span>
              </p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold text-lg">
              🏭
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Merek & Seri
              </p>
              <p className="text-sm font-extrabold text-slate-900 truncate max-w-[130px]">
                {trafo.merek}
              </p>
              <p className="text-[10px] text-slate-400 font-mono">
                S/N: {trafo.noSeri}
              </p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-lg">
              🏗️
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Konstruksi
              </p>
              <p className="text-sm font-extrabold text-slate-900">
                {trafo.konstruksi}
              </p>
              <p className="text-[10px] text-slate-500">
                {trafo.jumlahJurusan}
              </p>
            </div>
          </div>
        </div>

        {}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left / Main Section: INFORMASI GARDU (2 Columns wide on desktop) */}
          <div className="lg:col-span-2 space-y-6">
            {/* CARD 1: INFORMASI GARDU */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                  <h3 className="font-extrabold text-base tracking-wide uppercase">
                    Informasi Gardu
                  </h3>
                </div>
                {isEditing && (
                  <span className="text-[11px] font-semibold bg-amber-500 text-slate-950 px-2 py-0.5 rounded">
                    MODE EDITING AKTIF
                  </span>
                )}
              </div>

              <div className="p-6">
                {!isEditing ? (
                  <div className="divide-y divide-slate-100 text-sm">
                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <span className="font-semibold text-slate-500 uppercase text-xs tracking-wider">
                        GARDU
                      </span>
                      <span className="sm:col-span-2 font-bold text-slate-900 font-mono text-base">
                        {trafo.gardu}
                      </span>
                    </div>

                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <span className="font-semibold text-slate-500 uppercase text-xs tracking-wider">
                        ULP
                      </span>
                      <span className="sm:col-span-2 font-semibold text-blue-900">
                        {trafo.ulp}
                      </span>
                    </div>

                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <span className="font-semibold text-slate-500 uppercase text-xs tracking-wider">
                        PENYULANG
                      </span>
                      <span className="sm:col-span-2 font-semibold text-slate-800">
                        {trafo.penyulang}
                      </span>
                    </div>

                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2 bg-blue-50/50 -mx-6 px-6">
                      <span className="font-semibold text-slate-600 uppercase text-xs tracking-wider">
                        DAYA
                      </span>
                      <span className="sm:col-span-2 font-extrabold text-blue-950">
                        {trafo.daya} KVA
                      </span>
                    </div>

                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2 bg-amber-50/50 -mx-6 px-6">
                      <span className="font-semibold text-slate-600 uppercase text-xs tracking-wider">
                        INOM
                      </span>
                      <span className="sm:col-span-2 font-extrabold text-amber-950">
                        {formatNumberId(trafo.inom)} A
                      </span>
                    </div>

                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <span className="font-semibold text-slate-500 uppercase text-xs tracking-wider">
                        MEREK
                      </span>
                      <span className="sm:col-span-2 font-medium text-slate-900">
                        {trafo.merek}
                      </span>
                    </div>

                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <span className="font-semibold text-slate-500 uppercase text-xs tracking-wider">
                        NO SERI
                      </span>
                      <span className="sm:col-span-2 font-mono text-slate-800">
                        {trafo.noSeri}
                      </span>
                    </div>

                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <span className="font-semibold text-slate-500 uppercase text-xs tracking-wider">
                        TYPE
                      </span>
                      <span className="sm:col-span-2 font-medium text-slate-800">
                        {trafo.type}
                      </span>
                    </div>

                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <span className="font-semibold text-slate-500 uppercase text-xs tracking-wider">
                        TAHUN PEMBUATAN
                      </span>
                      <span className="sm:col-span-2 font-medium text-slate-800">
                        {trafo.tahunPembuatan}
                      </span>
                    </div>

                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <span className="font-semibold text-slate-500 uppercase text-xs tracking-wider">
                        KONSTRUKSI
                      </span>
                      <span className="sm:col-span-2 font-medium text-slate-800">
                        {trafo.konstruksi}
                      </span>
                    </div>

                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <span className="font-semibold text-slate-500 uppercase text-xs tracking-wider">
                        JUMLAH JURUSAN
                      </span>
                      <span className="sm:col-span-2 font-medium text-slate-800">
                        {trafo.jumlahJurusan}
                      </span>
                    </div>

                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <span className="font-semibold text-slate-500 uppercase text-xs tracking-wider">
                        ALAMAT
                      </span>
                      <span className="sm:col-span-2 font-medium text-slate-800 leading-relaxed">
                        {trafo.alamat || "0"}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    {/* GARDU */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        GARDU <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.gardu}
                        onChange={(e) =>
                          handleInputChange("gardu", e.target.value)
                        }
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none font-bold ${
                          errors.gardu
                            ? "border-rose-500 bg-rose-50"
                            : "border-slate-300"
                        }`}
                        placeholder="Contoh: KLO"
                      />
                      {errors.gardu && (
                        <p className="text-xs text-rose-600 mt-1">
                          {errors.gardu}
                        </p>
                      )}
                    </div>

                    {/* ULP */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        ULP <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.ulp}
                        onChange={(e) =>
                          handleInputChange("ulp", e.target.value)
                        }
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none ${
                          errors.ulp
                            ? "border-rose-500 bg-rose-50"
                            : "border-slate-300"
                        }`}
                        placeholder="Contoh: LEUWILIANG"
                      />
                      {errors.ulp && (
                        <p className="text-xs text-rose-600 mt-1">
                          {errors.ulp}
                        </p>
                      )}
                    </div>

                    {/* PENYULANG */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        PENYULANG <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.penyulang}
                        onChange={(e) =>
                          handleInputChange("penyulang", e.target.value)
                        }
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none ${
                          errors.penyulang
                            ? "border-rose-500 bg-rose-50"
                            : "border-slate-300"
                        }`}
                        placeholder="Contoh: REAL MADRID"
                      />
                      {errors.penyulang && (
                        <p className="text-xs text-rose-600 mt-1">
                          {errors.penyulang}
                        </p>
                      )}
                    </div>

                    {/* DAYA */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        DAYA (KVA) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        value={formData.daya}
                        onChange={(e) =>
                          handleInputChange(
                            "daya",
                            parseFloat(e.target.value) || 0,
                          )
                        }
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none font-bold text-blue-900 ${
                          errors.daya
                            ? "border-rose-500 bg-rose-50"
                            : "border-slate-300"
                        }`}
                        placeholder="200"
                      />
                      {errors.daya && (
                        <p className="text-xs text-rose-600 mt-1">
                          {errors.daya}
                        </p>
                      )}
                    </div>

                    {/* INOM */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-xs font-bold text-slate-700 uppercase">
                          INOM (AMPERE) <span className="text-rose-500">*</span>
                        </label>
                        <span className="text-[10px] text-slate-400 font-normal">
                          Auto-calculated
                        </span>
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        value={formData.inom}
                        onChange={(e) =>
                          handleInputChange(
                            "inom",
                            parseFloat(e.target.value) || 0,
                          )
                        }
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none font-bold text-amber-900 ${
                          errors.inom
                            ? "border-rose-500 bg-rose-50"
                            : "border-slate-300"
                        }`}
                        placeholder="288.68"
                      />
                      {errors.inom && (
                        <p className="text-xs text-rose-600 mt-1">
                          {errors.inom}
                        </p>
                      )}
                    </div>

                    {/* MEREK */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        MEREK <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.merek}
                        onChange={(e) =>
                          handleInputChange("merek", e.target.value)
                        }
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none ${
                          errors.merek
                            ? "border-rose-500 bg-rose-50"
                            : "border-slate-300"
                        }`}
                        placeholder="MASTER GREEN"
                      />
                      {errors.merek && (
                        <p className="text-xs text-rose-600 mt-1">
                          {errors.merek}
                        </p>
                      )}
                    </div>

                    {/* NO SERI */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        NO SERI <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.noSeri}
                        onChange={(e) =>
                          handleInputChange("noSeri", e.target.value)
                        }
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none font-mono ${
                          errors.noSeri
                            ? "border-rose-500 bg-rose-50"
                            : "border-slate-300"
                        }`}
                        placeholder="212003025"
                      />
                      {errors.noSeri && (
                        <p className="text-xs text-rose-600 mt-1">
                          {errors.noSeri}
                        </p>
                      )}
                    </div>

                    {/* TYPE */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        TYPE
                      </label>
                      <input
                        type="text"
                        value={formData.type}
                        onChange={(e) =>
                          handleInputChange("type", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                        placeholder="OD / ID"
                      />
                    </div>

                    {/* TAHUN PEMBUATAN */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        TAHUN PEMBUATAN
                      </label>
                      <input
                        type="number"
                        value={formData.tahunPembuatan}
                        onChange={(e) =>
                          handleInputChange(
                            "tahunPembuatan",
                            parseInt(e.target.value, 10) || 2021,
                          )
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                        placeholder="2021"
                      />
                    </div>

                    {/* KONSTRUKSI */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        KONSTRUKSI
                      </label>
                      <select
                        value={formData.konstruksi}
                        onChange={(e) =>
                          handleInputChange("konstruksi", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
                      >
                        <option value="CANTOL">CANTOL</option>
                        <option value="PORTAL">PORTAL</option>
                        <option value="2 TIANG">2 TIANG</option>
                        <option value="BETON">BETON</option>
                      </select>
                    </div>

                    {/* JUMLAH JURUSAN */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        JUMLAH JURUSAN
                      </label>
                      <input
                        type="text"
                        value={formData.jumlahJurusan}
                        onChange={(e) =>
                          handleInputChange("jumlahJurusan", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                        placeholder="2 JURUSAN"
                      />
                    </div>

                    {/* ALAMAT */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        ALAMAT
                      </label>
                      <textarea
                        rows={2}
                        value={formData.alamat}
                        onChange={(e) =>
                          handleInputChange("alamat", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                        placeholder="Alamat lengkap gardu/lokasi..."
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Section: INFORMASI PENGUKURAN & CATATAN */}
          <div className="space-y-6">
            {/* CARD 2: INFORMASI PENGUKURAN */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-sky-900 text-white px-6 py-4 flex items-center space-x-3 border-b border-sky-950">
                <div className="w-3 h-3 rounded-full bg-cyan-400"></div>
                <h3 className="font-extrabold text-base tracking-wide uppercase">
                  Informasi Pengukuran
                </h3>
              </div>

              <div className="p-6">
                {!isEditing ? (
                  <div className="space-y-4 text-sm">
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">
                        TANGGAL PASANG
                      </p>
                      <p className="font-semibold text-slate-800">
                        {formatDateIndonesian(trafo.tanggalPasang)}
                      </p>
                    </div>

                    <div className="p-3 bg-amber-50/70 rounded-lg border border-amber-200">
                      <div className="flex justify-between items-center mb-0.5">
                        <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
                          TANGGAL UKUR SIANG
                        </p>
                      </div>
                      <p className="font-extrabold text-amber-950 text-base">
                        {formatDateIndonesian(trafo.tanggalUkurSiang)}
                      </p>
                    </div>

                    <div className="p-3 bg-indigo-50/70 rounded-lg border border-indigo-200">
                      <div className="flex justify-between items-center mb-0.5">
                        <p className="text-[11px] font-bold text-indigo-800 uppercase tracking-wider">
                          TANGGAL UKUR MALAM
                        </p>
                      </div>
                      <p className="font-extrabold text-indigo-950 text-base">
                        {formatDateIndonesian(trafo.tanggalUkurMalam)}
                      </p>
                    </div>

                    {/* Catatan Tambahan Petugas */}
                    {trafo.catatanPetugas && (
                      <div className="mt-4 pt-4 border-t border-slate-200">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                          Catatan Hasil Inspeksi
                        </label>
                        <p className="text-xs text-slate-600 bg-slate-100 p-3 rounded-lg leading-relaxed italic border border-slate-200">
                          "{trafo.catatanPetugas}"
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4 text-sm">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        TANGGAL PASANG
                      </label>
                      <input
                        type="date"
                        value={formData.tanggalPasang}
                        onChange={(e) =>
                          handleInputChange("tanggalPasang", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      />
                      <span className="text-[11px] text-slate-400 mt-1 block">
                        Format Tampil:{" "}
                        {formatDateIndonesian(formData.tanggalPasang)}
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        TANGGAL UKUR SIANG
                      </label>
                      <input
                        type="date"
                        value={formData.tanggalUkurSiang}
                        onChange={(e) =>
                          handleInputChange("tanggalUkurSiang", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      />
                      <span className="text-[11px] text-slate-400 mt-1 block">
                        Format Tampil:{" "}
                        {formatDateIndonesian(formData.tanggalUkurSiang)}
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        TANGGAL UKUR MALAM
                      </label>
                      <input
                        type="date"
                        value={formData.tanggalUkurMalam}
                        onChange={(e) =>
                          handleInputChange("tanggalUkurMalam", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      />
                      <span className="text-[11px] text-slate-400 mt-1 block">
                        Format Tampil:{" "}
                        {formatDateIndonesian(formData.tanggalUkurMalam)}
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        CATATAN PETUGAS
                      </label>
                      <textarea
                        rows={3}
                        value={formData.catatanPetugas || ""}
                        onChange={(e) =>
                          handleInputChange("catatanPetugas", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none text-xs"
                        placeholder="Tambahkan catatan pemeliharaan/pengukuran..."
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* System Info Widget */}
            <div className="bg-sky-50 rounded-xl p-4 border border-sky-200">
              <div className="flex items-start space-x-3">
                <svg
                  className="w-5 h-5 text-sky-700 mt-0.5 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <div className="text-xs text-sky-900 leading-relaxed">
                  <p className="font-bold mb-1">Panduan Penginputan PLN:</p>
                  <p>
                    Pastikan nilai Daya (kVA) dan Inom (Arus Nominal) telah
                    diverifikasi sesuai nameplate trafo lapangan sebelum
                    melakukan konfirmasi penyimpanan data.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8 border border-slate-300">
            <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-6">
              <div>
                <h3 className="font-black text-xl text-slate-900">
                  PT PLN (PERSERO)
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  LEMBAR DATA ASET TRAFO DISTRIBUSI
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs font-mono bg-slate-100 px-2 py-1 border rounded">
                  GARDU: {trafo.gardu}
                </span>
              </div>
            </div>

            <div className="text-xs space-y-4">
              <div className="bg-slate-50 p-3 rounded font-semibold text-slate-800 uppercase">
                INFORMASI GARDU
              </div>
              <table className="w-full border-collapse">
                <tbody>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold w-1/3 text-slate-600">
                      GARDU
                    </td>
                    <td className="py-1.5 font-semibold">: {trafo.gardu}</td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold text-slate-600">ULP</td>
                    <td className="py-1.5 font-semibold">: {trafo.ulp}</td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold text-slate-600">
                      PENYULANG
                    </td>
                    <td className="py-1.5 font-semibold">
                      : {trafo.penyulang}
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold text-slate-600">DAYA</td>
                    <td className="py-1.5 font-semibold">: {trafo.daya} KVA</td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold text-slate-600">INOM</td>
                    <td className="py-1.5 font-semibold">
                      : {formatNumberId(trafo.inom)} A
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold text-slate-600">MEREK</td>
                    <td className="py-1.5 font-semibold">: {trafo.merek}</td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold text-slate-600">NO SERI</td>
                    <td className="py-1.5 font-semibold">: {trafo.noSeri}</td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold text-slate-600">TYPE</td>
                    <td className="py-1.5 font-semibold">: {trafo.type}</td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold text-slate-600">
                      TAHUN PEMBUATAN
                    </td>
                    <td className="py-1.5 font-semibold">
                      : {trafo.tahunPembuatan}
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold text-slate-600">
                      KONSTRUKSI
                    </td>
                    <td className="py-1.5 font-semibold">
                      : {trafo.konstruksi}
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold text-slate-600">
                      JUMLAH JURUSAN
                    </td>
                    <td className="py-1.5 font-semibold">
                      : {trafo.jumlahJurusan}
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold text-slate-600">ALAMAT</td>
                    <td className="py-1.5 font-semibold">: {trafo.alamat}</td>
                  </tr>
                </tbody>
              </table>

              <div className="bg-slate-50 p-3 rounded font-semibold text-slate-800 uppercase mt-4">
                INFORMASI PENGUKURAN
              </div>
              <table className="w-full border-collapse">
                <tbody>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold w-1/3 text-slate-600">
                      TANGGAL PASANG
                    </td>
                    <td className="py-1.5 font-semibold">
                      : {formatDateIndonesian(trafo.tanggalPasang)}
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold text-slate-600">
                      TANGGAL UKUR SIANG
                    </td>
                    <td className="py-1.5 font-semibold">
                      : {formatDateIndonesian(trafo.tanggalUkurSiang)}
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-1.5 font-bold text-slate-600">
                      TANGGAL UKUR MALAM
                    </td>
                    <td className="py-1.5 font-semibold">
                      : {formatDateIndonesian(trafo.tanggalUkurMalam)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-8 flex justify-end space-x-3">
              <button
                onClick={() => setShowPrintModal(false)}
                className="px-4 py-2 border rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Tutup
              </button>
              <button
                onClick={() => {
                  window.print();
                }}
                className="px-4 py-2 bg-blue-700 text-white rounded-lg text-xs font-bold hover:bg-blue-800"
              >
                Cetak Dokumen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
