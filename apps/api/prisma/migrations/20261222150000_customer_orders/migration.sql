-- AlterTable
ALTER TABLE `permissionassignment` MODIFY `permission` ENUM('ORDER_CATALOG', 'ORDER_CONFIRM', 'DEMO_OPERATION', 'BRANCH_SALES', 'BUSINESS_ADMIN', 'WAREHOUSE', 'FINANCE') NOT NULL;

-- AlterTable
ALTER TABLE `product` ADD COLUMN `unit` VARCHAR(32) NOT NULL DEFAULT 'pcs';

-- CreateTable
CREATE TABLE `customer_order` (
    `id` CHAR(36) NOT NULL,
    `number` INTEGER NOT NULL AUTO_INCREMENT,
    `ownerId` CHAR(36) NOT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
    `customer` VARCHAR(120) NOT NULL,
    `phone` VARCHAR(16) NOT NULL,
    `recipient` VARCHAR(120) NOT NULL DEFAULT '',
    `recipientPhone` VARCHAR(16) NOT NULL DEFAULT '',
    `address` VARCHAR(350) NOT NULL DEFAULT '',
    `district` VARCHAR(120) NOT NULL DEFAULT '',
    `mode` VARCHAR(12) NOT NULL DEFAULT 'COURIER',
    `shipping` INTEGER NOT NULL DEFAULT 0,
    `locationId` VARCHAR(32) NULL,
    `dispatchedAt` DATETIME(3) NULL,
    `receivedAt` DATETIME(3) NULL,
    `tracking` VARCHAR(100) NULL,
    `proof` VARCHAR(250) NULL,
    `proofRecordedAt` DATETIME(3) NULL,
    `cancelReason` VARCHAR(160) NULL,
    `note` VARCHAR(160) NULL,
    `reviewUntil` DATETIME(3) NULL,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `customer_order_number_key`(`number`),
    INDEX `customer_order_ownerId_status_idx`(`ownerId`, `status`),
    INDEX `customer_order_locationId_status_idx`(`locationId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `customer_order_line` (
    `orderId` CHAR(36) NOT NULL,
    `sku` VARCHAR(40) NOT NULL,
    `quantity` INTEGER NOT NULL,

    PRIMARY KEY (`orderId`, `sku`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_location` (
    `code` VARCHAR(32) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `branchLeadId` CHAR(36) NULL,
    `district` VARCHAR(120) NOT NULL DEFAULT '',
    `active` BOOLEAN NOT NULL DEFAULT true,

    INDEX `order_location_branchLeadId_idx`(`branchLeadId`),
    PRIMARY KEY (`code`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_stock` (
    `locationId` VARCHAR(32) NOT NULL,
    `sku` VARCHAR(40) NOT NULL,
    `onHand` INTEGER NOT NULL DEFAULT 0,
    `reserved` INTEGER NOT NULL DEFAULT 0,
    `quarantine` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`locationId`, `sku`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_stock_event` (
    `id` CHAR(36) NOT NULL,
    `locationId` VARCHAR(32) NOT NULL,
    `sku` VARCHAR(40) NOT NULL,
    `orderId` CHAR(36) NULL,
    `onHandDelta` INTEGER NOT NULL,
    `reservedDelta` INTEGER NOT NULL,
    `reason` VARCHAR(160) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `order_stock_event_orderId_idx`(`orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `customer_invoice` (
    `id` CHAR(36) NOT NULL,
    `orderId` CHAR(36) NOT NULL,
    `version` INTEGER NOT NULL,
    `status` VARCHAR(12) NOT NULL DEFAULT 'ACTIVE',
    `snapshot` JSON NOT NULL,
    `total` INTEGER NOT NULL,
    `issuedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `dueAt` DATETIME(3) NOT NULL,
    `reason` VARCHAR(160) NULL,

    INDEX `customer_invoice_status_dueAt_idx`(`status`, `dueAt`),
    UNIQUE INDEX `customer_invoice_orderId_version_key`(`orderId`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_bank_transfer` (
    `id` CHAR(36) NOT NULL,
    `bankAccount` VARCHAR(80) NOT NULL,
    `reference` VARCHAR(80) NOT NULL,
    `amount` INTEGER NOT NULL,
    `receivedAt` DATETIME(3) NOT NULL,
    `reviewedById` CHAR(36) NOT NULL,

    UNIQUE INDEX `order_bank_transfer_bankAccount_reference_key`(`bankAccount`, `reference`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_payment_allocation` (
    `id` CHAR(36) NOT NULL,
    `transferId` CHAR(36) NOT NULL,
    `invoiceId` CHAR(36) NOT NULL,
    `amount` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `order_payment_allocation_invoiceId_idx`(`invoiceId`),
    INDEX `order_payment_allocation_transferId_idx`(`transferId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_payment_refund` (
    `id` CHAR(36) NOT NULL,
    `transferId` CHAR(36) NOT NULL,
    `allocationId` CHAR(36) NOT NULL,
    `reference` VARCHAR(80) NOT NULL,
    `amount` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `order_payment_refund_reference_key`(`reference`),
    INDEX `order_payment_refund_allocationId_idx`(`allocationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_catalog_preview` (
    `id` CHAR(36) NOT NULL,
    `actorId` CHAR(36) NOT NULL,
    `rows` JSON NOT NULL,
    `appliedAt` DATETIME(3) NULL,
    `expiresAt` DATETIME(3) NOT NULL,

    INDEX `order_catalog_preview_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `customer_order` ADD CONSTRAINT `customer_order_ownerId_fkey` FOREIGN KEY (`ownerId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `customer_order` ADD CONSTRAINT `customer_order_locationId_fkey` FOREIGN KEY (`locationId`) REFERENCES `order_location`(`code`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `customer_order_line` ADD CONSTRAINT `customer_order_line_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `customer_order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `customer_order_line` ADD CONSTRAINT `customer_order_line_sku_fkey` FOREIGN KEY (`sku`) REFERENCES `product`(`sku`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_location` ADD CONSTRAINT `order_location_branchLeadId_fkey` FOREIGN KEY (`branchLeadId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_stock` ADD CONSTRAINT `order_stock_locationId_fkey` FOREIGN KEY (`locationId`) REFERENCES `order_location`(`code`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_stock` ADD CONSTRAINT `order_stock_sku_fkey` FOREIGN KEY (`sku`) REFERENCES `product`(`sku`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_stock_event` ADD CONSTRAINT `order_stock_event_locationId_sku_fkey` FOREIGN KEY (`locationId`, `sku`) REFERENCES `order_stock`(`locationId`, `sku`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_stock_event` ADD CONSTRAINT `order_stock_event_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `customer_order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `customer_invoice` ADD CONSTRAINT `customer_invoice_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `customer_order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_bank_transfer` ADD CONSTRAINT `order_bank_transfer_reviewedById_fkey` FOREIGN KEY (`reviewedById`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_payment_allocation` ADD CONSTRAINT `order_payment_allocation_transferId_fkey` FOREIGN KEY (`transferId`) REFERENCES `order_bank_transfer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_payment_allocation` ADD CONSTRAINT `order_payment_allocation_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `customer_invoice`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_payment_refund` ADD CONSTRAINT `order_payment_refund_transferId_fkey` FOREIGN KEY (`transferId`) REFERENCES `order_bank_transfer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_payment_refund` ADD CONSTRAINT `order_payment_refund_allocationId_fkey` FOREIGN KEY (`allocationId`) REFERENCES `order_payment_allocation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
