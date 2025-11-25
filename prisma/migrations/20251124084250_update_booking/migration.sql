/*
  Warnings:

  - You are about to drop the column `total` on the `booking` table. All the data in the column will be lost.
  - You are about to alter the column `status` on the `booking` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Enum(EnumId(5))`.
  - You are about to drop the column `mime_type` on the `hasilfoto` table. All the data in the column will be lost.
  - You are about to drop the column `size` on the `hasilfoto` table. All the data in the column will be lost.
  - You are about to drop the column `jam` on the `kalender` table. All the data in the column will be lost.
  - You are about to drop the column `created_at` on the `layanan` table. All the data in the column will be lost.
  - You are about to drop the column `ownerId` on the `layanan` table. All the data in the column will be lost.
  - You are about to alter the column `harga` on the `layanan` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Int`.
  - You are about to drop the column `expired_at` on the `pembayaran` table. All the data in the column will be lost.
  - You are about to drop the column `gateway_response` on the `pembayaran` table. All the data in the column will be lost.
  - You are about to drop the column `invoice_url` on the `pembayaran` table. All the data in the column will be lost.
  - You are about to drop the column `transaction_id` on the `pembayaran` table. All the data in the column will be lost.
  - You are about to alter the column `jumlah` on the `pembayaran` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,2)` to `Int`.
  - You are about to alter the column `status` on the `pembayaran` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Enum(EnumId(2))`.
  - You are about to drop the column `new_time` on the `reqreschedule` table. All the data in the column will be lost.
  - You are about to drop the column `old_time` on the `reqreschedule` table. All the data in the column will be lost.
  - You are about to alter the column `status` on the `reqreschedule` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Enum(EnumId(8))`.
  - A unique constraint covering the columns `[booking_number]` on the table `Booking` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `booking_number` to the `Booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `package_name` to the `Booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `package_price` to the `Booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `subtotal` to the `Booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `total_amount` to the `Booking` table without a default value. This is not possible if the table is not empty.
  - Made the column `tanggal_booking` on table `booking` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `title` to the `Kalender` table without a default value. This is not possible if the table is not empty.
  - Made the column `tanggal` on table `kalender` required. This step will fail if there are existing NULL values in that column.
  - Made the column `kategori` on table `layanan` required. This step will fail if there are existing NULL values in that column.
  - Made the column `deskripsi` on table `layanan` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `tags` to the `Portfolio` table without a default value. This is not possible if the table is not empty.
  - Added the required column `tanggal` to the `Portfolio` table without a default value. This is not possible if the table is not empty.
  - Made the column `deskripsi` on table `portfolio` required. This step will fail if there are existing NULL values in that column.
  - Made the column `foto_url` on table `portfolio` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE `kalender` DROP FOREIGN KEY `Kalender_bookingId_fkey`;

-- DropForeignKey
ALTER TABLE `layanan` DROP FOREIGN KEY `Layanan_ownerId_fkey`;

-- DropIndex
DROP INDEX `Kalender_bookingId_fkey` ON `kalender`;

-- DropIndex
DROP INDEX `Layanan_ownerId_fkey` ON `layanan`;

-- AlterTable
ALTER TABLE `booking` DROP COLUMN `total`,
    ADD COLUMN `booking_number` VARCHAR(191) NOT NULL,
    ADD COLUMN `concept_name` VARCHAR(191) NULL,
    ADD COLUMN `concept_price` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `discount` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `konsepId` INTEGER NULL,
    ADD COLUMN `lokasi` TEXT NULL,
    ADD COLUMN `package_name` VARCHAR(191) NOT NULL,
    ADD COLUMN `package_price` INTEGER NOT NULL,
    ADD COLUMN `subtotal` INTEGER NOT NULL,
    ADD COLUMN `total_amount` INTEGER NOT NULL,
    MODIFY `tanggal_booking` DATETIME(3) NOT NULL,
    MODIFY `status` ENUM('pending', 'waiting_payment', 'dp_paid', 'paid', 'in_progress', 'completed', 'canceled', 'rejected') NOT NULL DEFAULT 'pending';

-- AlterTable
ALTER TABLE `hasilfoto` DROP COLUMN `mime_type`,
    DROP COLUMN `size`;

-- AlterTable
ALTER TABLE `kalender` DROP COLUMN `jam`,
    ADD COLUMN `category` ENUM('BOOKING', 'PERSONAL', 'WORK', 'BLOCK') NOT NULL DEFAULT 'BOOKING',
    ADD COLUMN `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `end_time` VARCHAR(191) NULL,
    ADD COLUMN `isBooked` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `start_time` VARCHAR(191) NULL,
    ADD COLUMN `title` VARCHAR(191) NOT NULL,
    MODIFY `bookingId` INTEGER NULL,
    MODIFY `tanggal` DATETIME(3) NOT NULL;

-- AlterTable
ALTER TABLE `layanan` DROP COLUMN `created_at`,
    DROP COLUMN `ownerId`,
    ADD COLUMN `isActive` BOOLEAN NOT NULL DEFAULT true,
    MODIFY `kategori` VARCHAR(191) NOT NULL,
    MODIFY `harga` INTEGER NOT NULL,
    MODIFY `deskripsi` TEXT NOT NULL;

-- AlterTable
ALTER TABLE `pembayaran` DROP COLUMN `expired_at`,
    DROP COLUMN `gateway_response`,
    DROP COLUMN `invoice_url`,
    DROP COLUMN `transaction_id`,
    ADD COLUMN `bukti_bayar_url` VARCHAR(191) NULL,
    ADD COLUMN `tipe` ENUM('DP', 'PELUNASAN') NOT NULL DEFAULT 'DP',
    MODIFY `jumlah` INTEGER NOT NULL,
    MODIFY `status` ENUM('pending', 'paid', 'expired', 'failed', 'refunded') NOT NULL DEFAULT 'pending';

-- AlterTable
ALTER TABLE `portfolio` ADD COLUMN `status` ENUM('draft', 'publish') NOT NULL DEFAULT 'draft',
    ADD COLUMN `tags` VARCHAR(191) NOT NULL,
    ADD COLUMN `tanggal` DATETIME(3) NOT NULL,
    ADD COLUMN `visibility` VARCHAR(191) NOT NULL DEFAULT 'portfolio',
    MODIFY `deskripsi` TEXT NOT NULL,
    MODIFY `foto_url` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `reqreschedule` DROP COLUMN `new_time`,
    DROP COLUMN `old_time`,
    MODIFY `status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending';

-- CreateTable
CREATE TABLE `Konsep` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `judul` VARCHAR(191) NOT NULL,
    `kategori` VARCHAR(191) NOT NULL,
    `harga` INTEGER NOT NULL,
    `deskripsi` TEXT NULL,
    `foto_url` VARCHAR(191) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BookingLog` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bookingId` INTEGER NOT NULL,
    `oldStatus` ENUM('pending', 'waiting_payment', 'dp_paid', 'paid', 'in_progress', 'completed', 'canceled', 'rejected') NULL,
    `newStatus` ENUM('pending', 'waiting_payment', 'dp_paid', 'paid', 'in_progress', 'completed', 'canceled', 'rejected') NOT NULL,
    `catatan` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ReqRescheduleLog` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `rescheduleId` INTEGER NOT NULL,
    `oldStatus` ENUM('pending', 'approved', 'rejected') NULL,
    `newStatus` ENUM('pending', 'approved', 'rejected') NOT NULL,
    `catatan` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Booking_booking_number_key` ON `Booking`(`booking_number`);

-- AddForeignKey
ALTER TABLE `Booking` ADD CONSTRAINT `Booking_konsepId_fkey` FOREIGN KEY (`konsepId`) REFERENCES `Konsep`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Kalender` ADD CONSTRAINT `Kalender_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `Booking`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BookingLog` ADD CONSTRAINT `BookingLog_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `Booking`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ReqRescheduleLog` ADD CONSTRAINT `ReqRescheduleLog_rescheduleId_fkey` FOREIGN KEY (`rescheduleId`) REFERENCES `ReqReschedule`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
