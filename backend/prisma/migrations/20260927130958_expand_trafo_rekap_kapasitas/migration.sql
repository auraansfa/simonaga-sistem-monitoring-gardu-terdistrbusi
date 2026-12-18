/*
  Warnings:

  - You are about to drop the column `kap_100` on the `trafo_rekap_kapasitas` table. All the data in the column will be lost.
  - You are about to drop the column `kap_160` on the `trafo_rekap_kapasitas` table. All the data in the column will be lost.
  - You are about to drop the column `kap_250_plus` on the `trafo_rekap_kapasitas` table. All the data in the column will be lost.
  - You are about to drop the column `kap_25_50` on the `trafo_rekap_kapasitas` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "trafo_rekap_kapasitas" DROP COLUMN "kap_100",
DROP COLUMN "kap_160",
DROP COLUMN "kap_250_plus",
DROP COLUMN "kap_25_50",
ADD COLUMN     "kap100" INTEGER DEFAULT 0,
ADD COLUMN     "kap160" INTEGER DEFAULT 0,
ADD COLUMN     "kap200" INTEGER DEFAULT 0,
ADD COLUMN     "kap25" INTEGER DEFAULT 0,
ADD COLUMN     "kap250" INTEGER DEFAULT 0,
ADD COLUMN     "kap315" INTEGER DEFAULT 0,
ADD COLUMN     "kap400" INTEGER DEFAULT 0,
ADD COLUMN     "kap50" INTEGER DEFAULT 0,
ADD COLUMN     "kap500" INTEGER DEFAULT 0,
ADD COLUMN     "kap630" INTEGER DEFAULT 0;
