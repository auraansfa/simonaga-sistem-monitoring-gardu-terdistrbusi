-- AlterTable
ALTER TABLE "gardu" ADD COLUMN     "sumber" TEXT NOT NULL DEFAULT 'gardu';

-- AlterTable
ALTER TABLE "gardu_lwl_rekap" ADD COLUMN     "tahun" SMALLINT NOT NULL DEFAULT 2026;

-- AlterTable
ALTER TABLE "gardu_rekap_konstruksi" ADD COLUMN     "tahun" SMALLINT NOT NULL DEFAULT 2026;

-- AlterTable
ALTER TABLE "kubikel_rekap" ADD COLUMN     "tahun" SMALLINT NOT NULL DEFAULT 2026;

-- AlterTable
ALTER TABLE "rekap_semester_penyulang" ADD COLUMN     "tahun" SMALLINT NOT NULL DEFAULT 2026;

-- AlterTable
ALTER TABLE "trafo_rekap_kapasitas" ADD COLUMN     "tahun" SMALLINT NOT NULL DEFAULT 2026;

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "email" VARCHAR(150),
ADD COLUMN     "jabatan" VARCHAR(100),
ADD COLUMN     "nip" VARCHAR(50),
ADD COLUMN     "no_telepon" VARCHAR(30);
