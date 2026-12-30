-- CreateTable
CREATE TABLE `Account` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `username` VARCHAR(40) NOT NULL,
    `phone` VARCHAR(16) NOT NULL,
    `email` VARCHAR(254) NULL,
    `emailVerifiedAt` DATETIME(3) NULL,
    `status` ENUM('PREPARED', 'ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'PREPARED',
    `passwordHash` VARCHAR(200) NULL,
    `initialPassword` BOOLEAN NOT NULL DEFAULT false,
    `resetRequired` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Account_username_key`(`username`),
    UNIQUE INDEX `Account_phone_key`(`phone`),
    UNIQUE INDEX `Account_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RoleAssignment` (
    `accountId` CHAR(36) NOT NULL,
    `effectiveAt` DATETIME(3) NOT NULL,
    `role` ENUM('ADMIN_PUSAT', 'KEPALA_CABANG', 'LEADER', 'AGEN', 'SUPPLIER') NOT NULL,

    PRIMARY KEY (`accountId`, `effectiveAt`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PermissionAssignment` (
    `accountId` CHAR(36) NOT NULL,
    `permission` ENUM('DEMO_OPERATION', 'BRANCH_SALES') NOT NULL,
    `effectiveAt` DATETIME(3) NOT NULL,
    `granted` BOOLEAN NOT NULL,

    PRIMARY KEY (`accountId`, `permission`, `effectiveAt`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Session` (
    `id` CHAR(36) NOT NULL,
    `digest` CHAR(64) NOT NULL,
    `accountId` CHAR(36) NOT NULL,
    `device` VARCHAR(200) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expiresAt` DATETIME(3) NOT NULL,
    `revokedAt` DATETIME(3) NULL,

    UNIQUE INDEX `Session_digest_key`(`digest`),
    INDEX `Session_accountId_revokedAt_idx`(`accountId`, `revokedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Challenge` (
    `id` CHAR(36) NOT NULL,
    `digest` CHAR(64) NOT NULL,
    `accountId` CHAR(36) NOT NULL,
    `purpose` ENUM('INITIAL_PASSWORD', 'VERIFY_EMAIL', 'CHANGE_PASSWORD', 'CHANGE_PHONE', 'CHANGE_USERNAME', 'EMAIL_RESET', 'MANUAL_RESET') NOT NULL,
    `value` VARCHAR(254) NULL,
    `recoveryRequestId` CHAR(36) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expiresAt` DATETIME(3) NOT NULL,
    `consumedAt` DATETIME(3) NULL,
    `revokedAt` DATETIME(3) NULL,

    UNIQUE INDEX `Challenge_digest_key`(`digest`),
    INDEX `Challenge_accountId_purpose_revokedAt_idx`(`accountId`, `purpose`, `revokedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProfilePhoto` (
    `accountId` CHAR(36) NOT NULL,
    `bytes` MEDIUMBLOB NOT NULL,
    `savedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`accountId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RecoveryAttempt` (
    `digest` CHAR(64) NOT NULL,
    `accountId` CHAR(36) NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `consumedAt` DATETIME(3) NULL,

    PRIMARY KEY (`digest`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RecoveryRequest` (
    `id` CHAR(36) NOT NULL,
    `accountId` CHAR(36) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `scenario` VARCHAR(32) NULL,
    `destinationChecked` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `decidedAt` DATETIME(3) NULL,

    INDEX `RecoveryRequest_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditEvent` (
    `id` CHAR(36) NOT NULL,
    `actorId` CHAR(36) NULL,
    `targetId` CHAR(36) NULL,
    `action` VARCHAR(48) NOT NULL,
    `outcome` VARCHAR(24) NOT NULL,
    `reason` VARCHAR(240) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditEvent_targetId_createdAt_idx`(`targetId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuthPolicy` (
    `id` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `RoleAssignment` ADD CONSTRAINT `RoleAssignment_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `Account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PermissionAssignment` ADD CONSTRAINT `PermissionAssignment_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `Account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Session` ADD CONSTRAINT `Session_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `Account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Challenge` ADD CONSTRAINT `Challenge_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `Account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Challenge` ADD CONSTRAINT `Challenge_recoveryRequestId_fkey` FOREIGN KEY (`recoveryRequestId`) REFERENCES `RecoveryRequest`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProfilePhoto` ADD CONSTRAINT `ProfilePhoto_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `Account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RecoveryAttempt` ADD CONSTRAINT `RecoveryAttempt_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `Account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RecoveryRequest` ADD CONSTRAINT `RecoveryRequest_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `Account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditEvent` ADD CONSTRAINT `AuditEvent_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `Account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditEvent` ADD CONSTRAINT `AuditEvent_targetId_fkey` FOREIGN KEY (`targetId`) REFERENCES `Account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
