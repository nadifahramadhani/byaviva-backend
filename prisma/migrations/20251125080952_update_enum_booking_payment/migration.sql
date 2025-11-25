/*
  Warnings:

  - You are about to alter the column `status` on the `booking` table. The data in that column could be lost. The data in that column will be cast from `Enum(EnumId(2))` to `Enum(EnumId(5))`.
  - The values [pending] on the enum `BookingLog_newStatus` will be removed. If these variants are still used in the database, this will fail.
  - The values [pending] on the enum `BookingLog_newStatus` will be removed. If these variants are still used in the database, this will fail.
  - The values [failed,refunded] on the enum `Pembayaran_status` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterTable
ALTER TABLE `booking` MODIFY `status` ENUM('waiting_payment', 'dp_paid', 'in_progress', 'waiting_final', 'paid', 'completed', 'canceled', 'rejected') NOT NULL DEFAULT 'waiting_payment';

-- AlterTable
ALTER TABLE `bookinglog` MODIFY `oldStatus` ENUM('waiting_payment', 'dp_paid', 'in_progress', 'waiting_final', 'paid', 'completed', 'canceled', 'rejected') NULL,
    MODIFY `newStatus` ENUM('waiting_payment', 'dp_paid', 'in_progress', 'waiting_final', 'paid', 'completed', 'canceled', 'rejected') NOT NULL;

-- AlterTable
ALTER TABLE `pembayaran` MODIFY `status` ENUM('pending', 'waiting_confirmation', 'paid', 'rejected', 'expired') NOT NULL DEFAULT 'pending';
