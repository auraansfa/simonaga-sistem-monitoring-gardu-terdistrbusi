-- AlterTable
ALTER TABLE "gardu" ADD COLUMN     "jumlah_trafo" SMALLINT DEFAULT 1,
ADD COLUMN     "ket_mutasi" TEXT,
ADD COLUMN     "terakhir_mutasi" DATE;
