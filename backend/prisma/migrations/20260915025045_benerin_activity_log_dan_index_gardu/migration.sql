-- CreateEnum
CREATE TYPE "periode_beban" AS ENUM ('siang', 'malam');

-- CreateTable
CREATE TABLE "activity_log" (
    "id" BIGSERIAL NOT NULL,
    "user_name" VARCHAR(100) NOT NULL,
    "aksi" VARCHAR(50) NOT NULL,
    "modul" VARCHAR(30),
    "detail" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gardu" (
    "id" BIGSERIAL NOT NULL,
    "kode_gardu" VARCHAR(50) NOT NULL,
    "nama_gardu" VARCHAR(150),
    "ulp" VARCHAR(100),
    "penyulang" VARCHAR(100),
    "wilayah_rayon" VARCHAR(100),
    "konstruksi" VARCHAR(20),
    "gardu_induk_trafo" VARCHAR(150),
    "latitude" DECIMAL(10,6),
    "longitude" DECIMAL(10,6),
    "google_maps_link" TEXT,
    "merek_trafo" VARCHAR(100),
    "no_seri_trafo" VARCHAR(100),
    "tipe_trafo" VARCHAR(20),
    "tahun_pembuatan" VARCHAR(10),
    "kapasitas_kva" DECIMAL(10,2),
    "inom" DECIMAL(10,2),
    "inominal_trfo" DECIMAL(10,2),
    "batas_overload_pct" DECIMAL(5,2) DEFAULT 80,
    "status_trafo" VARCHAR(10),
    "jumlah_jurusan" SMALLINT,
    "alamat" TEXT,
    "tanggal_pasang" DATE,
    "tanggal_ukur_siang" DATE,
    "tanggal_ukur_malam" DATE,
    "catatan" TEXT,
    "status_operasional" VARCHAR(20) DEFAULT 'Belum Diukur',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gardu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gardu_beban_jurusan" (
    "id" BIGSERIAL NOT NULL,
    "gardu_id" BIGINT NOT NULL,
    "periode" "periode_beban" NOT NULL,
    "jurusan_ke" SMALLINT NOT NULL,
    "arus_r" DECIMAL(8,2) DEFAULT 0,
    "arus_s" DECIMAL(8,2) DEFAULT 0,
    "arus_t" DECIMAL(8,2) DEFAULT 0,
    "arus_n" DECIMAL(8,2) DEFAULT 0,

    CONSTRAINT "gardu_beban_jurusan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gardu_beban_tegangan" (
    "id" BIGSERIAL NOT NULL,
    "gardu_id" BIGINT NOT NULL,
    "periode" "periode_beban" NOT NULL,
    "rn" DECIMAL(6,2) DEFAULT 0,
    "rs" DECIMAL(6,2) DEFAULT 0,
    "sn" DECIMAL(6,2) DEFAULT 0,
    "st" DECIMAL(6,2) DEFAULT 0,
    "tn" DECIMAL(6,2) DEFAULT 0,
    "tr" DECIMAL(6,2) DEFAULT 0,

    CONSTRAINT "gardu_beban_tegangan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gardu_lwl_rekap" (
    "id" BIGSERIAL NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "uraian_nama_gardu" VARCHAR(200),
    "jenis" VARCHAR(20),
    "alamat" TEXT,
    "kab" VARCHAR(100),
    "kap" DECIMAL(10,2),
    "nomor" VARCHAR(50),
    "merk" VARCHAR(100),
    "thn_pembuatan" VARCHAR(10),
    "tanggal" DATE,
    "jam" TIME(6),
    "penyulang" VARCHAR(100),
    "jml_gardu" INTEGER DEFAULT 0,
    "jml_trafo" INTEGER DEFAULT 0,
    "lbs_manual" INTEGER DEFAULT 0,
    "lbs_motorized" INTEGER DEFAULT 0,
    "recloser" INTEGER DEFAULT 0,
    "fuse_cut_out" INTEGER DEFAULT 0,
    "status_rekap" VARCHAR(30) DEFAULT 'BELUM VERIFIKASI',

    CONSTRAINT "gardu_lwl_rekap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gardu_rekap_konstruksi" (
    "id" BIGSERIAL NOT NULL,
    "gardu_induk" VARCHAR(150) NOT NULL,
    "trafo" INTEGER DEFAULT 0,
    "daya" DECIMAL(10,2) DEFAULT 0,
    "penyulang" VARCHAR(100),
    "tembok" INTEGER DEFAULT 0,
    "portal" INTEGER DEFAULT 0,
    "cantol" INTEGER DEFAULT 0,
    "kios" INTEGER DEFAULT 0,
    "garkom" INTEGER DEFAULT 0,
    "garpor" INTEGER DEFAULT 0,

    CONSTRAINT "gardu_rekap_konstruksi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kubikel_rekap" (
    "id" BIGSERIAL NOT NULL,
    "gardu_induk" VARCHAR(150) NOT NULL,
    "trafo" INTEGER DEFAULT 0,
    "daya" DECIMAL(10,2) DEFAULT 0,
    "penyulang" VARCHAR(100),
    "im_lbs" INTEGER DEFAULT 0,
    "cm_vt" INTEGER DEFAULT 0,
    "pb" INTEGER DEFAULT 0,
    "pgdb_dm1a" INTEGER DEFAULT 0,

    CONSTRAINT "kubikel_rekap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengukuran" (
    "id" BIGSERIAL NOT NULL,
    "gardu_id" BIGINT,
    "no_gardu" VARCHAR(50) NOT NULL,
    "nama_gardu" VARCHAR(150),
    "penyulang" VARCHAR(100),
    "tanggal" DATE NOT NULL,
    "waktu" TIME(6),
    "tegangan" DECIMAL(6,2),
    "arus_r" DECIMAL(8,2),
    "arus_s" DECIMAL(8,2),
    "arus_t" DECIMAL(8,2),
    "beban_kva" DECIMAL(10,2),
    "beban_persen" DECIMAL(5,2),
    "status" VARCHAR(20),
    "petugas" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pengukuran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengukuran_bulanan" (
    "id" BIGSERIAL NOT NULL,
    "tahun" SMALLINT NOT NULL,
    "bulan" SMALLINT NOT NULL,
    "jumlah_pengukuran" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "pengukuran_bulanan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengukuran_malam" (
    "id" BIGSERIAL NOT NULL,
    "gardu_id" BIGINT,
    "no_gardu" VARCHAR(100) NOT NULL,
    "tanggal" DATE NOT NULL,
    "jam" TIME(6),
    "nama_petugas" VARCHAR(100),
    "antar_fasa_rs" DECIMAL(6,2),
    "antar_fasa_rt" DECIMAL(6,2),
    "antar_fasa_st" DECIMAL(6,2),
    "fasa_tanah_rn" DECIMAL(6,2),
    "fasa_tanah_sn" DECIMAL(6,2),
    "fasa_tanah_tn" DECIMAL(6,2),
    "beban_r" DECIMAL(8,2) DEFAULT 0,
    "beban_s" DECIMAL(8,2) DEFAULT 0,
    "beban_t" DECIMAL(8,2) DEFAULT 0,
    "beban_n" DECIMAL(8,2) DEFAULT 0,
    "nh_fuse_r" DECIMAL(6,2) DEFAULT 0,
    "nh_fuse_s" DECIMAL(6,2) DEFAULT 0,
    "nh_fuse_t" DECIMAL(6,2) DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pengukuran_malam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengukuran_siang" (
    "id" BIGSERIAL NOT NULL,
    "gardu_id" BIGINT,
    "no_gardu" VARCHAR(100) NOT NULL,
    "tanggal" DATE NOT NULL,
    "jam" TIME(6),
    "nama_petugas" VARCHAR(100),
    "tegangan_ff_rs" DECIMAL(6,2),
    "tegangan_ff_rt" DECIMAL(6,2),
    "tegangan_ff_st" DECIMAL(6,2),
    "tegangan_ft_rn" DECIMAL(6,2),
    "tegangan_ft_sn" DECIMAL(6,2),
    "tegangan_ft_tn" DECIMAL(6,2),
    "tap" DECIMAL(5,2),
    "tahanan_n" DECIMAL(6,2),
    "arus_ground" DECIMAL(6,2),
    "beban_r" DECIMAL(8,2) DEFAULT 0,
    "beban_s" DECIMAL(8,2) DEFAULT 0,
    "beban_t" DECIMAL(8,2) DEFAULT 0,
    "beban_n" DECIMAL(8,2) DEFAULT 0,
    "nh_fuse_r" DECIMAL(6,2) DEFAULT 0,
    "nh_fuse_s" DECIMAL(6,2) DEFAULT 0,
    "nh_fuse_t" DECIMAL(6,2) DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pengukuran_siang_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rekap_semester_penyulang" (
    "id" BIGSERIAL NOT NULL,
    "penyulang" VARCHAR(100) NOT NULL,
    "jumlah_gardu" INTEGER DEFAULT 0,
    "siang_s1" INTEGER DEFAULT 0,
    "siang_s2" INTEGER DEFAULT 0,
    "malam_s1" INTEGER DEFAULT 0,
    "malam_s2" INTEGER DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rekap_semester_penyulang_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trafo_rekap_kapasitas" (
    "id" BIGSERIAL NOT NULL,
    "gardu_induk" VARCHAR(150) NOT NULL,
    "trafo" INTEGER DEFAULT 0,
    "daya" DECIMAL(10,2) DEFAULT 0,
    "penyulang" VARCHAR(100),
    "kap_25_50" INTEGER DEFAULT 0,
    "kap_100" INTEGER DEFAULT 0,
    "kap_160" INTEGER DEFAULT 0,
    "kap_250_plus" INTEGER DEFAULT 0,

    CONSTRAINT "trafo_rekap_kapasitas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_activity_log_created_at" ON "activity_log"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "gardu_kode_gardu_key" ON "gardu"("kode_gardu");

-- CreateIndex
CREATE INDEX "idx_gardu_penyulang" ON "gardu"("penyulang");

-- CreateIndex
CREATE INDEX "idx_gardu_status" ON "gardu"("status_operasional");

-- CreateIndex
CREATE UNIQUE INDEX "gardu_beban_jurusan_gardu_id_periode_jurusan_ke_key" ON "gardu_beban_jurusan"("gardu_id", "periode", "jurusan_ke");

-- CreateIndex
CREATE UNIQUE INDEX "gardu_beban_tegangan_gardu_id_periode_key" ON "gardu_beban_tegangan"("gardu_id", "periode");

-- CreateIndex
CREATE INDEX "idx_pengukuran_status" ON "pengukuran"("status");

-- CreateIndex
CREATE INDEX "idx_pengukuran_tanggal" ON "pengukuran"("tanggal");

-- CreateIndex
CREATE INDEX "idx_pengukuran_gardu_id" ON "pengukuran"("gardu_id");

-- CreateIndex
CREATE UNIQUE INDEX "pengukuran_bulanan_tahun_bulan_key" ON "pengukuran_bulanan"("tahun", "bulan");

-- CreateIndex
CREATE INDEX "idx_pengukuran_malam_gardu" ON "pengukuran_malam"("no_gardu");

-- CreateIndex
CREATE INDEX "idx_pengukuran_malam_tanggal" ON "pengukuran_malam"("tanggal");

-- CreateIndex
CREATE INDEX "idx_pengukuran_malam_gardu_id" ON "pengukuran_malam"("gardu_id");

-- CreateIndex
CREATE INDEX "idx_pengukuran_siang_gardu" ON "pengukuran_siang"("no_gardu");

-- CreateIndex
CREATE INDEX "idx_pengukuran_siang_tanggal" ON "pengukuran_siang"("tanggal");

-- CreateIndex
CREATE INDEX "idx_pengukuran_siang_gardu_id" ON "pengukuran_siang"("gardu_id");

-- AddForeignKey
ALTER TABLE "gardu_beban_jurusan" ADD CONSTRAINT "gardu_beban_jurusan_gardu_id_fkey" FOREIGN KEY ("gardu_id") REFERENCES "gardu"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "gardu_beban_tegangan" ADD CONSTRAINT "gardu_beban_tegangan_gardu_id_fkey" FOREIGN KEY ("gardu_id") REFERENCES "gardu"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "pengukuran" ADD CONSTRAINT "pengukuran_gardu_id_fkey" FOREIGN KEY ("gardu_id") REFERENCES "gardu"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "pengukuran_malam" ADD CONSTRAINT "pengukuran_malam_gardu_id_fkey" FOREIGN KEY ("gardu_id") REFERENCES "gardu"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "pengukuran_siang" ADD CONSTRAINT "pengukuran_siang_gardu_id_fkey" FOREIGN KEY ("gardu_id") REFERENCES "gardu"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
