-- D33. Login lama digantikan accounts, sessions, access_links, dan role_periods. Isinya sudah dicadangkan sebelum dihapus.
-- DropForeignKey
ALTER TABLE `transition_auditevent` DROP FOREIGN KEY `AuditEvent_actorId_fkey`;

-- DropForeignKey
ALTER TABLE `transition_auditevent` DROP FOREIGN KEY `AuditEvent_targetId_fkey`;

-- DropForeignKey
ALTER TABLE `transition_challenge` DROP FOREIGN KEY `Challenge_accountId_fkey`;

-- DropForeignKey
ALTER TABLE `transition_challenge` DROP FOREIGN KEY `Challenge_recoveryRequestId_fkey`;

-- DropForeignKey
ALTER TABLE `transition_permissionassignment` DROP FOREIGN KEY `PermissionAssignment_accountId_fkey`;

-- DropForeignKey
ALTER TABLE `transition_profilephoto` DROP FOREIGN KEY `ProfilePhoto_accountId_fkey`;

-- DropForeignKey
ALTER TABLE `transition_recoveryattempt` DROP FOREIGN KEY `RecoveryAttempt_accountId_fkey`;

-- DropForeignKey
ALTER TABLE `transition_recoveryrequest` DROP FOREIGN KEY `RecoveryRequest_accountId_fkey`;

-- DropForeignKey
ALTER TABLE `transition_roleassignment` DROP FOREIGN KEY `RoleAssignment_accountId_fkey`;

-- DropForeignKey
ALTER TABLE `transition_session` DROP FOREIGN KEY `Session_accountId_fkey`;

-- DropTable
DROP TABLE `transition_account`;

-- DropTable
DROP TABLE `transition_auditevent`;

-- DropTable
DROP TABLE `transition_authpolicy`;

-- DropTable
DROP TABLE `transition_challenge`;

-- DropTable
DROP TABLE `transition_permissionassignment`;

-- DropTable
DROP TABLE `transition_profilephoto`;

-- DropTable
DROP TABLE `transition_recoveryattempt`;

-- DropTable
DROP TABLE `transition_recoveryrequest`;

-- DropTable
DROP TABLE `transition_roleassignment`;

-- DropTable
DROP TABLE `transition_session`;

