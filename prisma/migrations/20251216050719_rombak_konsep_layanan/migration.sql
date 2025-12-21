/*
  Warnings:

  - You are about to drop the column `harga` on the `konsep` table. All the data in the column will be lost.
  - You are about to drop the column `kategori` on the `konsep` table. All the data in the column will be lost.
  - You are about to drop the column `kategori` on the `layanan` table. All the data in the column will be lost.
  - Added the required column `konsep_id` to the `Layanan` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `konsep` DROP COLUMN `harga`,
    DROP COLUMN `kategori`;

-- AlterTable
ALTER TABLE `layanan` DROP COLUMN `kategori`,
    ADD COLUMN `konsep_id` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `Layanan` ADD CONSTRAINT `Layanan_konsep_id_fkey` FOREIGN KEY (`konsep_id`) REFERENCES `Konsep`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
