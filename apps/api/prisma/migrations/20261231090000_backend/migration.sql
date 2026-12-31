-- D33. Hanya menambah. Tabel 3.2 yang sudah ada tidak diubah bentuknya.
-- Isi aplikasi disimpan utuh per entitas dan bernomor revisi. Tabel 3.2 diisi dalam transaksi yang sama,
-- sehingga pemeriksaan dan trigger di sana ikut menjaga setiap perubahan.
CREATE TABLE `entities` (
    `kind` VARCHAR(16) NOT NULL,
    `ref` VARCHAR(64) NOT NULL,
    `pos` BIGINT NOT NULL,
    `rev` BIGINT UNSIGNED NOT NULL,
    `data` LONGTEXT NULL,

    INDEX `entities_rev_idx`(`rev`),
    PRIMARY KEY (`kind`, `ref`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- Satu baris. Menguncinya membuat semua perubahan berurutan, di berapa pun server yang menyala.
CREATE TABLE `clock` (
    `id` TINYINT UNSIGNED NOT NULL,
    `rev` BIGINT UNSIGNED NOT NULL,
    `pos` BIGINT NOT NULL,
    `environment` VARCHAR(16) NULL,

    PRIMARY KEY (`id`),
    CONSTRAINT `ck_clock_single` CHECK (`id` = 1)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
INSERT INTO `clock` VALUES (1, 0, 0, NULL);

CREATE TABLE `rate_limits` (
    `id` CHAR(64) NOT NULL,
    `hits` INTEGER UNSIGNED NOT NULL,
    `resets_at` DATETIME(3) NOT NULL,

    INDEX `rate_limits_resets_at_idx`(`resets_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

CREATE TABLE `file_bytes` (
    `file_id` BIGINT UNSIGNED NOT NULL,
    `data` LONGBLOB NOT NULL,

    PRIMARY KEY (`file_id`),
    CONSTRAINT `file_bytes_file_id_fkey` FOREIGN KEY (`file_id`) REFERENCES `files`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

CREATE TABLE `signing_keys` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `public_key` TEXT NOT NULL,
    `private_enc` TEXT NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `retired_at` DATETIME(3) NULL,
    `revoked_at` DATETIME(3) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- Setiap baris jejak audit memuat sidik baris sebelumnya, jadi baris yang diubah atau hilang bisa ditemukan.
ALTER TABLE `audit_events` ADD COLUMN `chain` CHAR(64) NULL;

ALTER TABLE `reflections`
    ADD COLUMN `arabic` TEXT NULL,
    ADD COLUMN `source` VARCHAR(191) NULL,
    ADD COLUMN `source_url` VARCHAR(191) NULL,
    ADD COLUMN `grade` VARCHAR(191) NULL,
    ADD UNIQUE INDEX `reflections_kind_reference_key`(`kind`, `reference`);

-- Segel yang sudah terbit. Satu dokumen dan revisi hanya punya satu segel.
CREATE TABLE `seals` (
    `doc` VARCHAR(64) NOT NULL,
    `token` TEXT NOT NULL,
    `kid` INTEGER UNSIGNED NOT NULL,
    `digest` VARCHAR(32) NOT NULL,
    `fingerprint` VARCHAR(64) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`doc`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
