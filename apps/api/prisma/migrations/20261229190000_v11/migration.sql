-- CreateTable
CREATE TABLE `accounts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `portal` VARCHAR(48) NOT NULL,
    `email_norm` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NULL,
    `phone_norm` VARCHAR(191) NULL,
    `display_name` VARCHAR(191) NOT NULL,
    `nickname` VARCHAR(191) NULL,
    `password_hash` VARCHAR(191) NULL,
    `password_set_at` DATETIME(3) NULL,
    `email_verified_at` DATETIME(3) NULL,
    `activated_at` DATETIME(3) NULL,
    `state` VARCHAR(48) NOT NULL,
    `session_epoch` INTEGER NOT NULL,

    UNIQUE INDEX `accounts_email_norm_key`(`email_norm`),
    UNIQUE INDEX `accounts_username_key`(`username`),
    INDEX `accounts_portal_state_idx`(`portal`, `state`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `login_identities` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `account_id` BIGINT UNSIGNED NOT NULL,
    `provider` VARCHAR(48) NOT NULL,
    `subject` VARCHAR(191) NOT NULL,
    `verified_at` DATETIME(3) NOT NULL,

    INDEX `login_identities_account_id_idx`(`account_id`),
    UNIQUE INDEX `login_identities_provider_subject_key`(`provider`, `subject`),
    UNIQUE INDEX `login_identities_account_id_provider_key`(`account_id`, `provider`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `access_links` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `account_id` BIGINT UNSIGNED NOT NULL,
    `purpose` VARCHAR(48) NOT NULL,
    `digest` CHAR(64) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `used_at` DATETIME(3) NULL,
    `revoked_at` DATETIME(3) NULL,
    `issued_by` BIGINT UNSIGNED NULL,
    `context` JSON NULL,

    UNIQUE INDEX `access_links_digest_key`(`digest`),
    INDEX `access_links_account_id_idx`(`account_id`),
    INDEX `access_links_issued_by_idx`(`issued_by`),
    INDEX `access_links_account_id_purpose_idx`(`account_id`, `purpose`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sessions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `account_id` BIGINT UNSIGNED NOT NULL,
    `digest` CHAR(64) NOT NULL,
    `epoch` INTEGER NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `revoked_at` DATETIME(3) NULL,
    `last_seen_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `sessions_digest_key`(`digest`),
    INDEX `sessions_account_id_idx`(`account_id`),
    INDEX `sessions_account_id_revoked_at_idx`(`account_id`, `revoked_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `role_periods` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `account_id` BIGINT UNSIGNED NOT NULL,
    `role` VARCHAR(48) NOT NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NULL,
    `reason` TEXT NOT NULL,
    `changed_by` BIGINT UNSIGNED NULL,

    INDEX `role_periods_account_id_idx`(`account_id`),
    INDEX `role_periods_changed_by_idx`(`changed_by`),
    INDEX `role_periods_account_id_starts_at_idx`(`account_id`, `starts_at`),
    INDEX `role_periods_role_ends_at_idx`(`role`, `ends_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `permissions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `code` VARCHAR(191) NOT NULL,
    `description` TEXT NOT NULL,

    UNIQUE INDEX `permissions_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `staff_grants` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `account_id` BIGINT UNSIGNED NOT NULL,
    `permission_id` BIGINT UNSIGNED NOT NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NULL,
    `granted_by` BIGINT UNSIGNED NOT NULL,

    INDEX `staff_grants_account_id_idx`(`account_id`),
    INDEX `staff_grants_permission_id_idx`(`permission_id`),
    INDEX `staff_grants_granted_by_idx`(`granted_by`),
    UNIQUE INDEX `staff_grants_account_id_permission_id_starts_at_key`(`account_id`, `permission_id`, `starts_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sanctions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `account_id` BIGINT UNSIGNED NOT NULL,
    `kind` VARCHAR(48) NOT NULL,
    `reason` TEXT NOT NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NULL,
    `lifted_at` DATETIME(3) NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,
    `evidence_id` BIGINT UNSIGNED NULL,

    INDEX `sanctions_account_id_idx`(`account_id`),
    INDEX `sanctions_actor_id_idx`(`actor_id`),
    INDEX `sanctions_evidence_id_idx`(`evidence_id`),
    INDEX `sanctions_account_id_starts_at_ends_at_idx`(`account_id`, `starts_at`, `ends_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `restrictions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `sanction_id` BIGINT UNSIGNED NOT NULL,
    `action` VARCHAR(48) NOT NULL,

    INDEX `restrictions_sanction_id_idx`(`sanction_id`),
    UNIQUE INDEX `restrictions_sanction_id_action_key`(`sanction_id`, `action`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `account_events` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `account_id` BIGINT UNSIGNED NOT NULL,
    `actor_id` BIGINT UNSIGNED NULL,
    `event` VARCHAR(48) NOT NULL,
    `reason` TEXT NULL,
    `occurred_at` DATETIME(3) NOT NULL,

    INDEX `account_events_account_id_idx`(`account_id`),
    INDEX `account_events_actor_id_idx`(`actor_id`),
    INDEX `account_events_account_id_occurred_at_idx`(`account_id`, `occurred_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `branches` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `region_id` BIGINT UNSIGNED NOT NULL,
    `address` TEXT NOT NULL,
    `status` VARCHAR(48) NOT NULL,

    UNIQUE INDEX `branches_code_key`(`code`),
    INDEX `branches_region_id_idx`(`region_id`),
    INDEX `branches_region_id_status_idx`(`region_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `branch_terms` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `branch_id` BIGINT UNSIGNED NOT NULL,
    `manager_id` BIGINT UNSIGNED NOT NULL,
    `mode` VARCHAR(48) NOT NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NULL,
    `reason` TEXT NOT NULL,

    INDEX `branch_terms_branch_id_idx`(`branch_id`),
    INDEX `branch_terms_manager_id_idx`(`manager_id`),
    INDEX `branch_terms_branch_id_ends_at_idx`(`branch_id`, `ends_at`),
    INDEX `branch_terms_manager_id_ends_at_idx`(`manager_id`, `ends_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `applications` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `source` VARCHAR(48) NOT NULL,
    `full_name` VARCHAR(191) NOT NULL,
    `phone_norm` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `submitted_by` BIGINT UNSIGNED NULL,
    `invited_by` BIGINT UNSIGNED NULL,
    `branch_id` BIGINT UNSIGNED NULL,
    `affiliation` VARCHAR(48) NOT NULL,
    `consent_at` DATETIME(3) NULL,
    `proof_id` BIGINT UNSIGNED NULL,
    `proof_required` BOOLEAN NOT NULL,
    `reviewed_by` BIGINT UNSIGNED NULL,
    `review_note` TEXT NULL,
    `reviewed_at` DATETIME(3) NULL,
    `status` VARCHAR(48) NOT NULL,
    `activated_account_id` BIGINT UNSIGNED NULL,

    UNIQUE INDEX `applications_activated_account_id_key`(`activated_account_id`),
    INDEX `applications_submitted_by_idx`(`submitted_by`),
    INDEX `applications_invited_by_idx`(`invited_by`),
    INDEX `applications_branch_id_idx`(`branch_id`),
    INDEX `applications_proof_id_idx`(`proof_id`),
    INDEX `applications_reviewed_by_idx`(`reviewed_by`),
    INDEX `applications_phone_norm_status_idx`(`phone_norm`, `status`),
    INDEX `applications_status_created_at_idx`(`status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `phone_claims` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `phone_norm` VARCHAR(191) NOT NULL,
    `application_id` BIGINT UNSIGNED NULL,
    `account_id` BIGINT UNSIGNED NULL,
    `state` VARCHAR(48) NOT NULL,
    `claimed_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `phone_claims_phone_norm_key`(`phone_norm`),
    INDEX `phone_claims_application_id_idx`(`application_id`),
    INDEX `phone_claims_account_id_idx`(`account_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `members` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `account_id` BIGINT UNSIGNED NOT NULL,
    `member_code` VARCHAR(191) NOT NULL,
    `joined_at` DATETIME(3) NOT NULL,
    `first_paid_at` DATETIME(3) NULL,
    `last_activity_at` DATETIME(3) NULL,
    `region_id` BIGINT UNSIGNED NULL,

    UNIQUE INDEX `members_account_id_key`(`account_id`),
    UNIQUE INDEX `members_member_code_key`(`member_code`),
    INDEX `members_region_id_idx`(`region_id`),
    INDEX `members_joined_at_idx`(`joined_at`),
    INDEX `members_last_activity_at_idx`(`last_activity_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `invitations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `mentor_id` BIGINT UNSIGNED NOT NULL,
    `invited_id` BIGINT UNSIGNED NOT NULL,
    `application_id` BIGINT UNSIGNED NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NULL,
    `end_reason` TEXT NULL,

    UNIQUE INDEX `invitations_application_id_key`(`application_id`),
    INDEX `invitations_mentor_id_idx`(`mentor_id`),
    INDEX `invitations_invited_id_idx`(`invited_id`),
    INDEX `invitations_mentor_id_ends_at_idx`(`mentor_id`, `ends_at`),
    INDEX `invitations_invited_id_ends_at_idx`(`invited_id`, `ends_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `placements` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `member_id` BIGINT UNSIGNED NOT NULL,
    `branch_id` BIGINT UNSIGNED NULL,
    `supervisor_id` BIGINT UNSIGNED NULL,
    `affiliation` VARCHAR(48) NOT NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NULL,
    `move_id` BIGINT UNSIGNED NULL,

    INDEX `placements_member_id_idx`(`member_id`),
    INDEX `placements_branch_id_idx`(`branch_id`),
    INDEX `placements_supervisor_id_idx`(`supervisor_id`),
    INDEX `placements_move_id_idx`(`move_id`),
    INDEX `placements_member_id_ends_at_idx`(`member_id`, `ends_at`),
    INDEX `placements_branch_id_ends_at_idx`(`branch_id`, `ends_at`),
    INDEX `placements_supervisor_id_ends_at_idx`(`supervisor_id`, `ends_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `move_requests` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `member_id` BIGINT UNSIGNED NOT NULL,
    `kind` VARCHAR(48) NOT NULL,
    `from_branch_id` BIGINT UNSIGNED NULL,
    `to_branch_id` BIGINT UNSIGNED NULL,
    `submitted_by` BIGINT UNSIGNED NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `decided_by` BIGINT UNSIGNED NULL,
    `effective_at` DATETIME(3) NULL,
    `reason` TEXT NULL,

    INDEX `move_requests_member_id_idx`(`member_id`),
    INDEX `move_requests_from_branch_id_idx`(`from_branch_id`),
    INDEX `move_requests_to_branch_id_idx`(`to_branch_id`),
    INDEX `move_requests_submitted_by_idx`(`submitted_by`),
    INDEX `move_requests_decided_by_idx`(`decided_by`),
    INDEX `move_requests_member_id_status_idx`(`member_id`, `status`),
    INDEX `move_requests_status_created_at_idx`(`status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `move_choices` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `request_id` BIGINT UNSIGNED NOT NULL,
    `member_id` BIGINT UNSIGNED NOT NULL,
    `action` VARCHAR(48) NOT NULL,
    `target_branch_id` BIGINT UNSIGNED NULL,
    `target_leader_id` BIGINT UNSIGNED NULL,

    INDEX `move_choices_request_id_idx`(`request_id`),
    INDEX `move_choices_member_id_idx`(`member_id`),
    INDEX `move_choices_target_branch_id_idx`(`target_branch_id`),
    INDEX `move_choices_target_leader_id_idx`(`target_leader_id`),
    UNIQUE INDEX `move_choices_request_id_member_id_key`(`request_id`, `member_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `parties` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `kind` VARCHAR(48) NOT NULL,
    `branch_id` BIGINT UNSIGNED NULL,
    `account_id` BIGINT UNSIGNED NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `state` VARCHAR(48) NOT NULL,

    UNIQUE INDEX `parties_branch_id_key`(`branch_id`),
    UNIQUE INDEX `parties_account_id_key`(`account_id`),
    UNIQUE INDEX `parties_code_key`(`code`),
    INDEX `parties_kind_state_idx`(`kind`, `state`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bank_accounts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `party_id` BIGINT UNSIGNED NOT NULL,
    `bank` VARCHAR(191) NOT NULL,
    `number_enc` TEXT NOT NULL,
    `holder` VARCHAR(191) NOT NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NULL,
    `verified_at` DATETIME(3) NULL,
    `status` VARCHAR(48) NOT NULL,

    INDEX `bank_accounts_party_id_idx`(`party_id`),
    INDEX `bank_accounts_party_id_status_idx`(`party_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `regions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `parent_id` BIGINT UNSIGNED NULL,
    `level` VARCHAR(48) NOT NULL,

    UNIQUE INDEX `regions_code_key`(`code`),
    INDEX `regions_parent_id_idx`(`parent_id`),
    INDEX `regions_parent_id_name_idx`(`parent_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `addresses` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `account_id` BIGINT UNSIGNED NOT NULL,
    `recipient` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `street` TEXT NOT NULL,
    `region_id` BIGINT UNSIGNED NOT NULL,
    `postcode` VARCHAR(191) NOT NULL,
    `notes` TEXT NULL,
    `is_default` BOOLEAN NOT NULL,

    INDEX `addresses_account_id_idx`(`account_id`),
    INDEX `addresses_region_id_idx`(`region_id`),
    INDEX `addresses_account_id_is_default_idx`(`account_id`, `is_default`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shipping_rates` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `region_id` BIGINT UNSIGNED NOT NULL,
    `fee` BIGINT NOT NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,

    INDEX `shipping_rates_region_id_idx`(`region_id`),
    INDEX `shipping_rates_actor_id_idx`(`actor_id`),
    UNIQUE INDEX `shipping_rates_region_id_starts_at_key`(`region_id`, `starts_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `policy_versions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `key_name` VARCHAR(191) NOT NULL,
    `rev` INTEGER NOT NULL,
    `value_json` JSON NOT NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,
    `reason` TEXT NOT NULL,

    INDEX `policy_versions_actor_id_idx`(`actor_id`),
    INDEX `policy_versions_key_name_starts_at_idx`(`key_name`, `starts_at`),
    UNIQUE INDEX `policy_versions_key_name_rev_key`(`key_name`, `rev`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cs_contacts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `party_id` BIGINT UNSIGNED NOT NULL,
    `context` VARCHAR(48) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `valid_from` DATETIME(3) NOT NULL,
    `valid_to` DATETIME(3) NULL,

    INDEX `cs_contacts_party_id_idx`(`party_id`),
    INDEX `cs_contacts_party_id_context_valid_to_idx`(`party_id`, `context`, `valid_to`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `categories` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `active` BOOLEAN NOT NULL,

    UNIQUE INDEX `categories_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `products` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `sku` VARCHAR(191) NOT NULL,
    `category_id` BIGINT UNSIGNED NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `photo_id` BIGINT UNSIGNED NULL,
    `low_limit` DECIMAL(18, 3) NOT NULL,
    `state` VARCHAR(48) NOT NULL,
    `visible_web` BOOLEAN NOT NULL,
    `visible_partner` BOOLEAN NOT NULL,

    UNIQUE INDEX `products_sku_key`(`sku`),
    INDEX `products_category_id_idx`(`category_id`),
    INDEX `products_photo_id_idx`(`photo_id`),
    INDEX `products_category_id_state_idx`(`category_id`, `state`),
    INDEX `products_name_idx`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `price_sets` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `product_id` BIGINT UNSIGNED NOT NULL,
    `rev` INTEGER NOT NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NULL,
    `published_by` BIGINT UNSIGNED NOT NULL,
    `status` VARCHAR(48) NOT NULL,

    INDEX `price_sets_product_id_idx`(`product_id`),
    INDEX `price_sets_published_by_idx`(`published_by`),
    INDEX `price_sets_product_id_starts_at_idx`(`product_id`, `starts_at`),
    UNIQUE INDEX `price_sets_product_id_rev_key`(`product_id`, `rev`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `price_values` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `price_set_id` BIGINT UNSIGNED NOT NULL,
    `tier` VARCHAR(48) NOT NULL,
    `amount` BIGINT NOT NULL,

    INDEX `price_values_price_set_id_idx`(`price_set_id`),
    UNIQUE INDEX `price_values_price_set_id_tier_key`(`price_set_id`, `tier`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bundles` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `seller_id` BIGINT UNSIGNED NOT NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `sent_at` DATETIME(3) NOT NULL,
    `status` VARCHAR(48) NOT NULL,

    INDEX `bundles_seller_id_idx`(`seller_id`),
    INDEX `bundles_actor_id_idx`(`actor_id`),
    INDEX `bundles_seller_id_sent_at_idx`(`seller_id`, `sent_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bundle_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `bundle_id` BIGINT UNSIGNED NOT NULL,
    `product_id` BIGINT UNSIGNED NOT NULL,
    `qty` DECIMAL(18, 3) NOT NULL,

    INDEX `bundle_lines_bundle_id_idx`(`bundle_id`),
    INDEX `bundle_lines_product_id_idx`(`product_id`),
    UNIQUE INDEX `bundle_lines_bundle_id_product_id_key`(`bundle_id`, `product_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bundle_targets` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `bundle_id` BIGINT UNSIGNED NOT NULL,
    `member_id` BIGINT UNSIGNED NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `viewed_at` DATETIME(3) NULL,
    `replied_at` DATETIME(3) NULL,
    `quote` JSON NOT NULL,

    INDEX `bundle_targets_bundle_id_idx`(`bundle_id`),
    INDEX `bundle_targets_member_id_idx`(`member_id`),
    INDEX `bundle_targets_member_id_status_idx`(`member_id`, `status`),
    UNIQUE INDEX `bundle_targets_bundle_id_member_id_key`(`bundle_id`, `member_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `carts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `account_id` BIGINT UNSIGNED NOT NULL,
    `seller_id` BIGINT UNSIGNED NOT NULL,
    `bundle_target_id` BIGINT UNSIGNED NULL,
    `status` VARCHAR(48) NOT NULL,

    INDEX `carts_account_id_idx`(`account_id`),
    INDEX `carts_seller_id_idx`(`seller_id`),
    INDEX `carts_bundle_target_id_idx`(`bundle_target_id`),
    INDEX `carts_account_id_status_idx`(`account_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cart_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `cart_id` BIGINT UNSIGNED NOT NULL,
    `product_id` BIGINT UNSIGNED NOT NULL,
    `price_id` BIGINT UNSIGNED NOT NULL,
    `qty` DECIMAL(18, 3) NOT NULL,

    INDEX `cart_lines_cart_id_idx`(`cart_id`),
    INDEX `cart_lines_product_id_idx`(`product_id`),
    INDEX `cart_lines_price_id_idx`(`price_id`),
    UNIQUE INDEX `cart_lines_cart_id_product_id_key`(`cart_id`, `product_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `promos` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `code` VARCHAR(191) NOT NULL,
    `state` VARCHAR(48) NOT NULL,
    `owner_id` BIGINT UNSIGNED NOT NULL,

    UNIQUE INDEX `promos_code_key`(`code`),
    INDEX `promos_owner_id_idx`(`owner_id`),
    INDEX `promos_state_idx`(`state`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `promo_versions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `promo_id` BIGINT UNSIGNED NOT NULL,
    `rev` INTEGER NOT NULL,
    `percent` DECIMAL(7, 4) NOT NULL,
    `cap` BIGINT NULL,
    `minimum_enabled` BOOLEAN NOT NULL,
    `minimum` BIGINT NULL,
    `all_products` BOOLEAN NOT NULL,
    `user_limit` INTEGER NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NOT NULL,

    INDEX `promo_versions_promo_id_idx`(`promo_id`),
    INDEX `promo_versions_starts_at_ends_at_idx`(`starts_at`, `ends_at`),
    UNIQUE INDEX `promo_versions_promo_id_rev_key`(`promo_id`, `rev`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `promo_roles` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `promo_version_id` BIGINT UNSIGNED NOT NULL,
    `audience` VARCHAR(48) NOT NULL,

    INDEX `promo_roles_promo_version_id_idx`(`promo_version_id`),
    UNIQUE INDEX `promo_roles_promo_version_id_audience_key`(`promo_version_id`, `audience`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `promo_products` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `promo_version_id` BIGINT UNSIGNED NOT NULL,
    `product_id` BIGINT UNSIGNED NOT NULL,

    INDEX `promo_products_promo_version_id_idx`(`promo_version_id`),
    INDEX `promo_products_product_id_idx`(`product_id`),
    UNIQUE INDEX `promo_products_promo_version_id_product_id_key`(`promo_version_id`, `product_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `promo_claims` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `promo_id` BIGINT UNSIGNED NOT NULL,
    `account_id` BIGINT UNSIGNED NOT NULL,
    `status` VARCHAR(48) NOT NULL,

    INDEX `promo_claims_promo_id_idx`(`promo_id`),
    INDEX `promo_claims_account_id_idx`(`account_id`),
    INDEX `promo_claims_promo_id_status_idx`(`promo_id`, `status`),
    UNIQUE INDEX `promo_claims_promo_id_account_id_key`(`promo_id`, `account_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `promo_uses` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `claim_id` BIGINT UNSIGNED NOT NULL,
    `promo_version_id` BIGINT UNSIGNED NOT NULL,
    `order_id` BIGINT UNSIGNED NOT NULL,
    `discount` BIGINT NOT NULL,
    `state` VARCHAR(48) NOT NULL,
    `held_at` DATETIME(3) NOT NULL,
    `used_at` DATETIME(3) NULL,
    `released_at` DATETIME(3) NULL,

    UNIQUE INDEX `promo_uses_order_id_key`(`order_id`),
    INDEX `promo_uses_claim_id_idx`(`claim_id`),
    INDEX `promo_uses_promo_version_id_idx`(`promo_version_id`),
    INDEX `promo_uses_claim_id_state_idx`(`claim_id`, `state`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `supply_requests` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `branch_id` BIGINT UNSIGNED NOT NULL,
    `buyer_id` BIGINT UNSIGNED NOT NULL,
    `decision` VARCHAR(48) NOT NULL,
    `state` VARCHAR(48) NOT NULL,
    `branch_actor` BIGINT UNSIGNED NULL,
    `central_actor` BIGINT UNSIGNED NULL,
    `shipping_fee` BIGINT NULL,
    `reason` TEXT NULL,
    `decided_at` DATETIME(3) NULL,

    INDEX `supply_requests_branch_id_idx`(`branch_id`),
    INDEX `supply_requests_buyer_id_idx`(`buyer_id`),
    INDEX `supply_requests_branch_actor_idx`(`branch_actor`),
    INDEX `supply_requests_central_actor_idx`(`central_actor`),
    INDEX `supply_requests_branch_id_state_idx`(`branch_id`, `state`),
    INDEX `supply_requests_buyer_id_created_at_idx`(`buyer_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `supply_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `request_id` BIGINT UNSIGNED NOT NULL,
    `product_id` BIGINT UNSIGNED NOT NULL,
    `requested` DECIMAL(18, 3) NOT NULL,
    `available_seen` DECIMAL(18, 3) NOT NULL,
    `shortage` DECIMAL(18, 3) NOT NULL,

    INDEX `supply_lines_request_id_idx`(`request_id`),
    INDEX `supply_lines_product_id_idx`(`product_id`),
    UNIQUE INDEX `supply_lines_request_id_product_id_key`(`request_id`, `product_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `orders` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `number` VARCHAR(191) NOT NULL,
    `channel` VARCHAR(48) NOT NULL,
    `pos_source` VARCHAR(48) NULL,
    `fulfillment_method` VARCHAR(48) NOT NULL,
    `pickup_snapshot` JSON NULL,
    `seller_id` BIGINT UNSIGNED NOT NULL,
    `buyer_id` BIGINT UNSIGNED NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,
    `tier` VARCHAR(48) NOT NULL,
    `role_at_order` VARCHAR(48) NULL,
    `branch_origin` BIGINT UNSIGNED NULL,
    `supply_id` BIGINT UNSIGNED NULL,
    `bundle_target_id` BIGINT UNSIGNED NULL,
    `cart_id` BIGINT UNSIGNED NULL,
    `state` VARCHAR(48) NOT NULL,
    `subtotal` BIGINT NOT NULL,
    `discount` BIGINT NOT NULL,
    `shipping` BIGINT NOT NULL,
    `credit_used` BIGINT NOT NULL,
    `total_due` BIGINT NOT NULL,
    `placed_at` DATETIME(3) NOT NULL,
    `return_policy_id` BIGINT UNSIGNED NULL,
    `completed_at` DATETIME(3) NULL,

    UNIQUE INDEX `orders_number_key`(`number`),
    UNIQUE INDEX `orders_supply_id_key`(`supply_id`),
    UNIQUE INDEX `orders_bundle_target_id_key`(`bundle_target_id`),
    UNIQUE INDEX `orders_cart_id_key`(`cart_id`),
    INDEX `orders_seller_id_idx`(`seller_id`),
    INDEX `orders_buyer_id_idx`(`buyer_id`),
    INDEX `orders_actor_id_idx`(`actor_id`),
    INDEX `orders_branch_origin_idx`(`branch_origin`),
    INDEX `orders_return_policy_id_idx`(`return_policy_id`),
    INDEX `orders_seller_id_state_placed_at_idx`(`seller_id`, `state`, `placed_at`),
    INDEX `orders_buyer_id_placed_at_idx`(`buyer_id`, `placed_at`),
    INDEX `orders_channel_placed_at_idx`(`channel`, `placed_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `order_id` BIGINT UNSIGNED NOT NULL,
    `seq` INTEGER NOT NULL,
    `product_id` BIGINT UNSIGNED NOT NULL,
    `price_id` BIGINT UNSIGNED NOT NULL,
    `sku_name` VARCHAR(191) NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `qty` DECIMAL(18, 3) NOT NULL,
    `standard_price` BIGINT NOT NULL,
    `buy_price` BIGINT NOT NULL,
    `allocated_discount` BIGINT NOT NULL,
    `net` BIGINT NOT NULL,
    `cost_at_quote` DECIMAL(28, 8) NOT NULL,

    INDEX `order_lines_order_id_idx`(`order_id`),
    INDEX `order_lines_product_id_idx`(`product_id`),
    INDEX `order_lines_price_id_idx`(`price_id`),
    INDEX `order_lines_product_id_order_id_idx`(`product_id`, `order_id`),
    UNIQUE INDEX `order_lines_order_id_seq_key`(`order_id`, `seq`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shipping_quotes` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `order_id` BIGINT UNSIGNED NOT NULL,
    `rev` INTEGER NOT NULL,
    `rate_id` BIGINT UNSIGNED NULL,
    `address_snapshot` JSON NOT NULL,
    `base_fee` BIGINT NOT NULL,
    `final_fee` BIGINT NOT NULL,
    `reason` TEXT NULL,
    `changed_by` BIGINT UNSIGNED NOT NULL,
    `accepted_at` DATETIME(3) NULL,

    INDEX `shipping_quotes_order_id_idx`(`order_id`),
    INDEX `shipping_quotes_rate_id_idx`(`rate_id`),
    INDEX `shipping_quotes_changed_by_idx`(`changed_by`),
    UNIQUE INDEX `shipping_quotes_order_id_rev_key`(`order_id`, `rev`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_events` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `order_id` BIGINT UNSIGNED NOT NULL,
    `prev` VARCHAR(48) NULL,
    `next` VARCHAR(48) NOT NULL,
    `reason` TEXT NULL,
    `actor_id` BIGINT UNSIGNED NULL,
    `at_time` DATETIME(3) NOT NULL,

    INDEX `order_events_order_id_idx`(`order_id`),
    INDEX `order_events_actor_id_idx`(`actor_id`),
    INDEX `order_events_order_id_at_time_idx`(`order_id`, `at_time`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `invoices` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `order_id` BIGINT UNSIGNED NOT NULL,
    `number` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(48) NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `issued_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `invoices_order_id_key`(`order_id`),
    UNIQUE INDEX `invoices_number_key`(`number`),
    INDEX `invoices_status_issued_at_idx`(`status`, `issued_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `invoice_revisions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `invoice_id` BIGINT UNSIGNED NOT NULL,
    `rev` INTEGER NOT NULL,
    `bank_id` BIGINT UNSIGNED NULL,
    `shipping_quote_id` BIGINT UNSIGNED NULL,
    `snapshot` JSON NOT NULL,
    `due` BIGINT NOT NULL,
    `doc_id` BIGINT UNSIGNED NULL,
    `status` VARCHAR(48) NOT NULL,
    `issued_at` DATETIME(3) NOT NULL,

    INDEX `invoice_revisions_invoice_id_idx`(`invoice_id`),
    INDEX `invoice_revisions_bank_id_idx`(`bank_id`),
    INDEX `invoice_revisions_shipping_quote_id_idx`(`shipping_quote_id`),
    INDEX `invoice_revisions_doc_id_idx`(`doc_id`),
    INDEX `invoice_revisions_status_issued_at_idx`(`status`, `issued_at`),
    UNIQUE INDEX `invoice_revisions_invoice_id_rev_key`(`invoice_id`, `rev`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_proofs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `revision_id` BIGINT UNSIGNED NOT NULL,
    `file_id` BIGINT UNSIGNED NOT NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,
    `stated_amount` BIGINT NULL,
    `uploaded_at` DATETIME(3) NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `reviewed_by` BIGINT UNSIGNED NULL,
    `reviewed_at` DATETIME(3) NULL,
    `reason` TEXT NULL,

    INDEX `payment_proofs_revision_id_idx`(`revision_id`),
    INDEX `payment_proofs_file_id_idx`(`file_id`),
    INDEX `payment_proofs_actor_id_idx`(`actor_id`),
    INDEX `payment_proofs_reviewed_by_idx`(`reviewed_by`),
    INDEX `payment_proofs_revision_id_status_idx`(`revision_id`, `status`),
    INDEX `payment_proofs_status_uploaded_at_idx`(`status`, `uploaded_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bank_entries` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `bank_id` BIGINT UNSIGNED NOT NULL,
    `external_ref` VARCHAR(191) NOT NULL,
    `direction` VARCHAR(48) NOT NULL,
    `amount` BIGINT NOT NULL,
    `occurred_at` DATETIME(3) NOT NULL,
    `source` VARCHAR(48) NOT NULL,
    `imported_by` BIGINT UNSIGNED NOT NULL,

    INDEX `bank_entries_bank_id_idx`(`bank_id`),
    INDEX `bank_entries_imported_by_idx`(`imported_by`),
    INDEX `bank_entries_bank_id_occurred_at_idx`(`bank_id`, `occurred_at`),
    UNIQUE INDEX `bank_entries_bank_id_external_ref_key`(`bank_id`, `external_ref`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `settlements` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `invoice_id` BIGINT UNSIGNED NOT NULL,
    `revision_id` BIGINT UNSIGNED NOT NULL,
    `proof_id` BIGINT UNSIGNED NULL,
    `bank_entry_id` BIGINT UNSIGNED NULL,
    `method` VARCHAR(48) NOT NULL,
    `cash_amount` BIGINT NOT NULL,
    `credit_amount` BIGINT NOT NULL,
    `verified_by` BIGINT UNSIGNED NOT NULL,
    `paid_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `settlements_invoice_id_key`(`invoice_id`),
    UNIQUE INDEX `settlements_revision_id_key`(`revision_id`),
    UNIQUE INDEX `settlements_proof_id_key`(`proof_id`),
    UNIQUE INDEX `settlements_bank_entry_id_key`(`bank_entry_id`),
    INDEX `settlements_verified_by_idx`(`verified_by`),
    INDEX `settlements_paid_at_idx`(`paid_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `exceptions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `kind` VARCHAR(48) NOT NULL,
    `invoice_id` BIGINT UNSIGNED NULL,
    `entry_id` BIGINT UNSIGNED NULL,
    `credit_id` BIGINT UNSIGNED NULL,
    `status` VARCHAR(48) NOT NULL,
    `amount` BIGINT NULL,
    `owner_id` BIGINT UNSIGNED NOT NULL,
    `reason` TEXT NOT NULL,
    `resolved_by` BIGINT UNSIGNED NULL,
    `resolved_at` DATETIME(3) NULL,

    INDEX `exceptions_invoice_id_idx`(`invoice_id`),
    INDEX `exceptions_entry_id_idx`(`entry_id`),
    INDEX `exceptions_credit_id_idx`(`credit_id`),
    INDEX `exceptions_owner_id_idx`(`owner_id`),
    INDEX `exceptions_resolved_by_idx`(`resolved_by`),
    INDEX `exceptions_owner_id_status_idx`(`owner_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shipments` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `order_id` BIGINT UNSIGNED NOT NULL,
    `method` VARCHAR(48) NOT NULL,
    `courier` VARCHAR(191) NULL,
    `tracking` VARCHAR(191) NULL,
    `handed_at` DATETIME(3) NULL,
    `received_at` DATETIME(3) NULL,
    `receiver` VARCHAR(191) NULL,
    `evidence_id` BIGINT UNSIGNED NULL,
    `status` VARCHAR(48) NOT NULL,

    INDEX `shipments_order_id_idx`(`order_id`),
    INDEX `shipments_evidence_id_idx`(`evidence_id`),
    INDEX `shipments_order_id_status_idx`(`order_id`, `status`),
    INDEX `shipments_tracking_idx`(`tracking`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shipment_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `shipment_id` BIGINT UNSIGNED NOT NULL,
    `line_id` BIGINT UNSIGNED NOT NULL,
    `sent_qty` DECIMAL(18, 3) NOT NULL,
    `received_qty` DECIMAL(18, 3) NOT NULL,

    INDEX `shipment_lines_shipment_id_idx`(`shipment_id`),
    INDEX `shipment_lines_line_id_idx`(`line_id`),
    UNIQUE INDEX `shipment_lines_shipment_id_line_id_key`(`shipment_id`, `line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_books` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `party_id` BIGINT UNSIGNED NOT NULL,
    `opened_at` DATETIME(3) NOT NULL,
    `last_count_at` DATETIME(3) NULL,
    `status` VARCHAR(48) NOT NULL,

    UNIQUE INDEX `stock_books_party_id_key`(`party_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `balances` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `book_id` BIGINT UNSIGNED NOT NULL,
    `product_id` BIGINT UNSIGNED NOT NULL,
    `good` DECIMAL(18, 3) NOT NULL,
    `held` DECIMAL(18, 3) NOT NULL,
    `quarantine` DECIMAL(18, 3) NOT NULL,
    `carrying_value` DECIMAL(28, 8) NOT NULL,
    `avg_cost` DECIMAL(28, 8) NOT NULL,
    `blocked` BOOLEAN NOT NULL,

    INDEX `balances_book_id_idx`(`book_id`),
    INDEX `balances_product_id_idx`(`product_id`),
    INDEX `balances_product_id_book_id_idx`(`product_id`, `book_id`),
    UNIQUE INDEX `balances_book_id_product_id_key`(`book_id`, `product_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reservations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `line_id` BIGINT UNSIGNED NOT NULL,
    `balance_id` BIGINT UNSIGNED NOT NULL,
    `qty` DECIMAL(18, 3) NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `reserved_at` DATETIME(3) NOT NULL,
    `ended_at` DATETIME(3) NULL,

    UNIQUE INDEX `reservations_line_id_key`(`line_id`),
    INDEX `reservations_balance_id_idx`(`balance_id`),
    INDEX `reservations_balance_id_status_idx`(`balance_id`, `status`),
    INDEX `reservations_status_reserved_at_idx`(`status`, `reserved_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_counts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `book_id` BIGINT UNSIGNED NOT NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `started_at` DATETIME(3) NOT NULL,
    `posted_at` DATETIME(3) NULL,

    INDEX `stock_counts_book_id_idx`(`book_id`),
    INDEX `stock_counts_actor_id_idx`(`actor_id`),
    INDEX `stock_counts_book_id_status_idx`(`book_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `count_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `count_id` BIGINT UNSIGNED NOT NULL,
    `balance_id` BIGINT UNSIGNED NOT NULL,
    `expected` DECIMAL(18, 3) NOT NULL,
    `actual` DECIMAL(18, 3) NOT NULL,
    `balance_version` INTEGER NOT NULL,
    `reason` TEXT NULL,
    `linked_sale_id` BIGINT UNSIGNED NULL,

    INDEX `count_lines_count_id_idx`(`count_id`),
    INDEX `count_lines_balance_id_idx`(`balance_id`),
    INDEX `count_lines_linked_sale_id_idx`(`linked_sale_id`),
    UNIQUE INDEX `count_lines_count_id_balance_id_key`(`count_id`, `balance_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_moves` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `balance_id` BIGINT UNSIGNED NOT NULL,
    `event_key` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(48) NOT NULL,
    `delta_good` DECIMAL(18, 3) NOT NULL,
    `delta_held` DECIMAL(18, 3) NOT NULL,
    `delta_quarantine` DECIMAL(18, 3) NOT NULL,
    `delta_value` DECIMAL(28, 8) NOT NULL,
    `before_avg` DECIMAL(28, 8) NOT NULL,
    `after_avg` DECIMAL(28, 8) NOT NULL,
    `at_time` DATETIME(3) NOT NULL,
    `actor_id` BIGINT UNSIGNED NULL,
    `sale_line_id` BIGINT UNSIGNED NULL,
    `receipt_line_id` BIGINT UNSIGNED NULL,
    `count_line_id` BIGINT UNSIGNED NULL,
    `return_line_id` BIGINT UNSIGNED NULL,
    `reverses_id` BIGINT UNSIGNED NULL,
    `reason` TEXT NULL,

    UNIQUE INDEX `stock_moves_event_key_key`(`event_key`),
    INDEX `stock_moves_balance_id_idx`(`balance_id`),
    INDEX `stock_moves_actor_id_idx`(`actor_id`),
    INDEX `stock_moves_sale_line_id_idx`(`sale_line_id`),
    INDEX `stock_moves_receipt_line_id_idx`(`receipt_line_id`),
    INDEX `stock_moves_count_line_id_idx`(`count_line_id`),
    INDEX `stock_moves_return_line_id_idx`(`return_line_id`),
    INDEX `stock_moves_reverses_id_idx`(`reverses_id`),
    INDEX `stock_moves_balance_id_at_time_idx`(`balance_id`, `at_time`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cost_issues` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `line_id` BIGINT UNSIGNED NOT NULL,
    `move_id` BIGINT UNSIGNED NOT NULL,
    `qty` DECIMAL(18, 3) NOT NULL,
    `unit_cost` DECIMAL(28, 8) NOT NULL,
    `total_cost` DECIMAL(28, 8) NOT NULL,
    `issued_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cost_issues_move_id_key`(`move_id`),
    INDEX `cost_issues_line_id_idx`(`line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `returns` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `number` VARCHAR(191) NOT NULL,
    `order_id` BIGINT UNSIGNED NOT NULL,
    `requester_id` BIGINT UNSIGNED NOT NULL,
    `reason` VARCHAR(48) NOT NULL,
    `note` TEXT NULL,
    `status` VARCHAR(48) NOT NULL,
    `decision` VARCHAR(48) NULL,
    `decided_by` BIGINT UNSIGNED NULL,
    `decided_at` DATETIME(3) NULL,
    `resolution_note` TEXT NULL,
    `requested_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `returns_number_key`(`number`),
    INDEX `returns_order_id_idx`(`order_id`),
    INDEX `returns_requester_id_idx`(`requester_id`),
    INDEX `returns_decided_by_idx`(`decided_by`),
    INDEX `returns_order_id_status_idx`(`order_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `return_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `return_id` BIGINT UNSIGNED NOT NULL,
    `order_line_id` BIGINT UNSIGNED NOT NULL,
    `requested` DECIMAL(18, 3) NOT NULL,
    `accepted` DECIMAL(18, 3) NOT NULL,
    `received` DECIMAL(18, 3) NOT NULL,
    `sellable` DECIMAL(18, 3) NOT NULL,
    `damaged` DECIMAL(18, 3) NOT NULL,
    `net_share` BIGINT NOT NULL,
    `promo_share` BIGINT NOT NULL,

    INDEX `return_lines_return_id_idx`(`return_id`),
    INDEX `return_lines_order_line_id_idx`(`order_line_id`),
    UNIQUE INDEX `return_lines_return_id_order_line_id_key`(`return_id`, `order_line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `replacements` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `return_line_id` BIGINT UNSIGNED NOT NULL,
    `product_id` BIGINT UNSIGNED NOT NULL,
    `qty` DECIMAL(18, 3) NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `sent_at` DATETIME(3) NULL,
    `received_at` DATETIME(3) NULL,
    `shipment_ref` VARCHAR(191) NULL,

    INDEX `replacements_return_line_id_idx`(`return_line_id`),
    INDEX `replacements_product_id_idx`(`product_id`),
    INDEX `replacements_return_line_id_status_idx`(`return_line_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `refunds` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `order_id` BIGINT UNSIGNED NULL,
    `return_id` BIGINT UNSIGNED NULL,
    `po_id` BIGINT UNSIGNED NULL,
    `payer_id` BIGINT UNSIGNED NOT NULL,
    `recipient_id` BIGINT UNSIGNED NOT NULL,
    `amount` BIGINT NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `due_at` DATETIME(3) NULL,
    `settled_at` DATETIME(3) NULL,
    `bank_entry_id` BIGINT UNSIGNED NULL,
    `evidence_id` BIGINT UNSIGNED NULL,
    `reason` TEXT NOT NULL,

    UNIQUE INDEX `refunds_bank_entry_id_key`(`bank_entry_id`),
    INDEX `refunds_order_id_idx`(`order_id`),
    INDEX `refunds_return_id_idx`(`return_id`),
    INDEX `refunds_po_id_idx`(`po_id`),
    INDEX `refunds_payer_id_idx`(`payer_id`),
    INDEX `refunds_recipient_id_idx`(`recipient_id`),
    INDEX `refunds_evidence_id_idx`(`evidence_id`),
    INDEX `refunds_payer_id_status_idx`(`payer_id`, `status`),
    INDEX `refunds_recipient_id_status_idx`(`recipient_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `potential_entries` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `party_id` BIGINT UNSIGNED NOT NULL,
    `order_line_id` BIGINT UNSIGNED NOT NULL,
    `event_key` VARCHAR(191) NOT NULL,
    `return_line_id` BIGINT UNSIGNED NULL,
    `quantity_delta` DECIMAL(18, 3) NOT NULL,
    `amount_delta` BIGINT NOT NULL,
    `effective_at` DATETIME(3) NOT NULL,
    `reverses_id` BIGINT UNSIGNED NULL,

    UNIQUE INDEX `potential_entries_event_key_key`(`event_key`),
    INDEX `potential_entries_party_id_idx`(`party_id`),
    INDEX `potential_entries_order_line_id_idx`(`order_line_id`),
    INDEX `potential_entries_return_line_id_idx`(`return_line_id`),
    INDEX `potential_entries_reverses_id_idx`(`reverses_id`),
    INDEX `potential_entries_party_id_effective_at_idx`(`party_id`, `effective_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `credit_lots` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `branch_id` BIGINT UNSIGNED NOT NULL,
    `order_line_id` BIGINT UNSIGNED NOT NULL,
    `use_id` BIGINT UNSIGNED NOT NULL,
    `amount` BIGINT NOT NULL,
    `state` VARCHAR(48) NOT NULL,
    `earned_at` DATETIME(3) NULL,

    UNIQUE INDEX `credit_lots_order_line_id_key`(`order_line_id`),
    INDEX `credit_lots_branch_id_idx`(`branch_id`),
    INDEX `credit_lots_use_id_idx`(`use_id`),
    INDEX `credit_lots_branch_id_state_earned_at_idx`(`branch_id`, `state`, `earned_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `credit_allocations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `lot_id` BIGINT UNSIGNED NOT NULL,
    `restock_id` BIGINT UNSIGNED NOT NULL,
    `amount` BIGINT NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `held_at` DATETIME(3) NOT NULL,
    `used_at` DATETIME(3) NULL,
    `released_at` DATETIME(3) NULL,

    INDEX `credit_allocations_lot_id_idx`(`lot_id`),
    INDEX `credit_allocations_restock_id_idx`(`restock_id`),
    INDEX `credit_allocations_restock_id_status_idx`(`restock_id`, `status`),
    UNIQUE INDEX `credit_allocations_lot_id_restock_id_key`(`lot_id`, `restock_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `credit_events` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lot_id` BIGINT UNSIGNED NOT NULL,
    `allocation_id` BIGINT UNSIGNED NULL,
    `return_line_id` BIGINT UNSIGNED NULL,
    `event_key` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(48) NOT NULL,
    `delta_right` BIGINT NOT NULL,
    `delta_held` BIGINT NOT NULL,
    `delta_used` BIGINT NOT NULL,
    `at_time` DATETIME(3) NOT NULL,
    `reason` TEXT NULL,

    UNIQUE INDEX `credit_events_event_key_key`(`event_key`),
    INDEX `credit_events_lot_id_idx`(`lot_id`),
    INDEX `credit_events_allocation_id_idx`(`allocation_id`),
    INDEX `credit_events_return_line_id_idx`(`return_line_id`),
    INDEX `credit_events_lot_id_at_time_idx`(`lot_id`, `at_time`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `expenses` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `party_id` BIGINT UNSIGNED NOT NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `amount` BIGINT NOT NULL,
    `occurred_at` DATETIME(3) NOT NULL,
    `note` TEXT NULL,
    `proof_id` BIGINT UNSIGNED NULL,
    `order_id` BIGINT UNSIGNED NULL,
    `bank_entry_id` BIGINT UNSIGNED NULL,

    UNIQUE INDEX `expenses_bank_entry_id_key`(`bank_entry_id`),
    INDEX `expenses_party_id_idx`(`party_id`),
    INDEX `expenses_actor_id_idx`(`actor_id`),
    INDEX `expenses_proof_id_idx`(`proof_id`),
    INDEX `expenses_order_id_idx`(`order_id`),
    INDEX `expenses_party_id_occurred_at_idx`(`party_id`, `occurred_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `money_events` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `party_id` BIGINT UNSIGNED NOT NULL,
    `category` VARCHAR(48) NOT NULL,
    `event_key` VARCHAR(191) NOT NULL,
    `delta` BIGINT NOT NULL,
    `occurred_at` DATETIME(3) NOT NULL,
    `order_id` BIGINT UNSIGNED NULL,
    `settlement_id` BIGINT UNSIGNED NULL,
    `po_payment_id` BIGINT UNSIGNED NULL,
    `expense_id` BIGINT UNSIGNED NULL,
    `refund_id` BIGINT UNSIGNED NULL,
    `credit_event_id` BIGINT UNSIGNED NULL,
    `reversal_id` BIGINT UNSIGNED NULL,

    UNIQUE INDEX `money_events_event_key_key`(`event_key`),
    INDEX `money_events_party_id_idx`(`party_id`),
    INDEX `money_events_order_id_idx`(`order_id`),
    INDEX `money_events_settlement_id_idx`(`settlement_id`),
    INDEX `money_events_po_payment_id_idx`(`po_payment_id`),
    INDEX `money_events_expense_id_idx`(`expense_id`),
    INDEX `money_events_refund_id_idx`(`refund_id`),
    INDEX `money_events_credit_event_id_idx`(`credit_event_id`),
    INDEX `money_events_reversal_id_idx`(`reversal_id`),
    INDEX `money_events_party_id_category_occurred_at_idx`(`party_id`, `category`, `occurred_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `suppliers` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `party_id` BIGINT UNSIGNED NOT NULL,
    `supplier_no` VARCHAR(191) NOT NULL,
    `contact_name` VARCHAR(191) NOT NULL,
    `whatsapp` VARCHAR(191) NULL,
    `terms` TEXT NULL,
    `status` VARCHAR(48) NOT NULL,

    UNIQUE INDEX `suppliers_party_id_key`(`party_id`),
    UNIQUE INDEX `suppliers_supplier_no_key`(`supplier_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `supplier_items` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `supplier_id` BIGINT UNSIGNED NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `available` DECIMAL(18, 3) NULL,
    `photo_id` BIGINT UNSIGNED NULL,
    `status` VARCHAR(48) NOT NULL,
    `created_by` BIGINT UNSIGNED NOT NULL,

    INDEX `supplier_items_supplier_id_idx`(`supplier_id`),
    INDEX `supplier_items_photo_id_idx`(`photo_id`),
    INDEX `supplier_items_created_by_idx`(`created_by`),
    INDEX `supplier_items_supplier_id_status_idx`(`supplier_id`, `status`),
    UNIQUE INDEX `supplier_items_supplier_id_code_key`(`supplier_id`, `code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `supplier_prices` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `item_id` BIGINT UNSIGNED NOT NULL,
    `price` BIGINT NOT NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,

    INDEX `supplier_prices_item_id_idx`(`item_id`),
    INDEX `supplier_prices_actor_id_idx`(`actor_id`),
    UNIQUE INDEX `supplier_prices_item_id_starts_at_key`(`item_id`, `starts_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sourcing_links` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `item_id` BIGINT UNSIGNED NOT NULL,
    `product_id` BIGINT UNSIGNED NOT NULL,
    `units_per_pack` DECIMAL(28, 8) NOT NULL,
    `valid_from` DATETIME(3) NOT NULL,
    `valid_to` DATETIME(3) NULL,
    `approved_by` BIGINT UNSIGNED NOT NULL,

    INDEX `sourcing_links_item_id_idx`(`item_id`),
    INDEX `sourcing_links_product_id_idx`(`product_id`),
    INDEX `sourcing_links_approved_by_idx`(`approved_by`),
    INDEX `sourcing_links_product_id_valid_to_idx`(`product_id`, `valid_to`),
    UNIQUE INDEX `sourcing_links_item_id_valid_from_key`(`item_id`, `valid_from`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `offers` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `supplier_id` BIGINT UNSIGNED NOT NULL,
    `number` VARCHAR(191) NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `submitted_at` DATETIME(3) NOT NULL,
    `reviewed_by` BIGINT UNSIGNED NULL,
    `response_note` TEXT NULL,

    UNIQUE INDEX `offers_number_key`(`number`),
    INDEX `offers_supplier_id_idx`(`supplier_id`),
    INDEX `offers_reviewed_by_idx`(`reviewed_by`),
    INDEX `offers_supplier_id_status_idx`(`supplier_id`, `status`),
    INDEX `offers_status_submitted_at_idx`(`status`, `submitted_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `offer_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `offer_id` BIGINT UNSIGNED NOT NULL,
    `item_id` BIGINT UNSIGNED NOT NULL,
    `price_id` BIGINT UNSIGNED NOT NULL,
    `qty` DECIMAL(18, 3) NOT NULL,
    `unit_price` BIGINT NOT NULL,
    `note` TEXT NULL,

    INDEX `offer_lines_offer_id_idx`(`offer_id`),
    INDEX `offer_lines_item_id_idx`(`item_id`),
    INDEX `offer_lines_price_id_idx`(`price_id`),
    UNIQUE INDEX `offer_lines_offer_id_item_id_key`(`offer_id`, `item_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `purchase_orders` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `number` VARCHAR(191) NOT NULL,
    `supplier_id` BIGINT UNSIGNED NOT NULL,
    `offer_id` BIGINT UNSIGNED NULL,
    `buyer_party_id` BIGINT UNSIGNED NOT NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `ordered_at` DATETIME(3) NOT NULL,
    `last_receipt_at` DATETIME(3) NULL,
    `closed_at` DATETIME(3) NULL,

    UNIQUE INDEX `purchase_orders_number_key`(`number`),
    UNIQUE INDEX `purchase_orders_offer_id_key`(`offer_id`),
    INDEX `purchase_orders_supplier_id_idx`(`supplier_id`),
    INDEX `purchase_orders_buyer_party_id_idx`(`buyer_party_id`),
    INDEX `purchase_orders_actor_id_idx`(`actor_id`),
    INDEX `purchase_orders_supplier_id_status_idx`(`supplier_id`, `status`),
    INDEX `purchase_orders_status_last_receipt_at_idx`(`status`, `last_receipt_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `po_versions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `po_id` BIGINT UNSIGNED NOT NULL,
    `rev` INTEGER NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `total` BIGINT NOT NULL,
    `notes` TEXT NULL,
    `change_reason` TEXT NULL,
    `promised_at` DATETIME(3) NULL,
    `approved_at` DATETIME(3) NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,
    `doc_id` BIGINT UNSIGNED NULL,

    INDEX `po_versions_po_id_idx`(`po_id`),
    INDEX `po_versions_actor_id_idx`(`actor_id`),
    INDEX `po_versions_doc_id_idx`(`doc_id`),
    UNIQUE INDEX `po_versions_po_id_rev_key`(`po_id`, `rev`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `po_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `po_id` BIGINT UNSIGNED NOT NULL,
    `line_no` INTEGER NOT NULL,
    `item_id` BIGINT UNSIGNED NOT NULL,
    `sourcing_link_id` BIGINT UNSIGNED NULL,

    INDEX `po_lines_po_id_idx`(`po_id`),
    INDEX `po_lines_item_id_idx`(`item_id`),
    INDEX `po_lines_sourcing_link_id_idx`(`sourcing_link_id`),
    UNIQUE INDEX `po_lines_po_id_line_no_key`(`po_id`, `line_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `po_version_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `po_version_id` BIGINT UNSIGNED NOT NULL,
    `po_line_id` BIGINT UNSIGNED NOT NULL,
    `ordered` DECIMAL(18, 3) NOT NULL,
    `unit_price` BIGINT NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `conversion` DECIMAL(28, 8) NOT NULL,

    INDEX `po_version_lines_po_version_id_idx`(`po_version_id`),
    INDEX `po_version_lines_po_line_id_idx`(`po_line_id`),
    UNIQUE INDEX `po_version_lines_po_version_id_po_line_id_key`(`po_version_id`, `po_line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `receipts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `po_id` BIGINT UNSIGNED NOT NULL,
    `version_id` BIGINT UNSIGNED NOT NULL,
    `event_key` VARCHAR(191) NOT NULL,
    `received_by` BIGINT UNSIGNED NOT NULL,
    `received_at` DATETIME(3) NOT NULL,
    `note` TEXT NULL,

    UNIQUE INDEX `receipts_event_key_key`(`event_key`),
    INDEX `receipts_po_id_idx`(`po_id`),
    INDEX `receipts_version_id_idx`(`version_id`),
    INDEX `receipts_received_by_idx`(`received_by`),
    INDEX `receipts_po_id_received_at_idx`(`po_id`, `received_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `receipt_lines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `receipt_id` BIGINT UNSIGNED NOT NULL,
    `version_line_id` BIGINT UNSIGNED NOT NULL,
    `qty` DECIMAL(18, 3) NOT NULL,
    `good` DECIMAL(18, 3) NOT NULL,
    `damaged` DECIMAL(18, 3) NOT NULL,
    `acquisition_cost` DECIMAL(28, 8) NOT NULL,

    INDEX `receipt_lines_receipt_id_idx`(`receipt_id`),
    INDEX `receipt_lines_version_line_id_idx`(`version_line_id`),
    UNIQUE INDEX `receipt_lines_receipt_id_version_line_id_key`(`receipt_id`, `version_line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `po_closures` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `po_id` BIGINT UNSIGNED NOT NULL,
    `kind` VARCHAR(48) NOT NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,
    `remaining_received` BOOLEAN NOT NULL,
    `note` TEXT NULL,
    `closed_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `po_closures_po_id_key`(`po_id`),
    INDEX `po_closures_actor_id_idx`(`actor_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `closed_quantities` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `closure_id` BIGINT UNSIGNED NOT NULL,
    `po_line_id` BIGINT UNSIGNED NOT NULL,
    `qty` DECIMAL(18, 3) NOT NULL,

    INDEX `closed_quantities_closure_id_idx`(`closure_id`),
    INDEX `closed_quantities_po_line_id_idx`(`po_line_id`),
    UNIQUE INDEX `closed_quantities_closure_id_po_line_id_key`(`closure_id`, `po_line_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `po_payments` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `po_id` BIGINT UNSIGNED NOT NULL,
    `bank_entry_id` BIGINT UNSIGNED NULL,
    `destination_id` BIGINT UNSIGNED NOT NULL,
    `proof_id` BIGINT UNSIGNED NULL,
    `amount` BIGINT NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `paid_at` DATETIME(3) NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,

    UNIQUE INDEX `po_payments_bank_entry_id_key`(`bank_entry_id`),
    INDEX `po_payments_po_id_idx`(`po_id`),
    INDEX `po_payments_destination_id_idx`(`destination_id`),
    INDEX `po_payments_proof_id_idx`(`proof_id`),
    INDEX `po_payments_actor_id_idx`(`actor_id`),
    INDEX `po_payments_po_id_status_idx`(`po_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reason_codes` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `code` VARCHAR(191) NOT NULL,
    `rev` INTEGER NOT NULL,
    `label` VARCHAR(191) NOT NULL,
    `group_code` VARCHAR(191) NOT NULL,
    `effect` VARCHAR(48) NOT NULL,
    `exclusive_group` VARCHAR(191) NULL,
    `active` BOOLEAN NOT NULL,

    UNIQUE INDEX `reason_codes_code_rev_key`(`code`, `rev`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `closure_reasons` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `closure_id` BIGINT UNSIGNED NOT NULL,
    `reason_id` BIGINT UNSIGNED NOT NULL,
    `text_value` TEXT NULL,

    INDEX `closure_reasons_closure_id_idx`(`closure_id`),
    INDEX `closure_reasons_reason_id_idx`(`reason_id`),
    UNIQUE INDEX `closure_reasons_closure_id_reason_id_key`(`closure_id`, `reason_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `supplier_facts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `supplier_id` BIGINT UNSIGNED NOT NULL,
    `po_id` BIGINT UNSIGNED NOT NULL,
    `closure_reason_id` BIGINT UNSIGNED NULL,
    `refund_id` BIGINT UNSIGNED NULL,
    `fact_type` VARCHAR(48) NOT NULL,
    `state` VARCHAR(48) NOT NULL,
    `event_key` VARCHAR(191) NOT NULL,
    `occurred_at` DATETIME(3) NOT NULL,
    `resolved_at` DATETIME(3) NULL,
    `note` TEXT NOT NULL,

    UNIQUE INDEX `supplier_facts_event_key_key`(`event_key`),
    INDEX `supplier_facts_supplier_id_idx`(`supplier_id`),
    INDEX `supplier_facts_po_id_idx`(`po_id`),
    INDEX `supplier_facts_closure_reason_id_idx`(`closure_reason_id`),
    INDEX `supplier_facts_refund_id_idx`(`refund_id`),
    INDEX `supplier_facts_supplier_id_state_idx`(`supplier_id`, `state`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `supplier_reviews` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `supplier_id` BIGINT UNSIGNED NOT NULL,
    `policy_id` BIGINT UNSIGNED NOT NULL,
    `category` VARCHAR(48) NOT NULL,
    `note` TEXT NOT NULL,
    `calculated_at` DATETIME(3) NOT NULL,

    INDEX `supplier_reviews_supplier_id_idx`(`supplier_id`),
    INDEX `supplier_reviews_policy_id_idx`(`policy_id`),
    INDEX `supplier_reviews_supplier_id_calculated_at_idx`(`supplier_id`, `calculated_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `review_facts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `review_id` BIGINT UNSIGNED NOT NULL,
    `fact_id` BIGINT UNSIGNED NOT NULL,

    INDEX `review_facts_review_id_idx`(`review_id`),
    INDEX `review_facts_fact_id_idx`(`fact_id`),
    UNIQUE INDEX `review_facts_review_id_fact_id_key`(`review_id`, `fact_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `messages` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `sender_id` BIGINT UNSIGNED NOT NULL,
    `mode` VARCHAR(48) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `body` TEXT NOT NULL,
    `filter_snapshot` JSON NOT NULL,
    `popup` BOOLEAN NOT NULL,
    `action_route` VARCHAR(191) NULL,
    `sent_at` DATETIME(3) NULL,
    `status` VARCHAR(48) NOT NULL,

    INDEX `messages_sender_id_idx`(`sender_id`),
    INDEX `messages_sender_id_sent_at_idx`(`sender_id`, `sent_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `recipients` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `message_id` BIGINT UNSIGNED NOT NULL,
    `account_id` BIGINT UNSIGNED NOT NULL,
    `delivered_at` DATETIME(3) NULL,
    `read_at` DATETIME(3) NULL,
    `dismissed_at` DATETIME(3) NULL,
    `status` VARCHAR(48) NOT NULL,

    INDEX `recipients_message_id_idx`(`message_id`),
    INDEX `recipients_account_id_idx`(`account_id`),
    INDEX `recipients_account_id_read_at_idx`(`account_id`, `read_at`),
    UNIQUE INDEX `recipients_message_id_account_id_key`(`message_id`, `account_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tasks` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `event_key` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(48) NOT NULL,
    `subject_type` VARCHAR(48) NOT NULL,
    `subject_id` BIGINT UNSIGNED NOT NULL,
    `owner_id` BIGINT UNSIGNED NULL,
    `party_id` BIGINT UNSIGNED NULL,
    `state` VARCHAR(48) NOT NULL,
    `anchor_at` DATETIME(3) NOT NULL,
    `generation` INTEGER NOT NULL,
    `resolved_at` DATETIME(3) NULL,

    UNIQUE INDEX `tasks_event_key_key`(`event_key`),
    INDEX `tasks_owner_id_idx`(`owner_id`),
    INDEX `tasks_party_id_idx`(`party_id`),
    INDEX `tasks_state_anchor_at_idx`(`state`, `anchor_at`),
    INDEX `tasks_subject_type_subject_id_idx`(`subject_type`, `subject_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reminders` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `task_id` BIGINT UNSIGNED NOT NULL,
    `generation` INTEGER NOT NULL,
    `step_code` VARCHAR(191) NOT NULL,
    `due_at` DATETIME(3) NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `sent_at` DATETIME(3) NULL,

    INDEX `reminders_task_id_idx`(`task_id`),
    INDEX `reminders_status_due_at_idx`(`status`, `due_at`),
    UNIQUE INDEX `reminders_task_id_generation_step_code_key`(`task_id`, `generation`, `step_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `account_id` BIGINT UNSIGNED NOT NULL,
    `task_id` BIGINT UNSIGNED NULL,
    `reminder_id` BIGINT UNSIGNED NULL,
    `recipient_id` BIGINT UNSIGNED NULL,
    `dedup_key` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `body` TEXT NOT NULL,
    `route` VARCHAR(191) NULL,
    `popup` BOOLEAN NOT NULL,
    `read_at` DATETIME(3) NULL,
    `dismissed_at` DATETIME(3) NULL,

    UNIQUE INDEX `notifications_dedup_key_key`(`dedup_key`),
    INDEX `notifications_account_id_idx`(`account_id`),
    INDEX `notifications_task_id_idx`(`task_id`),
    INDEX `notifications_reminder_id_idx`(`reminder_id`),
    INDEX `notifications_recipient_id_idx`(`recipient_id`),
    INDEX `notifications_account_id_read_at_created_at_idx`(`account_id`, `read_at`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reflections` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `kind` VARCHAR(48) NOT NULL,
    `reference` VARCHAR(191) NOT NULL,
    `text_value` TEXT NOT NULL,
    `theme` VARCHAR(191) NOT NULL,
    `audience` VARCHAR(48) NOT NULL,
    `special_day` VARCHAR(191) NULL,
    `verified_at` DATETIME(3) NULL,
    `enabled` BOOLEAN NOT NULL,

    INDEX `reflections_audience_enabled_idx`(`audience`, `enabled`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `calendar_days` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `local_day` DATE NOT NULL,
    `event_code` VARCHAR(191) NOT NULL,
    `source` VARCHAR(191) NOT NULL,
    `verified_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `calendar_days_local_day_key`(`local_day`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reflection_slots` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `scope_key` VARCHAR(191) NOT NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NOT NULL,
    `reflection_id` BIGINT UNSIGNED NOT NULL,

    INDEX `reflection_slots_reflection_id_idx`(`reflection_id`),
    UNIQUE INDEX `reflection_slots_scope_key_starts_at_key`(`scope_key`, `starts_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `files` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `storage_key` VARCHAR(191) NOT NULL,
    `original_name` VARCHAR(191) NOT NULL,
    `mime` VARCHAR(191) NOT NULL,
    `byte_count` BIGINT UNSIGNED NOT NULL,
    `digest` CHAR(64) NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `uploader_id` BIGINT UNSIGNED NULL,
    `parent_file_id` BIGINT UNSIGNED NULL,

    UNIQUE INDEX `files_storage_key_key`(`storage_key`),
    INDEX `files_uploader_id_idx`(`uploader_id`),
    INDEX `files_parent_file_id_idx`(`parent_file_id`),
    INDEX `files_digest_idx`(`digest`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `attachments` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `subject_type` VARCHAR(48) NOT NULL,
    `subject_id` BIGINT UNSIGNED NOT NULL,
    `file_id` BIGINT UNSIGNED NOT NULL,
    `purpose` VARCHAR(48) NOT NULL,

    INDEX `attachments_file_id_idx`(`file_id`),
    UNIQUE INDEX `attachments_subject_type_subject_id_file_id_purpose_key`(`subject_type`, `subject_id`, `file_id`, `purpose`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `documents` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `doc_key` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(48) NOT NULL,
    `file_id` BIGINT UNSIGNED NULL,
    `status` VARCHAR(48) NOT NULL,
    `requested_by` BIGINT UNSIGNED NOT NULL,
    `generated_at` DATETIME(3) NULL,

    UNIQUE INDEX `documents_doc_key_key`(`doc_key`),
    INDEX `documents_file_id_idx`(`file_id`),
    INDEX `documents_requested_by_idx`(`requested_by`),
    INDEX `documents_requested_by_created_at_idx`(`requested_by`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `document_links` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `document_id` BIGINT UNSIGNED NOT NULL,
    `token_digest` CHAR(64) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `revoked_at` DATETIME(3) NULL,
    `issued_by` BIGINT UNSIGNED NOT NULL,

    UNIQUE INDEX `document_links_token_digest_key`(`token_digest`),
    INDEX `document_links_document_id_idx`(`document_id`),
    INDEX `document_links_issued_by_idx`(`issued_by`),
    INDEX `document_links_document_id_expires_at_idx`(`document_id`, `expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `imports` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `kind` VARCHAR(48) NOT NULL,
    `actor_id` BIGINT UNSIGNED NOT NULL,
    `file_id` BIGINT UNSIGNED NOT NULL,
    `batch_key` VARCHAR(191) NOT NULL,
    `dry_run` BOOLEAN NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `summary` JSON NOT NULL,

    UNIQUE INDEX `imports_batch_key_key`(`batch_key`),
    INDEX `imports_actor_id_idx`(`actor_id`),
    INDEX `imports_file_id_idx`(`file_id`),
    INDEX `imports_actor_id_created_at_idx`(`actor_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `import_rows` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `import_id` BIGINT UNSIGNED NOT NULL,
    `row_no` INTEGER NOT NULL,
    `source_key` VARCHAR(191) NULL,
    `status` VARCHAR(48) NOT NULL,
    `error_code` VARCHAR(191) NULL,
    `result_type` VARCHAR(48) NULL,
    `result_id` BIGINT UNSIGNED NULL,

    INDEX `import_rows_import_id_idx`(`import_id`),
    UNIQUE INDEX `import_rows_import_id_row_no_key`(`import_id`, `row_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_events` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actor_id` BIGINT UNSIGNED NULL,
    `operation` VARCHAR(191) NOT NULL,
    `subject_type` VARCHAR(48) NOT NULL,
    `subject_id` BIGINT UNSIGNED NOT NULL,
    `before_json` JSON NULL,
    `after_json` JSON NULL,
    `reason` TEXT NULL,
    `trace` VARCHAR(191) NOT NULL,
    `occurred_at` DATETIME(3) NOT NULL,

    INDEX `audit_events_actor_id_idx`(`actor_id`),
    INDEX `audit_events_subject_type_subject_id_occurred_at_idx`(`subject_type`, `subject_id`, `occurred_at`),
    INDEX `audit_events_trace_idx`(`trace`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `request_keys` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `scope_key` VARCHAR(191) NOT NULL,
    `operation` VARCHAR(191) NOT NULL,
    `request_key` VARCHAR(191) NOT NULL,
    `payload_digest` CHAR(64) NOT NULL,
    `state` VARCHAR(48) NOT NULL,
    `result_ref` VARCHAR(191) NULL,
    `expires_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `request_keys_scope_key_operation_request_key_key`(`scope_key`, `operation`, `request_key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `outbox` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `event_key` VARCHAR(191) NOT NULL,
    `topic` VARCHAR(191) NOT NULL,
    `payload` JSON NOT NULL,
    `status` VARCHAR(48) NOT NULL,
    `attempts` INTEGER NOT NULL,
    `next_at` DATETIME(3) NOT NULL,
    `locked_until` DATETIME(3) NULL,
    `last_error` VARCHAR(191) NULL,

    UNIQUE INDEX `outbox_event_key_key`(`event_key`),
    INDEX `outbox_status_next_at_idx`(`status`, `next_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `login_identities` ADD CONSTRAINT `login_identities_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `access_links` ADD CONSTRAINT `access_links_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `access_links` ADD CONSTRAINT `access_links_issued_by_fkey` FOREIGN KEY (`issued_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `role_periods` ADD CONSTRAINT `role_periods_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `role_periods` ADD CONSTRAINT `role_periods_changed_by_fkey` FOREIGN KEY (`changed_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `staff_grants` ADD CONSTRAINT `staff_grants_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `staff_grants` ADD CONSTRAINT `staff_grants_permission_id_fkey` FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `staff_grants` ADD CONSTRAINT `staff_grants_granted_by_fkey` FOREIGN KEY (`granted_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `sanctions` ADD CONSTRAINT `sanctions_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `sanctions` ADD CONSTRAINT `sanctions_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `sanctions` ADD CONSTRAINT `sanctions_evidence_id_fkey` FOREIGN KEY (`evidence_id`) REFERENCES `files`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `restrictions` ADD CONSTRAINT `restrictions_sanction_id_fkey` FOREIGN KEY (`sanction_id`) REFERENCES `sanctions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `account_events` ADD CONSTRAINT `account_events_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `account_events` ADD CONSTRAINT `account_events_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `branches` ADD CONSTRAINT `branches_region_id_fkey` FOREIGN KEY (`region_id`) REFERENCES `regions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `branch_terms` ADD CONSTRAINT `branch_terms_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `branch_terms` ADD CONSTRAINT `branch_terms_manager_id_fkey` FOREIGN KEY (`manager_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `applications` ADD CONSTRAINT `applications_submitted_by_fkey` FOREIGN KEY (`submitted_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `applications` ADD CONSTRAINT `applications_invited_by_fkey` FOREIGN KEY (`invited_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `applications` ADD CONSTRAINT `applications_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `applications` ADD CONSTRAINT `applications_proof_id_fkey` FOREIGN KEY (`proof_id`) REFERENCES `files`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `applications` ADD CONSTRAINT `applications_reviewed_by_fkey` FOREIGN KEY (`reviewed_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `applications` ADD CONSTRAINT `applications_activated_account_id_fkey` FOREIGN KEY (`activated_account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `phone_claims` ADD CONSTRAINT `phone_claims_application_id_fkey` FOREIGN KEY (`application_id`) REFERENCES `applications`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `phone_claims` ADD CONSTRAINT `phone_claims_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `members` ADD CONSTRAINT `members_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `members` ADD CONSTRAINT `members_region_id_fkey` FOREIGN KEY (`region_id`) REFERENCES `regions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `invitations` ADD CONSTRAINT `invitations_mentor_id_fkey` FOREIGN KEY (`mentor_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `invitations` ADD CONSTRAINT `invitations_invited_id_fkey` FOREIGN KEY (`invited_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `invitations` ADD CONSTRAINT `invitations_application_id_fkey` FOREIGN KEY (`application_id`) REFERENCES `applications`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `placements` ADD CONSTRAINT `placements_member_id_fkey` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `placements` ADD CONSTRAINT `placements_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `placements` ADD CONSTRAINT `placements_supervisor_id_fkey` FOREIGN KEY (`supervisor_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `placements` ADD CONSTRAINT `placements_move_id_fkey` FOREIGN KEY (`move_id`) REFERENCES `move_requests`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `move_requests` ADD CONSTRAINT `move_requests_member_id_fkey` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `move_requests` ADD CONSTRAINT `move_requests_from_branch_id_fkey` FOREIGN KEY (`from_branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `move_requests` ADD CONSTRAINT `move_requests_to_branch_id_fkey` FOREIGN KEY (`to_branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `move_requests` ADD CONSTRAINT `move_requests_submitted_by_fkey` FOREIGN KEY (`submitted_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `move_requests` ADD CONSTRAINT `move_requests_decided_by_fkey` FOREIGN KEY (`decided_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `move_choices` ADD CONSTRAINT `move_choices_request_id_fkey` FOREIGN KEY (`request_id`) REFERENCES `move_requests`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `move_choices` ADD CONSTRAINT `move_choices_member_id_fkey` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `move_choices` ADD CONSTRAINT `move_choices_target_branch_id_fkey` FOREIGN KEY (`target_branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `move_choices` ADD CONSTRAINT `move_choices_target_leader_id_fkey` FOREIGN KEY (`target_leader_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `parties` ADD CONSTRAINT `parties_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `parties` ADD CONSTRAINT `parties_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `bank_accounts` ADD CONSTRAINT `bank_accounts_party_id_fkey` FOREIGN KEY (`party_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `regions` ADD CONSTRAINT `regions_parent_id_fkey` FOREIGN KEY (`parent_id`) REFERENCES `regions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `addresses` ADD CONSTRAINT `addresses_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `addresses` ADD CONSTRAINT `addresses_region_id_fkey` FOREIGN KEY (`region_id`) REFERENCES `regions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `shipping_rates` ADD CONSTRAINT `shipping_rates_region_id_fkey` FOREIGN KEY (`region_id`) REFERENCES `regions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `shipping_rates` ADD CONSTRAINT `shipping_rates_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `policy_versions` ADD CONSTRAINT `policy_versions_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `cs_contacts` ADD CONSTRAINT `cs_contacts_party_id_fkey` FOREIGN KEY (`party_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `products` ADD CONSTRAINT `products_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `products` ADD CONSTRAINT `products_photo_id_fkey` FOREIGN KEY (`photo_id`) REFERENCES `files`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `price_sets` ADD CONSTRAINT `price_sets_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `price_sets` ADD CONSTRAINT `price_sets_published_by_fkey` FOREIGN KEY (`published_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `price_values` ADD CONSTRAINT `price_values_price_set_id_fkey` FOREIGN KEY (`price_set_id`) REFERENCES `price_sets`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `bundles` ADD CONSTRAINT `bundles_seller_id_fkey` FOREIGN KEY (`seller_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `bundles` ADD CONSTRAINT `bundles_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `bundle_lines` ADD CONSTRAINT `bundle_lines_bundle_id_fkey` FOREIGN KEY (`bundle_id`) REFERENCES `bundles`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `bundle_lines` ADD CONSTRAINT `bundle_lines_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `bundle_targets` ADD CONSTRAINT `bundle_targets_bundle_id_fkey` FOREIGN KEY (`bundle_id`) REFERENCES `bundles`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `bundle_targets` ADD CONSTRAINT `bundle_targets_member_id_fkey` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `carts` ADD CONSTRAINT `carts_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `carts` ADD CONSTRAINT `carts_seller_id_fkey` FOREIGN KEY (`seller_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `carts` ADD CONSTRAINT `carts_bundle_target_id_fkey` FOREIGN KEY (`bundle_target_id`) REFERENCES `bundle_targets`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `cart_lines` ADD CONSTRAINT `cart_lines_cart_id_fkey` FOREIGN KEY (`cart_id`) REFERENCES `carts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `cart_lines` ADD CONSTRAINT `cart_lines_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `cart_lines` ADD CONSTRAINT `cart_lines_price_id_fkey` FOREIGN KEY (`price_id`) REFERENCES `price_values`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `promos` ADD CONSTRAINT `promos_owner_id_fkey` FOREIGN KEY (`owner_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `promo_versions` ADD CONSTRAINT `promo_versions_promo_id_fkey` FOREIGN KEY (`promo_id`) REFERENCES `promos`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `promo_roles` ADD CONSTRAINT `promo_roles_promo_version_id_fkey` FOREIGN KEY (`promo_version_id`) REFERENCES `promo_versions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `promo_products` ADD CONSTRAINT `promo_products_promo_version_id_fkey` FOREIGN KEY (`promo_version_id`) REFERENCES `promo_versions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `promo_products` ADD CONSTRAINT `promo_products_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `promo_claims` ADD CONSTRAINT `promo_claims_promo_id_fkey` FOREIGN KEY (`promo_id`) REFERENCES `promos`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `promo_claims` ADD CONSTRAINT `promo_claims_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `promo_uses` ADD CONSTRAINT `promo_uses_claim_id_fkey` FOREIGN KEY (`claim_id`) REFERENCES `promo_claims`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `promo_uses` ADD CONSTRAINT `promo_uses_promo_version_id_fkey` FOREIGN KEY (`promo_version_id`) REFERENCES `promo_versions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `promo_uses` ADD CONSTRAINT `promo_uses_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supply_requests` ADD CONSTRAINT `supply_requests_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supply_requests` ADD CONSTRAINT `supply_requests_buyer_id_fkey` FOREIGN KEY (`buyer_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supply_requests` ADD CONSTRAINT `supply_requests_branch_actor_fkey` FOREIGN KEY (`branch_actor`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supply_requests` ADD CONSTRAINT `supply_requests_central_actor_fkey` FOREIGN KEY (`central_actor`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supply_lines` ADD CONSTRAINT `supply_lines_request_id_fkey` FOREIGN KEY (`request_id`) REFERENCES `supply_requests`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supply_lines` ADD CONSTRAINT `supply_lines_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_seller_id_fkey` FOREIGN KEY (`seller_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_buyer_id_fkey` FOREIGN KEY (`buyer_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_branch_origin_fkey` FOREIGN KEY (`branch_origin`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_supply_id_fkey` FOREIGN KEY (`supply_id`) REFERENCES `supply_requests`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_bundle_target_id_fkey` FOREIGN KEY (`bundle_target_id`) REFERENCES `bundle_targets`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_cart_id_fkey` FOREIGN KEY (`cart_id`) REFERENCES `carts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_return_policy_id_fkey` FOREIGN KEY (`return_policy_id`) REFERENCES `policy_versions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `order_lines` ADD CONSTRAINT `order_lines_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `order_lines` ADD CONSTRAINT `order_lines_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `order_lines` ADD CONSTRAINT `order_lines_price_id_fkey` FOREIGN KEY (`price_id`) REFERENCES `price_values`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `shipping_quotes` ADD CONSTRAINT `shipping_quotes_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `shipping_quotes` ADD CONSTRAINT `shipping_quotes_rate_id_fkey` FOREIGN KEY (`rate_id`) REFERENCES `shipping_rates`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `shipping_quotes` ADD CONSTRAINT `shipping_quotes_changed_by_fkey` FOREIGN KEY (`changed_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `order_events` ADD CONSTRAINT `order_events_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `order_events` ADD CONSTRAINT `order_events_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `invoice_revisions` ADD CONSTRAINT `invoice_revisions_invoice_id_fkey` FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `invoice_revisions` ADD CONSTRAINT `invoice_revisions_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `bank_accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `invoice_revisions` ADD CONSTRAINT `invoice_revisions_shipping_quote_id_fkey` FOREIGN KEY (`shipping_quote_id`) REFERENCES `shipping_quotes`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `invoice_revisions` ADD CONSTRAINT `invoice_revisions_doc_id_fkey` FOREIGN KEY (`doc_id`) REFERENCES `documents`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `payment_proofs` ADD CONSTRAINT `payment_proofs_revision_id_fkey` FOREIGN KEY (`revision_id`) REFERENCES `invoice_revisions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `payment_proofs` ADD CONSTRAINT `payment_proofs_file_id_fkey` FOREIGN KEY (`file_id`) REFERENCES `files`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `payment_proofs` ADD CONSTRAINT `payment_proofs_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `payment_proofs` ADD CONSTRAINT `payment_proofs_reviewed_by_fkey` FOREIGN KEY (`reviewed_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `bank_entries` ADD CONSTRAINT `bank_entries_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `bank_accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `bank_entries` ADD CONSTRAINT `bank_entries_imported_by_fkey` FOREIGN KEY (`imported_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `settlements` ADD CONSTRAINT `settlements_invoice_id_fkey` FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `settlements` ADD CONSTRAINT `settlements_revision_id_fkey` FOREIGN KEY (`revision_id`) REFERENCES `invoice_revisions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `settlements` ADD CONSTRAINT `settlements_proof_id_fkey` FOREIGN KEY (`proof_id`) REFERENCES `payment_proofs`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `settlements` ADD CONSTRAINT `settlements_bank_entry_id_fkey` FOREIGN KEY (`bank_entry_id`) REFERENCES `bank_entries`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `settlements` ADD CONSTRAINT `settlements_verified_by_fkey` FOREIGN KEY (`verified_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `exceptions` ADD CONSTRAINT `exceptions_invoice_id_fkey` FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `exceptions` ADD CONSTRAINT `exceptions_entry_id_fkey` FOREIGN KEY (`entry_id`) REFERENCES `bank_entries`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `exceptions` ADD CONSTRAINT `exceptions_credit_id_fkey` FOREIGN KEY (`credit_id`) REFERENCES `credit_lots`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `exceptions` ADD CONSTRAINT `exceptions_owner_id_fkey` FOREIGN KEY (`owner_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `exceptions` ADD CONSTRAINT `exceptions_resolved_by_fkey` FOREIGN KEY (`resolved_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `shipments` ADD CONSTRAINT `shipments_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `shipments` ADD CONSTRAINT `shipments_evidence_id_fkey` FOREIGN KEY (`evidence_id`) REFERENCES `files`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `shipment_lines` ADD CONSTRAINT `shipment_lines_shipment_id_fkey` FOREIGN KEY (`shipment_id`) REFERENCES `shipments`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `shipment_lines` ADD CONSTRAINT `shipment_lines_line_id_fkey` FOREIGN KEY (`line_id`) REFERENCES `order_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `stock_books` ADD CONSTRAINT `stock_books_party_id_fkey` FOREIGN KEY (`party_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `balances` ADD CONSTRAINT `balances_book_id_fkey` FOREIGN KEY (`book_id`) REFERENCES `stock_books`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `balances` ADD CONSTRAINT `balances_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `reservations` ADD CONSTRAINT `reservations_line_id_fkey` FOREIGN KEY (`line_id`) REFERENCES `order_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `reservations` ADD CONSTRAINT `reservations_balance_id_fkey` FOREIGN KEY (`balance_id`) REFERENCES `balances`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `stock_counts` ADD CONSTRAINT `stock_counts_book_id_fkey` FOREIGN KEY (`book_id`) REFERENCES `stock_books`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `stock_counts` ADD CONSTRAINT `stock_counts_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `count_lines` ADD CONSTRAINT `count_lines_count_id_fkey` FOREIGN KEY (`count_id`) REFERENCES `stock_counts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `count_lines` ADD CONSTRAINT `count_lines_balance_id_fkey` FOREIGN KEY (`balance_id`) REFERENCES `balances`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `count_lines` ADD CONSTRAINT `count_lines_linked_sale_id_fkey` FOREIGN KEY (`linked_sale_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `stock_moves` ADD CONSTRAINT `stock_moves_balance_id_fkey` FOREIGN KEY (`balance_id`) REFERENCES `balances`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `stock_moves` ADD CONSTRAINT `stock_moves_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `stock_moves` ADD CONSTRAINT `stock_moves_sale_line_id_fkey` FOREIGN KEY (`sale_line_id`) REFERENCES `order_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `stock_moves` ADD CONSTRAINT `stock_moves_receipt_line_id_fkey` FOREIGN KEY (`receipt_line_id`) REFERENCES `receipt_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `stock_moves` ADD CONSTRAINT `stock_moves_count_line_id_fkey` FOREIGN KEY (`count_line_id`) REFERENCES `count_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `stock_moves` ADD CONSTRAINT `stock_moves_return_line_id_fkey` FOREIGN KEY (`return_line_id`) REFERENCES `return_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `stock_moves` ADD CONSTRAINT `stock_moves_reverses_id_fkey` FOREIGN KEY (`reverses_id`) REFERENCES `stock_moves`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `cost_issues` ADD CONSTRAINT `cost_issues_line_id_fkey` FOREIGN KEY (`line_id`) REFERENCES `order_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `cost_issues` ADD CONSTRAINT `cost_issues_move_id_fkey` FOREIGN KEY (`move_id`) REFERENCES `stock_moves`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `returns` ADD CONSTRAINT `returns_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `returns` ADD CONSTRAINT `returns_requester_id_fkey` FOREIGN KEY (`requester_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `returns` ADD CONSTRAINT `returns_decided_by_fkey` FOREIGN KEY (`decided_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `return_lines` ADD CONSTRAINT `return_lines_return_id_fkey` FOREIGN KEY (`return_id`) REFERENCES `returns`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `return_lines` ADD CONSTRAINT `return_lines_order_line_id_fkey` FOREIGN KEY (`order_line_id`) REFERENCES `order_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `replacements` ADD CONSTRAINT `replacements_return_line_id_fkey` FOREIGN KEY (`return_line_id`) REFERENCES `return_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `replacements` ADD CONSTRAINT `replacements_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `refunds` ADD CONSTRAINT `refunds_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `refunds` ADD CONSTRAINT `refunds_return_id_fkey` FOREIGN KEY (`return_id`) REFERENCES `returns`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `refunds` ADD CONSTRAINT `refunds_po_id_fkey` FOREIGN KEY (`po_id`) REFERENCES `purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `refunds` ADD CONSTRAINT `refunds_payer_id_fkey` FOREIGN KEY (`payer_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `refunds` ADD CONSTRAINT `refunds_recipient_id_fkey` FOREIGN KEY (`recipient_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `refunds` ADD CONSTRAINT `refunds_bank_entry_id_fkey` FOREIGN KEY (`bank_entry_id`) REFERENCES `bank_entries`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `refunds` ADD CONSTRAINT `refunds_evidence_id_fkey` FOREIGN KEY (`evidence_id`) REFERENCES `files`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `potential_entries` ADD CONSTRAINT `potential_entries_party_id_fkey` FOREIGN KEY (`party_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `potential_entries` ADD CONSTRAINT `potential_entries_order_line_id_fkey` FOREIGN KEY (`order_line_id`) REFERENCES `order_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `potential_entries` ADD CONSTRAINT `potential_entries_return_line_id_fkey` FOREIGN KEY (`return_line_id`) REFERENCES `return_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `potential_entries` ADD CONSTRAINT `potential_entries_reverses_id_fkey` FOREIGN KEY (`reverses_id`) REFERENCES `potential_entries`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `credit_lots` ADD CONSTRAINT `credit_lots_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `credit_lots` ADD CONSTRAINT `credit_lots_order_line_id_fkey` FOREIGN KEY (`order_line_id`) REFERENCES `order_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `credit_lots` ADD CONSTRAINT `credit_lots_use_id_fkey` FOREIGN KEY (`use_id`) REFERENCES `promo_uses`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `credit_allocations` ADD CONSTRAINT `credit_allocations_lot_id_fkey` FOREIGN KEY (`lot_id`) REFERENCES `credit_lots`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `credit_allocations` ADD CONSTRAINT `credit_allocations_restock_id_fkey` FOREIGN KEY (`restock_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `credit_events` ADD CONSTRAINT `credit_events_lot_id_fkey` FOREIGN KEY (`lot_id`) REFERENCES `credit_lots`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `credit_events` ADD CONSTRAINT `credit_events_allocation_id_fkey` FOREIGN KEY (`allocation_id`) REFERENCES `credit_allocations`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `credit_events` ADD CONSTRAINT `credit_events_return_line_id_fkey` FOREIGN KEY (`return_line_id`) REFERENCES `return_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_party_id_fkey` FOREIGN KEY (`party_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_proof_id_fkey` FOREIGN KEY (`proof_id`) REFERENCES `files`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_bank_entry_id_fkey` FOREIGN KEY (`bank_entry_id`) REFERENCES `bank_entries`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `money_events` ADD CONSTRAINT `money_events_party_id_fkey` FOREIGN KEY (`party_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `money_events` ADD CONSTRAINT `money_events_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `money_events` ADD CONSTRAINT `money_events_settlement_id_fkey` FOREIGN KEY (`settlement_id`) REFERENCES `settlements`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `money_events` ADD CONSTRAINT `money_events_po_payment_id_fkey` FOREIGN KEY (`po_payment_id`) REFERENCES `po_payments`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `money_events` ADD CONSTRAINT `money_events_expense_id_fkey` FOREIGN KEY (`expense_id`) REFERENCES `expenses`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `money_events` ADD CONSTRAINT `money_events_refund_id_fkey` FOREIGN KEY (`refund_id`) REFERENCES `refunds`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `money_events` ADD CONSTRAINT `money_events_credit_event_id_fkey` FOREIGN KEY (`credit_event_id`) REFERENCES `credit_events`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `money_events` ADD CONSTRAINT `money_events_reversal_id_fkey` FOREIGN KEY (`reversal_id`) REFERENCES `money_events`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `suppliers` ADD CONSTRAINT `suppliers_party_id_fkey` FOREIGN KEY (`party_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supplier_items` ADD CONSTRAINT `supplier_items_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supplier_items` ADD CONSTRAINT `supplier_items_photo_id_fkey` FOREIGN KEY (`photo_id`) REFERENCES `files`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supplier_items` ADD CONSTRAINT `supplier_items_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supplier_prices` ADD CONSTRAINT `supplier_prices_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `supplier_items`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supplier_prices` ADD CONSTRAINT `supplier_prices_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `sourcing_links` ADD CONSTRAINT `sourcing_links_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `supplier_items`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `sourcing_links` ADD CONSTRAINT `sourcing_links_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `sourcing_links` ADD CONSTRAINT `sourcing_links_approved_by_fkey` FOREIGN KEY (`approved_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `offers` ADD CONSTRAINT `offers_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `offers` ADD CONSTRAINT `offers_reviewed_by_fkey` FOREIGN KEY (`reviewed_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `offer_lines` ADD CONSTRAINT `offer_lines_offer_id_fkey` FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `offer_lines` ADD CONSTRAINT `offer_lines_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `supplier_items`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `offer_lines` ADD CONSTRAINT `offer_lines_price_id_fkey` FOREIGN KEY (`price_id`) REFERENCES `supplier_prices`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_offer_id_fkey` FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_buyer_party_id_fkey` FOREIGN KEY (`buyer_party_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_versions` ADD CONSTRAINT `po_versions_po_id_fkey` FOREIGN KEY (`po_id`) REFERENCES `purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_versions` ADD CONSTRAINT `po_versions_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_versions` ADD CONSTRAINT `po_versions_doc_id_fkey` FOREIGN KEY (`doc_id`) REFERENCES `documents`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_lines` ADD CONSTRAINT `po_lines_po_id_fkey` FOREIGN KEY (`po_id`) REFERENCES `purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_lines` ADD CONSTRAINT `po_lines_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `supplier_items`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_lines` ADD CONSTRAINT `po_lines_sourcing_link_id_fkey` FOREIGN KEY (`sourcing_link_id`) REFERENCES `sourcing_links`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_version_lines` ADD CONSTRAINT `po_version_lines_po_version_id_fkey` FOREIGN KEY (`po_version_id`) REFERENCES `po_versions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_version_lines` ADD CONSTRAINT `po_version_lines_po_line_id_fkey` FOREIGN KEY (`po_line_id`) REFERENCES `po_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `receipts` ADD CONSTRAINT `receipts_po_id_fkey` FOREIGN KEY (`po_id`) REFERENCES `purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `receipts` ADD CONSTRAINT `receipts_version_id_fkey` FOREIGN KEY (`version_id`) REFERENCES `po_versions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `receipts` ADD CONSTRAINT `receipts_received_by_fkey` FOREIGN KEY (`received_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `receipt_lines` ADD CONSTRAINT `receipt_lines_receipt_id_fkey` FOREIGN KEY (`receipt_id`) REFERENCES `receipts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `receipt_lines` ADD CONSTRAINT `receipt_lines_version_line_id_fkey` FOREIGN KEY (`version_line_id`) REFERENCES `po_version_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_closures` ADD CONSTRAINT `po_closures_po_id_fkey` FOREIGN KEY (`po_id`) REFERENCES `purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_closures` ADD CONSTRAINT `po_closures_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `closed_quantities` ADD CONSTRAINT `closed_quantities_closure_id_fkey` FOREIGN KEY (`closure_id`) REFERENCES `po_closures`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `closed_quantities` ADD CONSTRAINT `closed_quantities_po_line_id_fkey` FOREIGN KEY (`po_line_id`) REFERENCES `po_lines`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_payments` ADD CONSTRAINT `po_payments_po_id_fkey` FOREIGN KEY (`po_id`) REFERENCES `purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_payments` ADD CONSTRAINT `po_payments_bank_entry_id_fkey` FOREIGN KEY (`bank_entry_id`) REFERENCES `bank_entries`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_payments` ADD CONSTRAINT `po_payments_destination_id_fkey` FOREIGN KEY (`destination_id`) REFERENCES `bank_accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_payments` ADD CONSTRAINT `po_payments_proof_id_fkey` FOREIGN KEY (`proof_id`) REFERENCES `files`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `po_payments` ADD CONSTRAINT `po_payments_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `closure_reasons` ADD CONSTRAINT `closure_reasons_closure_id_fkey` FOREIGN KEY (`closure_id`) REFERENCES `po_closures`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `closure_reasons` ADD CONSTRAINT `closure_reasons_reason_id_fkey` FOREIGN KEY (`reason_id`) REFERENCES `reason_codes`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supplier_facts` ADD CONSTRAINT `supplier_facts_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supplier_facts` ADD CONSTRAINT `supplier_facts_po_id_fkey` FOREIGN KEY (`po_id`) REFERENCES `purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supplier_facts` ADD CONSTRAINT `supplier_facts_closure_reason_id_fkey` FOREIGN KEY (`closure_reason_id`) REFERENCES `closure_reasons`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supplier_facts` ADD CONSTRAINT `supplier_facts_refund_id_fkey` FOREIGN KEY (`refund_id`) REFERENCES `refunds`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supplier_reviews` ADD CONSTRAINT `supplier_reviews_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `supplier_reviews` ADD CONSTRAINT `supplier_reviews_policy_id_fkey` FOREIGN KEY (`policy_id`) REFERENCES `policy_versions`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `review_facts` ADD CONSTRAINT `review_facts_review_id_fkey` FOREIGN KEY (`review_id`) REFERENCES `supplier_reviews`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `review_facts` ADD CONSTRAINT `review_facts_fact_id_fkey` FOREIGN KEY (`fact_id`) REFERENCES `supplier_facts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `messages` ADD CONSTRAINT `messages_sender_id_fkey` FOREIGN KEY (`sender_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `recipients` ADD CONSTRAINT `recipients_message_id_fkey` FOREIGN KEY (`message_id`) REFERENCES `messages`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `recipients` ADD CONSTRAINT `recipients_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_owner_id_fkey` FOREIGN KEY (`owner_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_party_id_fkey` FOREIGN KEY (`party_id`) REFERENCES `parties`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `reminders` ADD CONSTRAINT `reminders_task_id_fkey` FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_task_id_fkey` FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_reminder_id_fkey` FOREIGN KEY (`reminder_id`) REFERENCES `reminders`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_recipient_id_fkey` FOREIGN KEY (`recipient_id`) REFERENCES `recipients`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `reflection_slots` ADD CONSTRAINT `reflection_slots_reflection_id_fkey` FOREIGN KEY (`reflection_id`) REFERENCES `reflections`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `files` ADD CONSTRAINT `files_uploader_id_fkey` FOREIGN KEY (`uploader_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `files` ADD CONSTRAINT `files_parent_file_id_fkey` FOREIGN KEY (`parent_file_id`) REFERENCES `files`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `attachments` ADD CONSTRAINT `attachments_file_id_fkey` FOREIGN KEY (`file_id`) REFERENCES `files`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `documents` ADD CONSTRAINT `documents_file_id_fkey` FOREIGN KEY (`file_id`) REFERENCES `files`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `documents` ADD CONSTRAINT `documents_requested_by_fkey` FOREIGN KEY (`requested_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `document_links` ADD CONSTRAINT `document_links_document_id_fkey` FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `document_links` ADD CONSTRAINT `document_links_issued_by_fkey` FOREIGN KEY (`issued_by`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `imports` ADD CONSTRAINT `imports_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `imports` ADD CONSTRAINT `imports_file_id_fkey` FOREIGN KEY (`file_id`) REFERENCES `files`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `import_rows` ADD CONSTRAINT `import_rows_import_id_fkey` FOREIGN KEY (`import_id`) REFERENCES `imports`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `audit_events` ADD CONSTRAINT `audit_events_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_0` CHECK (channel IN ('RESTOCK','POS','WEB'));
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_1` CHECK (fulfillment_method IN ('DELIVERY','PICKUP','HANDOVER'));
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_2` CHECK (channel <> 'WEB' OR fulfillment_method='DELIVERY');
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_3` CHECK (fulfillment_method <> 'PICKUP' OR (shipping=0 AND pickup_snapshot IS NOT NULL));
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_4` CHECK (total_due=subtotal-discount+shipping-credit_used);
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_5` CHECK (CHAR_LENGTH(TRIM(`channel`))>0);
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_6` CHECK (CHAR_LENGTH(TRIM(`pos_source`))>0);
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_7` CHECK (CHAR_LENGTH(TRIM(`fulfillment_method`))>0);
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_8` CHECK (CHAR_LENGTH(TRIM(`tier`))>0);
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_9` CHECK (CHAR_LENGTH(TRIM(`role_at_order`))>0);
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_10` CHECK (CHAR_LENGTH(TRIM(`state`))>0);
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_11` CHECK (`subtotal`>=0);
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_12` CHECK (`discount`>=0);
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_13` CHECK (`shipping`>=0);
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_14` CHECK (`credit_used`>=0);
ALTER TABLE `orders` ADD CONSTRAINT `ck_orders_15` CHECK (`total_due`>=0);
ALTER TABLE `balances` ADD CONSTRAINT `ck_balances_0` CHECK (held<=good);
ALTER TABLE `balances` ADD CONSTRAINT `ck_balances_1` CHECK (avg_cost>=0);
ALTER TABLE `balances` ADD CONSTRAINT `ck_balances_2` CHECK (carrying_value>=0);
ALTER TABLE `balances` ADD CONSTRAINT `ck_balances_3` CHECK (`good`>=0);
ALTER TABLE `balances` ADD CONSTRAINT `ck_balances_4` CHECK (`held`>=0);
ALTER TABLE `balances` ADD CONSTRAINT `ck_balances_5` CHECK (`quarantine`>=0);
ALTER TABLE `balances` ADD CONSTRAINT `ck_balances_6` CHECK (`blocked` IN (0,1));
ALTER TABLE `receipt_lines` ADD CONSTRAINT `ck_receipt_lines_0` CHECK (qty=good+damaged);
ALTER TABLE `receipt_lines` ADD CONSTRAINT `ck_receipt_lines_1` CHECK (`qty`>0);
ALTER TABLE `receipt_lines` ADD CONSTRAINT `ck_receipt_lines_2` CHECK (`good`>=0);
ALTER TABLE `receipt_lines` ADD CONSTRAINT `ck_receipt_lines_3` CHECK (`damaged`>=0);
ALTER TABLE `return_lines` ADD CONSTRAINT `ck_return_lines_0` CHECK (accepted<=requested);
ALTER TABLE `return_lines` ADD CONSTRAINT `ck_return_lines_1` CHECK (received<=accepted);
ALTER TABLE `return_lines` ADD CONSTRAINT `ck_return_lines_2` CHECK (sellable+damaged<=received);
ALTER TABLE `return_lines` ADD CONSTRAINT `ck_return_lines_3` CHECK (`requested`>0);
ALTER TABLE `return_lines` ADD CONSTRAINT `ck_return_lines_4` CHECK (`accepted`>=0);
ALTER TABLE `return_lines` ADD CONSTRAINT `ck_return_lines_5` CHECK (`received`>=0);
ALTER TABLE `return_lines` ADD CONSTRAINT `ck_return_lines_6` CHECK (`sellable`>=0);
ALTER TABLE `return_lines` ADD CONSTRAINT `ck_return_lines_7` CHECK (`damaged`>=0);
ALTER TABLE `return_lines` ADD CONSTRAINT `ck_return_lines_8` CHECK (`net_share`>=0);
ALTER TABLE `return_lines` ADD CONSTRAINT `ck_return_lines_9` CHECK (`promo_share`>=0);
ALTER TABLE `shipment_lines` ADD CONSTRAINT `ck_shipment_lines_0` CHECK (received_qty<=sent_qty);
ALTER TABLE `shipment_lines` ADD CONSTRAINT `ck_shipment_lines_1` CHECK (`sent_qty`>=0);
ALTER TABLE `shipment_lines` ADD CONSTRAINT `ck_shipment_lines_2` CHECK (`received_qty`>=0);
ALTER TABLE `credit_allocations` ADD CONSTRAINT `ck_credit_allocations_0` CHECK (amount>0);
ALTER TABLE `credit_allocations` ADD CONSTRAINT `ck_credit_allocations_1` CHECK (`amount`>=0);
ALTER TABLE `credit_allocations` ADD CONSTRAINT `ck_credit_allocations_2` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `price_values` ADD CONSTRAINT `ck_price_values_0` CHECK (tier IN ('STANDARD','BRANCH','LEADER','AFFILIATED','INDEPENDENT'));
ALTER TABLE `price_values` ADD CONSTRAINT `ck_price_values_1` CHECK (CHAR_LENGTH(TRIM(`tier`))>0);
ALTER TABLE `price_values` ADD CONSTRAINT `ck_price_values_2` CHECK (`amount`>=0);
ALTER TABLE `settlements` ADD CONSTRAINT `ck_settlements_0` CHECK (method IN ('CASH','TRANSFER','CREDIT'));
ALTER TABLE `settlements` ADD CONSTRAINT `ck_settlements_1` CHECK (CHAR_LENGTH(TRIM(`method`))>0);
ALTER TABLE `settlements` ADD CONSTRAINT `ck_settlements_2` CHECK (`cash_amount`>=0);
ALTER TABLE `settlements` ADD CONSTRAINT `ck_settlements_3` CHECK (`credit_amount`>=0);
ALTER TABLE `invitations` ADD CONSTRAINT `ck_invitations_0` CHECK (mentor_id<>invited_id);
ALTER TABLE `invitations` ADD CONSTRAINT `ck_invitations_1` CHECK (ends_at>starts_at);
ALTER TABLE `accounts` ADD CONSTRAINT `ck_accounts_0` CHECK (CHAR_LENGTH(TRIM(email_norm))>0);
ALTER TABLE `accounts` ADD CONSTRAINT `ck_accounts_1` CHECK (CHAR_LENGTH(TRIM(`portal`))>0);
ALTER TABLE `accounts` ADD CONSTRAINT `ck_accounts_2` CHECK (CHAR_LENGTH(TRIM(`state`))>0);
ALTER TABLE `price_sets` ADD CONSTRAINT `ck_price_sets_0` CHECK (rev>0);
ALTER TABLE `price_sets` ADD CONSTRAINT `ck_price_sets_1` CHECK (ends_at>starts_at);
ALTER TABLE `price_sets` ADD CONSTRAINT `ck_price_sets_2` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `role_periods` ADD CONSTRAINT `ck_role_periods_0` CHECK (role IN ('ADMIN_PUSAT','KEPALA_CABANG','LEADER','AGEN','SUPPLIER','PELANGGAN'));
ALTER TABLE `role_periods` ADD CONSTRAINT `ck_role_periods_1` CHECK (CHAR_LENGTH(TRIM(`role`))>0);
ALTER TABLE `role_periods` ADD CONSTRAINT `ck_role_periods_2` CHECK (ends_at>starts_at);
ALTER TABLE `login_identities` ADD CONSTRAINT `ck_login_identities_0` CHECK (CHAR_LENGTH(TRIM(`provider`))>0);
ALTER TABLE `access_links` ADD CONSTRAINT `ck_access_links_0` CHECK (CHAR_LENGTH(TRIM(`purpose`))>0);
ALTER TABLE `staff_grants` ADD CONSTRAINT `ck_staff_grants_0` CHECK (ends_at>starts_at);
ALTER TABLE `sanctions` ADD CONSTRAINT `ck_sanctions_0` CHECK (CHAR_LENGTH(TRIM(`kind`))>0);
ALTER TABLE `sanctions` ADD CONSTRAINT `ck_sanctions_1` CHECK (ends_at>starts_at);
ALTER TABLE `restrictions` ADD CONSTRAINT `ck_restrictions_0` CHECK (CHAR_LENGTH(TRIM(`action`))>0);
ALTER TABLE `account_events` ADD CONSTRAINT `ck_account_events_0` CHECK (CHAR_LENGTH(TRIM(`event`))>0);
ALTER TABLE `branches` ADD CONSTRAINT `ck_branches_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `branch_terms` ADD CONSTRAINT `ck_branch_terms_0` CHECK (CHAR_LENGTH(TRIM(`mode`))>0);
ALTER TABLE `branch_terms` ADD CONSTRAINT `ck_branch_terms_1` CHECK (ends_at>starts_at);
ALTER TABLE `applications` ADD CONSTRAINT `ck_applications_0` CHECK (CHAR_LENGTH(TRIM(`source`))>0);
ALTER TABLE `applications` ADD CONSTRAINT `ck_applications_1` CHECK (CHAR_LENGTH(TRIM(`affiliation`))>0);
ALTER TABLE `applications` ADD CONSTRAINT `ck_applications_2` CHECK (`proof_required` IN (0,1));
ALTER TABLE `applications` ADD CONSTRAINT `ck_applications_3` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `phone_claims` ADD CONSTRAINT `ck_phone_claims_0` CHECK (CHAR_LENGTH(TRIM(`state`))>0);
ALTER TABLE `placements` ADD CONSTRAINT `ck_placements_0` CHECK (CHAR_LENGTH(TRIM(`affiliation`))>0);
ALTER TABLE `placements` ADD CONSTRAINT `ck_placements_1` CHECK (ends_at>starts_at);
ALTER TABLE `move_requests` ADD CONSTRAINT `ck_move_requests_0` CHECK (CHAR_LENGTH(TRIM(`kind`))>0);
ALTER TABLE `move_requests` ADD CONSTRAINT `ck_move_requests_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `move_choices` ADD CONSTRAINT `ck_move_choices_0` CHECK (CHAR_LENGTH(TRIM(`action`))>0);
ALTER TABLE `parties` ADD CONSTRAINT `ck_parties_0` CHECK (CHAR_LENGTH(TRIM(`kind`))>0);
ALTER TABLE `parties` ADD CONSTRAINT `ck_parties_1` CHECK (CHAR_LENGTH(TRIM(`state`))>0);
ALTER TABLE `bank_accounts` ADD CONSTRAINT `ck_bank_accounts_0` CHECK (ends_at>starts_at);
ALTER TABLE `bank_accounts` ADD CONSTRAINT `ck_bank_accounts_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `regions` ADD CONSTRAINT `ck_regions_0` CHECK (CHAR_LENGTH(TRIM(`level`))>0);
ALTER TABLE `addresses` ADD CONSTRAINT `ck_addresses_0` CHECK (`is_default` IN (0,1));
ALTER TABLE `shipping_rates` ADD CONSTRAINT `ck_shipping_rates_0` CHECK (`fee`>=0);
ALTER TABLE `shipping_rates` ADD CONSTRAINT `ck_shipping_rates_1` CHECK (ends_at>starts_at);
ALTER TABLE `policy_versions` ADD CONSTRAINT `ck_policy_versions_0` CHECK (ends_at>starts_at);
ALTER TABLE `cs_contacts` ADD CONSTRAINT `ck_cs_contacts_0` CHECK (CHAR_LENGTH(TRIM(`context`))>0);
ALTER TABLE `cs_contacts` ADD CONSTRAINT `ck_cs_contacts_1` CHECK (valid_to>valid_from);
ALTER TABLE `categories` ADD CONSTRAINT `ck_categories_0` CHECK (`active` IN (0,1));
ALTER TABLE `products` ADD CONSTRAINT `ck_products_0` CHECK (`low_limit`>=0);
ALTER TABLE `products` ADD CONSTRAINT `ck_products_1` CHECK (CHAR_LENGTH(TRIM(`state`))>0);
ALTER TABLE `products` ADD CONSTRAINT `ck_products_2` CHECK (`visible_web` IN (0,1));
ALTER TABLE `products` ADD CONSTRAINT `ck_products_3` CHECK (`visible_partner` IN (0,1));
ALTER TABLE `bundles` ADD CONSTRAINT `ck_bundles_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `bundle_lines` ADD CONSTRAINT `ck_bundle_lines_0` CHECK (`qty`>0);
ALTER TABLE `bundle_targets` ADD CONSTRAINT `ck_bundle_targets_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `carts` ADD CONSTRAINT `ck_carts_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `cart_lines` ADD CONSTRAINT `ck_cart_lines_0` CHECK (`qty`>0);
ALTER TABLE `promos` ADD CONSTRAINT `ck_promos_0` CHECK (CHAR_LENGTH(TRIM(`state`))>0);
ALTER TABLE `promo_versions` ADD CONSTRAINT `ck_promo_versions_0` CHECK (`percent`>0 AND `percent`<=100);
ALTER TABLE `promo_versions` ADD CONSTRAINT `ck_promo_versions_1` CHECK (`cap`>=0);
ALTER TABLE `promo_versions` ADD CONSTRAINT `ck_promo_versions_2` CHECK (`minimum_enabled` IN (0,1));
ALTER TABLE `promo_versions` ADD CONSTRAINT `ck_promo_versions_3` CHECK (`minimum`>=0);
ALTER TABLE `promo_versions` ADD CONSTRAINT `ck_promo_versions_4` CHECK (`all_products` IN (0,1));
ALTER TABLE `promo_versions` ADD CONSTRAINT `ck_promo_versions_5` CHECK (ends_at>starts_at);
ALTER TABLE `promo_roles` ADD CONSTRAINT `ck_promo_roles_0` CHECK (CHAR_LENGTH(TRIM(`audience`))>0);
ALTER TABLE `promo_claims` ADD CONSTRAINT `ck_promo_claims_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `promo_uses` ADD CONSTRAINT `ck_promo_uses_0` CHECK (`discount`>=0);
ALTER TABLE `promo_uses` ADD CONSTRAINT `ck_promo_uses_1` CHECK (CHAR_LENGTH(TRIM(`state`))>0);
ALTER TABLE `supply_requests` ADD CONSTRAINT `ck_supply_requests_0` CHECK (CHAR_LENGTH(TRIM(`decision`))>0);
ALTER TABLE `supply_requests` ADD CONSTRAINT `ck_supply_requests_1` CHECK (CHAR_LENGTH(TRIM(`state`))>0);
ALTER TABLE `supply_requests` ADD CONSTRAINT `ck_supply_requests_2` CHECK (`shipping_fee`>=0);
ALTER TABLE `supply_lines` ADD CONSTRAINT `ck_supply_lines_0` CHECK (`requested`>0);
ALTER TABLE `supply_lines` ADD CONSTRAINT `ck_supply_lines_1` CHECK (`available_seen`>=0);
ALTER TABLE `supply_lines` ADD CONSTRAINT `ck_supply_lines_2` CHECK (`shortage`>=0);
ALTER TABLE `order_lines` ADD CONSTRAINT `ck_order_lines_0` CHECK (`qty`>0);
ALTER TABLE `order_lines` ADD CONSTRAINT `ck_order_lines_1` CHECK (`standard_price`>=0);
ALTER TABLE `order_lines` ADD CONSTRAINT `ck_order_lines_2` CHECK (`buy_price`>=0);
ALTER TABLE `order_lines` ADD CONSTRAINT `ck_order_lines_3` CHECK (`allocated_discount`>=0);
ALTER TABLE `order_lines` ADD CONSTRAINT `ck_order_lines_4` CHECK (`net`>=0);
ALTER TABLE `shipping_quotes` ADD CONSTRAINT `ck_shipping_quotes_0` CHECK (`base_fee`>=0);
ALTER TABLE `shipping_quotes` ADD CONSTRAINT `ck_shipping_quotes_1` CHECK (`final_fee`>=0);
ALTER TABLE `order_events` ADD CONSTRAINT `ck_order_events_0` CHECK (CHAR_LENGTH(TRIM(`prev`))>0);
ALTER TABLE `order_events` ADD CONSTRAINT `ck_order_events_1` CHECK (CHAR_LENGTH(TRIM(`next`))>0);
ALTER TABLE `invoices` ADD CONSTRAINT `ck_invoices_0` CHECK (CHAR_LENGTH(TRIM(`kind`))>0);
ALTER TABLE `invoices` ADD CONSTRAINT `ck_invoices_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `invoice_revisions` ADD CONSTRAINT `ck_invoice_revisions_0` CHECK (`due`>=0);
ALTER TABLE `invoice_revisions` ADD CONSTRAINT `ck_invoice_revisions_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `payment_proofs` ADD CONSTRAINT `ck_payment_proofs_0` CHECK (`stated_amount`>=0);
ALTER TABLE `payment_proofs` ADD CONSTRAINT `ck_payment_proofs_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `bank_entries` ADD CONSTRAINT `ck_bank_entries_0` CHECK (CHAR_LENGTH(TRIM(`direction`))>0);
ALTER TABLE `bank_entries` ADD CONSTRAINT `ck_bank_entries_1` CHECK (`amount`>=0);
ALTER TABLE `bank_entries` ADD CONSTRAINT `ck_bank_entries_2` CHECK (CHAR_LENGTH(TRIM(`source`))>0);
ALTER TABLE `exceptions` ADD CONSTRAINT `ck_exceptions_0` CHECK (CHAR_LENGTH(TRIM(`kind`))>0);
ALTER TABLE `exceptions` ADD CONSTRAINT `ck_exceptions_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `exceptions` ADD CONSTRAINT `ck_exceptions_2` CHECK (`amount`>=0);
ALTER TABLE `shipments` ADD CONSTRAINT `ck_shipments_0` CHECK (CHAR_LENGTH(TRIM(`method`))>0);
ALTER TABLE `shipments` ADD CONSTRAINT `ck_shipments_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `stock_books` ADD CONSTRAINT `ck_stock_books_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `reservations` ADD CONSTRAINT `ck_reservations_0` CHECK (`qty`>0);
ALTER TABLE `reservations` ADD CONSTRAINT `ck_reservations_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `stock_counts` ADD CONSTRAINT `ck_stock_counts_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `count_lines` ADD CONSTRAINT `ck_count_lines_0` CHECK (`expected`>=0);
ALTER TABLE `count_lines` ADD CONSTRAINT `ck_count_lines_1` CHECK (`actual`>=0);
ALTER TABLE `stock_moves` ADD CONSTRAINT `ck_stock_moves_0` CHECK (CHAR_LENGTH(TRIM(`kind`))>0);
ALTER TABLE `cost_issues` ADD CONSTRAINT `ck_cost_issues_0` CHECK (`qty`>0);
ALTER TABLE `returns` ADD CONSTRAINT `ck_returns_0` CHECK (CHAR_LENGTH(TRIM(`reason`))>0);
ALTER TABLE `returns` ADD CONSTRAINT `ck_returns_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `returns` ADD CONSTRAINT `ck_returns_2` CHECK (CHAR_LENGTH(TRIM(`decision`))>0);
ALTER TABLE `replacements` ADD CONSTRAINT `ck_replacements_0` CHECK (`qty`>0);
ALTER TABLE `replacements` ADD CONSTRAINT `ck_replacements_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `refunds` ADD CONSTRAINT `ck_refunds_0` CHECK (`amount`>=0);
ALTER TABLE `refunds` ADD CONSTRAINT `ck_refunds_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `credit_lots` ADD CONSTRAINT `ck_credit_lots_0` CHECK (`amount`>=0);
ALTER TABLE `credit_lots` ADD CONSTRAINT `ck_credit_lots_1` CHECK (CHAR_LENGTH(TRIM(`state`))>0);
ALTER TABLE `credit_events` ADD CONSTRAINT `ck_credit_events_0` CHECK (CHAR_LENGTH(TRIM(`kind`))>0);
ALTER TABLE `expenses` ADD CONSTRAINT `ck_expenses_0` CHECK (`amount`>=0);
ALTER TABLE `money_events` ADD CONSTRAINT `ck_money_events_0` CHECK (CHAR_LENGTH(TRIM(`category`))>0);
ALTER TABLE `suppliers` ADD CONSTRAINT `ck_suppliers_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `supplier_items` ADD CONSTRAINT `ck_supplier_items_0` CHECK (`available`>=0);
ALTER TABLE `supplier_items` ADD CONSTRAINT `ck_supplier_items_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `supplier_prices` ADD CONSTRAINT `ck_supplier_prices_0` CHECK (`price`>=0);
ALTER TABLE `supplier_prices` ADD CONSTRAINT `ck_supplier_prices_1` CHECK (ends_at>starts_at);
ALTER TABLE `sourcing_links` ADD CONSTRAINT `ck_sourcing_links_0` CHECK (valid_to>valid_from);
ALTER TABLE `offers` ADD CONSTRAINT `ck_offers_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `offer_lines` ADD CONSTRAINT `ck_offer_lines_0` CHECK (`qty`>0);
ALTER TABLE `offer_lines` ADD CONSTRAINT `ck_offer_lines_1` CHECK (`unit_price`>=0);
ALTER TABLE `purchase_orders` ADD CONSTRAINT `ck_purchase_orders_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `po_versions` ADD CONSTRAINT `ck_po_versions_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `po_versions` ADD CONSTRAINT `ck_po_versions_1` CHECK (`total`>=0);
ALTER TABLE `po_version_lines` ADD CONSTRAINT `ck_po_version_lines_0` CHECK (`ordered`>0);
ALTER TABLE `po_version_lines` ADD CONSTRAINT `ck_po_version_lines_1` CHECK (`unit_price`>=0);
ALTER TABLE `po_closures` ADD CONSTRAINT `ck_po_closures_0` CHECK (CHAR_LENGTH(TRIM(`kind`))>0);
ALTER TABLE `po_closures` ADD CONSTRAINT `ck_po_closures_1` CHECK (`remaining_received` IN (0,1));
ALTER TABLE `closed_quantities` ADD CONSTRAINT `ck_closed_quantities_0` CHECK (`qty`>0);
ALTER TABLE `po_payments` ADD CONSTRAINT `ck_po_payments_0` CHECK (`amount`>=0);
ALTER TABLE `po_payments` ADD CONSTRAINT `ck_po_payments_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `reason_codes` ADD CONSTRAINT `ck_reason_codes_0` CHECK (CHAR_LENGTH(TRIM(`effect`))>0);
ALTER TABLE `reason_codes` ADD CONSTRAINT `ck_reason_codes_1` CHECK (`active` IN (0,1));
ALTER TABLE `supplier_facts` ADD CONSTRAINT `ck_supplier_facts_0` CHECK (CHAR_LENGTH(TRIM(`fact_type`))>0);
ALTER TABLE `supplier_facts` ADD CONSTRAINT `ck_supplier_facts_1` CHECK (CHAR_LENGTH(TRIM(`state`))>0);
ALTER TABLE `supplier_reviews` ADD CONSTRAINT `ck_supplier_reviews_0` CHECK (CHAR_LENGTH(TRIM(`category`))>0);
ALTER TABLE `messages` ADD CONSTRAINT `ck_messages_0` CHECK (CHAR_LENGTH(TRIM(`mode`))>0);
ALTER TABLE `messages` ADD CONSTRAINT `ck_messages_1` CHECK (`popup` IN (0,1));
ALTER TABLE `messages` ADD CONSTRAINT `ck_messages_2` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `recipients` ADD CONSTRAINT `ck_recipients_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `tasks` ADD CONSTRAINT `ck_tasks_0` CHECK (CHAR_LENGTH(TRIM(`kind`))>0);
ALTER TABLE `tasks` ADD CONSTRAINT `ck_tasks_1` CHECK (CHAR_LENGTH(TRIM(`subject_type`))>0);
ALTER TABLE `tasks` ADD CONSTRAINT `ck_tasks_2` CHECK (CHAR_LENGTH(TRIM(`state`))>0);
ALTER TABLE `reminders` ADD CONSTRAINT `ck_reminders_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `notifications` ADD CONSTRAINT `ck_notifications_0` CHECK (`popup` IN (0,1));
ALTER TABLE `reflections` ADD CONSTRAINT `ck_reflections_0` CHECK (CHAR_LENGTH(TRIM(`kind`))>0);
ALTER TABLE `reflections` ADD CONSTRAINT `ck_reflections_1` CHECK (CHAR_LENGTH(TRIM(`audience`))>0);
ALTER TABLE `reflections` ADD CONSTRAINT `ck_reflections_2` CHECK (`enabled` IN (0,1));
ALTER TABLE `reflection_slots` ADD CONSTRAINT `ck_reflection_slots_0` CHECK (ends_at>starts_at);
ALTER TABLE `files` ADD CONSTRAINT `ck_files_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `attachments` ADD CONSTRAINT `ck_attachments_0` CHECK (CHAR_LENGTH(TRIM(`subject_type`))>0);
ALTER TABLE `attachments` ADD CONSTRAINT `ck_attachments_1` CHECK (CHAR_LENGTH(TRIM(`purpose`))>0);
ALTER TABLE `documents` ADD CONSTRAINT `ck_documents_0` CHECK (CHAR_LENGTH(TRIM(`kind`))>0);
ALTER TABLE `documents` ADD CONSTRAINT `ck_documents_1` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `imports` ADD CONSTRAINT `ck_imports_0` CHECK (CHAR_LENGTH(TRIM(`kind`))>0);
ALTER TABLE `imports` ADD CONSTRAINT `ck_imports_1` CHECK (`dry_run` IN (0,1));
ALTER TABLE `imports` ADD CONSTRAINT `ck_imports_2` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `import_rows` ADD CONSTRAINT `ck_import_rows_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
ALTER TABLE `import_rows` ADD CONSTRAINT `ck_import_rows_1` CHECK (CHAR_LENGTH(TRIM(`result_type`))>0);
ALTER TABLE `audit_events` ADD CONSTRAINT `ck_audit_events_0` CHECK (CHAR_LENGTH(TRIM(`subject_type`))>0);
ALTER TABLE `request_keys` ADD CONSTRAINT `ck_request_keys_0` CHECK (CHAR_LENGTH(TRIM(`state`))>0);
ALTER TABLE `outbox` ADD CONSTRAINT `ck_outbox_0` CHECK (CHAR_LENGTH(TRIM(`status`))>0);
CREATE TRIGGER lock_stock_moves_update BEFORE UPDATE ON `stock_moves` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_stock_moves_delete BEFORE DELETE ON `stock_moves` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_cost_issues_update BEFORE UPDATE ON `cost_issues` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_cost_issues_delete BEFORE DELETE ON `cost_issues` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_potential_entries_update BEFORE UPDATE ON `potential_entries` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_potential_entries_delete BEFORE DELETE ON `potential_entries` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_credit_events_update BEFORE UPDATE ON `credit_events` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_credit_events_delete BEFORE DELETE ON `credit_events` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_money_events_update BEFORE UPDATE ON `money_events` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_money_events_delete BEFORE DELETE ON `money_events` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_audit_events_update BEFORE UPDATE ON `audit_events` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_audit_events_delete BEFORE DELETE ON `audit_events` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_account_events_update BEFORE UPDATE ON `account_events` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_account_events_delete BEFORE DELETE ON `account_events` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_order_events_update BEFORE UPDATE ON `order_events` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
CREATE TRIGGER lock_order_events_delete BEFORE DELETE ON `order_events` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Jurnal hanya menerima entri baru';
-- Gagal sebelum DDL pensiun jika ada data bisnis yang memerlukan rekonsiliasi.
CREATE TEMPORARY TABLE v11_requires_empty_legacy (id INT PRIMARY KEY);
INSERT INTO v11_requires_empty_legacy VALUES(1);
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `demodataset` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `workspacestate` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `affiliation` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `invitation` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `product` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `productprice` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `stockmovement` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `orderdraft` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `draftitem` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `commissionrule` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `salesorder` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `orderitem` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `incomingpayment` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `salereturn` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `commission` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `commissioncorrection` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `bankrequest` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `payoutbatch` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `payouttransfer` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `payoutcommission` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `transferattempt` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `businessjournal` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `businessaudit` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `businessrequest` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `customer_order` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `customer_order_line` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `order_location` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `order_stock` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `order_stock_event` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `customer_invoice` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `order_bank_transfer` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `order_payment_allocation` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `order_payment_refund` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `order_catalog_preview` LIMIT 1;
INSERT INTO v11_requires_empty_legacy SELECT 1 FROM `branch_order_bank_account` LIMIT 1;
DROP TEMPORARY TABLE v11_requires_empty_legacy;
DROP TABLE `affiliation`;
DROP TABLE `branch_order_bank_account`;
DROP TABLE `businessaudit`;
DROP TABLE `businessjournal`;
DROP TABLE `businessrequest`;
DROP TABLE `commissioncorrection`;
DROP TABLE `customer_order_line`;
DROP TABLE `demodataset`;
DROP TABLE `draftitem`;
DROP TABLE `invitation`;
DROP TABLE `order_catalog_preview`;
DROP TABLE `order_payment_refund`;
DROP TABLE `order_stock_event`;
DROP TABLE `payoutcommission`;
DROP TABLE `productprice`;
DROP TABLE `stockmovement`;
DROP TABLE `transferattempt`;
DROP TABLE `workspacestate`;
DROP TABLE `commission`;
DROP TABLE `order_payment_allocation`;
DROP TABLE `order_stock`;
DROP TABLE `orderdraft`;
DROP TABLE `payouttransfer`;
DROP TABLE `salereturn`;
DROP TABLE `bankrequest`;
DROP TABLE `customer_invoice`;
DROP TABLE `incomingpayment`;
DROP TABLE `order_bank_transfer`;
DROP TABLE `orderitem`;
DROP TABLE `payoutbatch`;
DROP TABLE `customer_order`;
DROP TABLE `product`;
DROP TABLE `salesorder`;
DROP TABLE `commissionrule`;
DROP TABLE `order_location`;
RENAME TABLE `account` TO `transition_account`,
`roleassignment` TO `transition_roleassignment`,
`permissionassignment` TO `transition_permissionassignment`,
`session` TO `transition_session`,
`challenge` TO `transition_challenge`,
`profilephoto` TO `transition_profilephoto`,
`recoveryattempt` TO `transition_recoveryattempt`,
`recoveryrequest` TO `transition_recoveryrequest`,
`auditevent` TO `transition_auditevent`,
`authpolicy` TO `transition_authpolicy`;
