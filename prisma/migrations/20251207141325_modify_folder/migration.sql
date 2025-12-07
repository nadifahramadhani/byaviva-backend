-- DropForeignKey
ALTER TABLE `folder` DROP FOREIGN KEY `Folder_bookingId_fkey`;

-- AlterTable
ALTER TABLE `folder` ADD COLUMN `parentId` INTEGER NULL,
    MODIFY `bookingId` INTEGER NULL;

-- AddForeignKey
ALTER TABLE `Folder` ADD CONSTRAINT `Folder_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `Booking`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Folder` ADD CONSTRAINT `Folder_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `Folder`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
