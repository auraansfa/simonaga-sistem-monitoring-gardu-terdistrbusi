-- CreateTable
CREATE TABLE "rekap_laporan_gabungan" (
    "id" BIGSERIAL NOT NULL,
    "tahun" SMALLINT NOT NULL DEFAULT 2026,
    "gardu_induk" VARCHAR(150) NOT NULL,
    "trafo" INTEGER DEFAULT 0,
    "daya" DECIMAL(10,2) DEFAULT 0,
    "penyulang" VARCHAR(100),
    "sktm" DECIMAL(10,3) DEFAULT 0,
    "skutm" DECIMAL(10,3) DEFAULT 0,
    "sutm" DECIMAL(10,3) DEFAULT 0,
    "tembok" INTEGER DEFAULT 0,
    "garpor" INTEGER DEFAULT 0,
    "portal" INTEGER DEFAULT 0,
    "cantol" INTEGER DEFAULT 0,
    "kap25" INTEGER DEFAULT 0,
    "kap50" INTEGER DEFAULT 0,
    "kap100" INTEGER DEFAULT 0,
    "kap160" INTEGER DEFAULT 0,
    "kap200" INTEGER DEFAULT 0,
    "kap250" INTEGER DEFAULT 0,
    "kap315" INTEGER DEFAULT 0,
    "kap400" INTEGER DEFAULT 0,
    "kap500" INTEGER DEFAULT 0,
    "kap630" INTEGER DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rekap_laporan_gabungan_pkey" PRIMARY KEY ("id")
);
