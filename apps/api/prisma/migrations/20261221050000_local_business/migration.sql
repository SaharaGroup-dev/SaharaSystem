-- AlterTable
ALTER TABLE `permissionassignment` DROP PRIMARY KEY,
    MODIFY `permission` ENUM('DEMO_OPERATION', 'BRANCH_SALES', 'BUSINESS_ADMIN', 'WAREHOUSE', 'FINANCE') NOT NULL,
    ADD PRIMARY KEY (`accountId`, `permission`, `effectiveAt`);

-- CreateTable
CREATE TABLE `demodataset` (
    `version` VARCHAR(32) NOT NULL,
    `installed` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`version`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `workspacestate` (
    `id` INTEGER NOT NULL,
    `orderSequence` INTEGER NOT NULL DEFAULT 1043,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `affiliation` (
    `memberId` CHAR(36) NOT NULL,
    `sponsorId` CHAR(36) NULL,
    `branchId` CHAR(36) NULL,
    `effectiveAt` DATETIME(3) NOT NULL,

    INDEX `affiliation_sponsorId_idx`(`sponsorId`),
    INDEX `affiliation_branchId_idx`(`branchId`),
    PRIMARY KEY (`memberId`, `effectiveAt`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `invitation` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `phone` VARCHAR(16) NOT NULL,
    `applicantId` CHAR(36) NOT NULL,
    `sponsorId` CHAR(36) NULL,
    `accountId` CHAR(36) NULL,
    `state` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `invitation_accountId_key`(`accountId`),
    INDEX `invitation_phone_state_idx`(`phone`, `state`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product` (
    `sku` VARCHAR(40) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `category` VARCHAR(80) NOT NULL,
    `price` INTEGER NOT NULL,
    `physical` INTEGER NOT NULL DEFAULT 0,
    `reserved` INTEGER NOT NULL DEFAULT 0,
    `quarantine` INTEGER NOT NULL DEFAULT 0,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `photo` MEDIUMBLOB NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`sku`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `productprice` (
    `sku` VARCHAR(40) NOT NULL,
    `effectiveAt` DATETIME(3) NOT NULL,
    `price` INTEGER NOT NULL,

    PRIMARY KEY (`sku`, `effectiveAt`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stockmovement` (
    `id` CHAR(36) NOT NULL,
    `sku` VARCHAR(40) NOT NULL,
    `orderId` CHAR(36) NULL,
    `returnId` CHAR(36) NULL,
    `physical` INTEGER NOT NULL DEFAULT 0,
    `reserved` INTEGER NOT NULL DEFAULT 0,
    `quarantine` INTEGER NOT NULL DEFAULT 0,
    `reason` VARCHAR(160) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `stockmovement_sku_createdAt_idx`(`sku`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `orderdraft` (
    `accountId` CHAR(36) NOT NULL,
    `customer` VARCHAR(120) NOT NULL DEFAULT '',
    `address` VARCHAR(350) NOT NULL DEFAULT '',
    `kind` ENUM('CONSUMER', 'STARTER', 'INTERNAL') NOT NULL DEFAULT 'CONSUMER',

    PRIMARY KEY (`accountId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `draftitem` (
    `accountId` CHAR(36) NOT NULL,
    `sku` VARCHAR(40) NOT NULL,
    `quantity` INTEGER NOT NULL,

    PRIMARY KEY (`accountId`, `sku`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `commissionrule` (
    `id` CHAR(36) NOT NULL,
    `effectiveAt` DATETIME(3) NOT NULL,
    `agentSale` INTEGER NOT NULL,
    `leaderSale` INTEGER NOT NULL,
    `agentReferral` INTEGER NOT NULL,
    `leaderReferral` INTEGER NOT NULL,
    `branchNetwork` INTEGER NOT NULL,

    UNIQUE INDEX `commissionrule_effectiveAt_key`(`effectiveAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `salesorder` (
    `id` CHAR(36) NOT NULL,
    `number` VARCHAR(40) NOT NULL,
    `invoice` VARCHAR(40) NOT NULL,
    `sellerId` CHAR(36) NOT NULL,
    `sellerRole` ENUM('ADMIN_PUSAT', 'KEPALA_CABANG', 'LEADER', 'AGEN', 'SUPPLIER') NOT NULL,
    `customer` VARCHAR(120) NOT NULL,
    `address` VARCHAR(350) NOT NULL,
    `kind` ENUM('CONSUMER', 'STARTER', 'INTERNAL') NOT NULL,
    `stage` ENUM('AWAITING_PAYMENT', 'PAYMENT_REVIEW', 'PAID', 'SHIPPED', 'RECEIVED', 'COMMISSION_READY', 'CANCELLED', 'EXPIRED') NOT NULL DEFAULT 'AWAITING_PAYMENT',
    `total` INTEGER NOT NULL,
    `ruleId` CHAR(36) NOT NULL,
    `expiresAt` DATETIME(3) NULL,
    `tracking` VARCHAR(80) NULL,
    `shippedAt` DATETIME(3) NULL,
    `receivedAt` DATETIME(3) NULL,
    `receipt` VARCHAR(160) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `salesorder_number_key`(`number`),
    UNIQUE INDEX `salesorder_invoice_key`(`invoice`),
    UNIQUE INDEX `salesorder_tracking_key`(`tracking`),
    INDEX `salesorder_sellerId_createdAt_idx`(`sellerId`, `createdAt`),
    INDEX `salesorder_stage_expiresAt_idx`(`stage`, `expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `orderitem` (
    `id` CHAR(36) NOT NULL,
    `orderId` CHAR(36) NOT NULL,
    `sku` VARCHAR(40) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `unitPrice` INTEGER NOT NULL,
    `quantity` INTEGER NOT NULL,

    UNIQUE INDEX `orderitem_orderId_sku_key`(`orderId`, `sku`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `incomingpayment` (
    `id` CHAR(36) NOT NULL,
    `orderId` CHAR(36) NULL,
    `reference` VARCHAR(80) NOT NULL,
    `matchedReference` VARCHAR(80) NULL,
    `amount` INTEGER NOT NULL,
    `state` ENUM('PENDING', 'MATCHED', 'EXCEPTION', 'CLOSED') NOT NULL DEFAULT 'PENDING',
    `reason` VARCHAR(160) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `incomingpayment_matchedReference_key`(`matchedReference`),
    INDEX `incomingpayment_orderId_state_idx`(`orderId`, `state`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `salereturn` (
    `id` CHAR(36) NOT NULL,
    `orderId` CHAR(36) NOT NULL,
    `itemId` CHAR(36) NULL,
    `paymentId` CHAR(36) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `amount` INTEGER NOT NULL,
    `reason` VARCHAR(160) NOT NULL,
    `state` ENUM('REQUESTED', 'INSPECTED', 'REFUNDED', 'REJECTED') NOT NULL DEFAULT 'REQUESTED',
    `refundRef` VARCHAR(80) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `salereturn_refundRef_key`(`refundRef`),
    INDEX `salereturn_orderId_state_idx`(`orderId`, `state`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `commission` (
    `id` CHAR(36) NOT NULL,
    `itemId` CHAR(36) NOT NULL,
    `recipientId` CHAR(36) NOT NULL,
    `kind` ENUM('SALE', 'REFERRAL', 'NETWORK') NOT NULL,
    `basisPoints` INTEGER NOT NULL,
    `original` INTEGER NOT NULL,
    `state` ENUM('READY', 'DISPUTED', 'QUEUED', 'PAID') NULL,
    `week` CHAR(10) NULL,
    `dispute` VARCHAR(160) NULL,

    INDEX `commission_recipientId_week_idx`(`recipientId`, `week`),
    UNIQUE INDEX `commission_itemId_recipientId_kind_key`(`itemId`, `recipientId`, `kind`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `commissioncorrection` (
    `id` CHAR(36) NOT NULL,
    `commissionId` CHAR(36) NOT NULL,
    `returnId` CHAR(36) NOT NULL,
    `amount` INTEGER NOT NULL,
    `week` CHAR(10) NOT NULL,
    `carryForward` BOOLEAN NOT NULL,
    `transferId` CHAR(36) NULL,

    UNIQUE INDEX `commissioncorrection_commissionId_returnId_key`(`commissionId`, `returnId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bankrequest` (
    `id` CHAR(36) NOT NULL,
    `accountId` CHAR(36) NOT NULL,
    `bank` VARCHAR(60) NOT NULL,
    `lastFour` CHAR(4) NOT NULL,
    `state` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `bankrequest_accountId_createdAt_idx`(`accountId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payoutbatch` (
    `id` CHAR(36) NOT NULL,
    `week` CHAR(10) NOT NULL,
    `preparerId` CHAR(36) NOT NULL,
    `approverId` CHAR(36) NULL,
    `approvedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payouttransfer` (
    `id` CHAR(36) NOT NULL,
    `batchId` CHAR(36) NOT NULL,
    `state` ENUM('PENDING', 'FAILED', 'PAID') NOT NULL DEFAULT 'PENDING',
    `amount` INTEGER NOT NULL,
    `bankRequestId` CHAR(36) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payoutcommission` (
    `commissionId` CHAR(36) NOT NULL,
    `transferId` CHAR(36) NOT NULL,
    `amount` INTEGER NOT NULL,

    PRIMARY KEY (`commissionId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `transferattempt` (
    `id` CHAR(36) NOT NULL,
    `transferId` CHAR(36) NOT NULL,
    `reference` VARCHAR(80) NOT NULL,
    `result` ENUM('PENDING', 'FAILED', 'PAID') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `transferattempt_reference_key`(`reference`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `businessjournal` (
    `source` VARCHAR(100) NOT NULL,
    `orderId` CHAR(36) NULL,
    `debit` VARCHAR(40) NOT NULL,
    `credit` VARCHAR(40) NOT NULL,
    `amount` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`source`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `businessaudit` (
    `id` CHAR(36) NOT NULL,
    `actorId` CHAR(36) NULL,
    `area` VARCHAR(25) NOT NULL,
    `action` VARCHAR(48) NOT NULL,
    `target` VARCHAR(100) NOT NULL,
    `reason` VARCHAR(160) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `businessaudit_area_createdAt_idx`(`area`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `businessrequest` (
    `accountId` CHAR(36) NOT NULL,
    `key` CHAR(36) NOT NULL,
    `digest` CHAR(64) NOT NULL,
    `response` JSON NOT NULL,

    PRIMARY KEY (`accountId`, `key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `affiliation` ADD CONSTRAINT `affiliation_memberId_fkey` FOREIGN KEY (`memberId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `affiliation` ADD CONSTRAINT `affiliation_sponsorId_fkey` FOREIGN KEY (`sponsorId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `affiliation` ADD CONSTRAINT `affiliation_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `invitation` ADD CONSTRAINT `invitation_applicantId_fkey` FOREIGN KEY (`applicantId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `invitation` ADD CONSTRAINT `invitation_sponsorId_fkey` FOREIGN KEY (`sponsorId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `invitation` ADD CONSTRAINT `invitation_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `productprice` ADD CONSTRAINT `productprice_sku_fkey` FOREIGN KEY (`sku`) REFERENCES `product`(`sku`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stockmovement` ADD CONSTRAINT `stockmovement_sku_fkey` FOREIGN KEY (`sku`) REFERENCES `product`(`sku`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stockmovement` ADD CONSTRAINT `stockmovement_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `salesorder`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stockmovement` ADD CONSTRAINT `stockmovement_returnId_fkey` FOREIGN KEY (`returnId`) REFERENCES `salereturn`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orderdraft` ADD CONSTRAINT `orderdraft_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `draftitem` ADD CONSTRAINT `draftitem_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `orderdraft`(`accountId`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `draftitem` ADD CONSTRAINT `draftitem_sku_fkey` FOREIGN KEY (`sku`) REFERENCES `product`(`sku`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `salesorder` ADD CONSTRAINT `salesorder_sellerId_fkey` FOREIGN KEY (`sellerId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `salesorder` ADD CONSTRAINT `salesorder_ruleId_fkey` FOREIGN KEY (`ruleId`) REFERENCES `commissionrule`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orderitem` ADD CONSTRAINT `orderitem_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `salesorder`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orderitem` ADD CONSTRAINT `orderitem_sku_fkey` FOREIGN KEY (`sku`) REFERENCES `product`(`sku`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `incomingpayment` ADD CONSTRAINT `incomingpayment_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `salesorder`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `salereturn` ADD CONSTRAINT `salereturn_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `salesorder`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `salereturn` ADD CONSTRAINT `salereturn_itemId_fkey` FOREIGN KEY (`itemId`) REFERENCES `orderitem`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `salereturn` ADD CONSTRAINT `salereturn_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `incomingpayment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `commission` ADD CONSTRAINT `commission_itemId_fkey` FOREIGN KEY (`itemId`) REFERENCES `orderitem`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `commission` ADD CONSTRAINT `commission_recipientId_fkey` FOREIGN KEY (`recipientId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `commissioncorrection` ADD CONSTRAINT `commissioncorrection_commissionId_fkey` FOREIGN KEY (`commissionId`) REFERENCES `commission`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `commissioncorrection` ADD CONSTRAINT `commissioncorrection_returnId_fkey` FOREIGN KEY (`returnId`) REFERENCES `salereturn`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `commissioncorrection` ADD CONSTRAINT `commissioncorrection_transferId_fkey` FOREIGN KEY (`transferId`) REFERENCES `payouttransfer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bankrequest` ADD CONSTRAINT `bankrequest_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payoutbatch` ADD CONSTRAINT `payoutbatch_preparerId_fkey` FOREIGN KEY (`preparerId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payoutbatch` ADD CONSTRAINT `payoutbatch_approverId_fkey` FOREIGN KEY (`approverId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payouttransfer` ADD CONSTRAINT `payouttransfer_batchId_fkey` FOREIGN KEY (`batchId`) REFERENCES `payoutbatch`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payouttransfer` ADD CONSTRAINT `payouttransfer_bankRequestId_fkey` FOREIGN KEY (`bankRequestId`) REFERENCES `bankrequest`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payoutcommission` ADD CONSTRAINT `payoutcommission_commissionId_fkey` FOREIGN KEY (`commissionId`) REFERENCES `commission`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payoutcommission` ADD CONSTRAINT `payoutcommission_transferId_fkey` FOREIGN KEY (`transferId`) REFERENCES `payouttransfer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transferattempt` ADD CONSTRAINT `transferattempt_transferId_fkey` FOREIGN KEY (`transferId`) REFERENCES `payouttransfer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `businessjournal` ADD CONSTRAINT `businessjournal_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `salesorder`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `businessaudit` ADD CONSTRAINT `businessaudit_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `businessrequest` ADD CONSTRAINT `businessrequest_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
