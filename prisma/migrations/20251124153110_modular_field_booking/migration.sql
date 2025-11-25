/*
  Warnings:

  - You are about to drop the column `concept_name` on the `booking` table. All the data in the column will be lost.
  - You are about to drop the column `concept_price` on the `booking` table. All the data in the column will be lost.
  - You are about to drop the column `discount` on the `booking` table. All the data in the column will be lost.
  - You are about to drop the column `jam_booking` on the `booking` table. All the data in the column will be lost.
  - You are about to drop the column `lokasi` on the `booking` table. All the data in the column will be lost.
  - You are about to drop the column `package_name` on the `booking` table. All the data in the column will be lost.
  - You are about to drop the column `package_price` on the `booking` table. All the data in the column will be lost.
  - You are about to drop the column `subtotal` on the `booking` table. All the data in the column will be lost.
  - You are about to drop the column `tanggal_booking` on the `booking` table. All the data in the column will be lost.
  - You are about to drop the column `tanggal_diskusi_akhir` on the `booking` table. All the data in the column will be lost.
  - You are about to drop the column `tanggal_diskusi_awal` on the `booking` table. All the data in the column will be lost.
  - You are about to drop the column `total_amount` on the `booking` table. All the data in the column will be lost.
  - You are about to drop the column `metode` on the `pembayaran` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `booking` DROP COLUMN `concept_name`,
    DROP COLUMN `concept_price`,
    DROP COLUMN `discount`,
    DROP COLUMN `jam_booking`,
    DROP COLUMN `lokasi`,
    DROP COLUMN `package_name`,
    DROP COLUMN `package_price`,
    DROP COLUMN `subtotal`,
    DROP COLUMN `tanggal_booking`,
    DROP COLUMN `tanggal_diskusi_akhir`,
    DROP COLUMN `tanggal_diskusi_awal`,
    DROP COLUMN `total_amount`;

-- AlterTable
ALTER TABLE `pembayaran` DROP COLUMN `metode`;

-- CreateTable
CREATE TABLE `BookingPricing` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bookingId` INTEGER NOT NULL,
    `layananName` VARCHAR(191) NOT NULL,
    `layananPrice` INTEGER NOT NULL,
    `konsepName` VARCHAR(191) NULL,
    `konsepPrice` INTEGER NULL,
    `subtotal` INTEGER NOT NULL,
    `discount` INTEGER NOT NULL DEFAULT 0,
    `total_amount` INTEGER NOT NULL,

    UNIQUE INDEX `BookingPricing_bookingId_key`(`bookingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BookingSchedule` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bookingId` INTEGER NOT NULL,
    `tanggal_booking` DATETIME(3) NOT NULL,
    `startTime` DATETIME(3) NOT NULL,
    `endTime` DATETIME(3) NOT NULL,

    UNIQUE INDEX `BookingSchedule_bookingId_key`(`bookingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BookingDiskusi` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bookingId` INTEGER NOT NULL,
    `tanggalDiskusiAwal` DATETIME(3) NULL,
    `tanggalDiskusiAkhir` DATETIME(3) NULL,

    UNIQUE INDEX `BookingDiskusi_bookingId_key`(`bookingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BookingLokasi` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bookingId` INTEGER NOT NULL,
    `lokasi` TEXT NOT NULL,

    UNIQUE INDEX `BookingLokasi_bookingId_key`(`bookingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BookingClient` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bookingId` INTEGER NOT NULL,
    `clientName` VARCHAR(191) NOT NULL,
    `clientPhone` VARCHAR(191) NULL,
    `clientEmail` VARCHAR(191) NULL,

    UNIQUE INDEX `BookingClient_bookingId_key`(`bookingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `BookingPricing` ADD CONSTRAINT `BookingPricing_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `Booking`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BookingSchedule` ADD CONSTRAINT `BookingSchedule_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `Booking`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BookingDiskusi` ADD CONSTRAINT `BookingDiskusi_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `Booking`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BookingLokasi` ADD CONSTRAINT `BookingLokasi_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `Booking`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BookingClient` ADD CONSTRAINT `BookingClient_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `Booking`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
