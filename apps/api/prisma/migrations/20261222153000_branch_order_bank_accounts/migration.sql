CREATE TABLE `branch_order_bank_account` (
    `id` CHAR(36) NOT NULL,
    `locationId` VARCHAR(32) NOT NULL,
    `leadId` CHAR(36) NOT NULL,
    `bank` VARCHAR(80) NOT NULL,
    `account` VARCHAR(32) NOT NULL,
    `holder` VARCHAR(120) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    PRIMARY KEY (`id`),
    UNIQUE INDEX `branch_order_bank_account_bank_account_key` (`bank`, `account`),
    INDEX `branch_order_bank_account_locationId_leadId_active_idx` (`locationId`, `leadId`, `active`),
    CONSTRAINT `branch_order_bank_account_locationId_fkey` FOREIGN KEY (`locationId`) REFERENCES `order_location`(`code`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
