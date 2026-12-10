-- =====================================================================
-- Database : db_menu_privilege  (MySQL / MariaDB)
-- Cara pakai: phpMyAdmin -> tab "Import" -> pilih file ini -> Kirim
--             (database dibuat otomatis oleh script ini)
-- =====================================================================
CREATE DATABASE IF NOT EXISTS db_menu_privilege
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_menu_privilege;

-- ---------- reset (aman dijalankan ulang) ----------
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS table_penjualan_detail;
DROP TABLE IF EXISTS table_penjualan;
DROP TABLE IF EXISTS table_barang;
DROP TABLE IF EXISTS table_privilege_user;
DROP TABLE IF EXISTS table_product;
DROP TABLE IF EXISTS table_category;
DROP TABLE IF EXISTS table_menu;
DROP TABLE IF EXISTS table_user;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------- 1. table_user ----------
CREATE TABLE table_user (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,            -- BCrypt
    full_name     VARCHAR(100) NOT NULL,
    is_active     TINYINT(1)   NOT NULL DEFAULT 1
);

-- ---------- 2. table_menu ----------
-- Parent  : parent_id = 0, url_menu = '#'
-- Submenu : parent_id mengacu ke id menu parent
-- (parent_id tidak diberi FOREIGN KEY karena parent memakai nilai 0)
CREATE TABLE table_menu (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    menu_name  VARCHAR(100) NOT NULL,
    url_menu   VARCHAR(100) NOT NULL,
    parent_id  INT          NOT NULL DEFAULT 0,
    sort_order INT          NOT NULL DEFAULT 0,
    is_active  TINYINT(1)   NOT NULL DEFAULT 1
);

-- ---------- 3. table_privilege_user ----------
-- Hak akses 1 user terhadap 1 menu: read / create / update / delete
CREATE TABLE table_privilege_user (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    id_user    INT        NOT NULL,
    id_menu    INT        NOT NULL,
    is_active  TINYINT(1) NOT NULL DEFAULT 1,
    can_read   TINYINT(1) NOT NULL DEFAULT 0,
    can_create TINYINT(1) NOT NULL DEFAULT 0,
    can_update TINYINT(1) NOT NULL DEFAULT 0,
    can_delete TINYINT(1) NOT NULL DEFAULT 0,
    CONSTRAINT fk_priv_user FOREIGN KEY (id_user) REFERENCES table_user(id) ON DELETE CASCADE,
    CONSTRAINT fk_priv_menu FOREIGN KEY (id_menu) REFERENCES table_menu(id) ON DELETE CASCADE,
    CONSTRAINT uq_priv_user_menu UNIQUE (id_user, id_menu)
);

-- ---------- data contoh untuk halaman CRUD ----------
CREATE TABLE table_category (
    id   INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL
);

CREATE TABLE table_product (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(150)  NOT NULL,
    price       DECIMAL(18,2) NOT NULL DEFAULT 0,
    stock       INT           NOT NULL DEFAULT 0,
    category_id INT NULL,
    CONSTRAINT fk_product_category FOREIGN KEY (category_id) REFERENCES table_category(id) ON DELETE SET NULL
);

CREATE TABLE table_barang (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    kode        VARCHAR(50) NOT NULL UNIQUE,
    nama        VARCHAR(150) NOT NULL,
    kategori_id INT NOT NULL,
    harga       DECIMAL(18,2) NOT NULL DEFAULT 0,
    CONSTRAINT fk_barang_category FOREIGN KEY (kategori_id) REFERENCES table_category(id)
);

CREATE TABLE table_penjualan (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    no_transaksi VARCHAR(30) NOT NULL UNIQUE,
    tanggal      DATETIME NOT NULL,
    customer     VARCHAR(150) NOT NULL,
    metode_pembayaran VARCHAR(30) NOT NULL DEFAULT 'Tunai',
    subtotal     DECIMAL(18,2) NOT NULL DEFAULT 0,
    ppn_persen   DECIMAL(5,2) NOT NULL DEFAULT 2.50,
    ppn          DECIMAL(18,2) NOT NULL DEFAULT 0,
    total        DECIMAL(18,2) NOT NULL DEFAULT 0
);

CREATE TABLE table_penjualan_detail (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    penjualan_id   INT NOT NULL,
    barang_id      INT NOT NULL,
    qty            INT NOT NULL,
    harga          DECIMAL(18,2) NOT NULL,
    subtotal_item  DECIMAL(18,2) NOT NULL,
    CONSTRAINT fk_penjualan_detail_header FOREIGN KEY (penjualan_id) REFERENCES table_penjualan(id) ON DELETE CASCADE,
    CONSTRAINT fk_penjualan_detail_barang FOREIGN KEY (barang_id) REFERENCES table_barang(id)
);

-- =====================================================================
-- SEED DATA
-- =====================================================================

-- Menu (2 tingkat)
--   1 Master Data (#)  -> 2 Produk, 3 Kategori
--   4 Pengaturan  (#)  -> 5 Manajemen User, 6 Hak Akses
INSERT INTO table_menu (id, menu_name, url_menu, parent_id, sort_order, is_active) VALUES
 (1, 'Master Data',    '#',           0, 1, 1),
 (2, 'Produk',         '/products',   1, 1, 1),
 (3, 'Kategori',       '/categories', 1, 2, 1),
 (4, 'Pengaturan',     '#',           0, 2, 1),
 (5, 'Manajemen User', '/users',      4, 1, 1),
 (6, 'Hak Akses',      '/privileges', 4, 2, 1),
 (7, 'Tentang Aplikasi', '/about',    4, 3, 1),
 (8, 'Transaksi Penjualan', '#',      0, 3, 1),
 (9, 'Master Barang', '/barang',      8, 1, 1),
 (10, 'Daftar Penjualan', '/penjualan', 8, 2, 1),
 (11, 'Form Penjualan', '/penjualan/form', 8, 3, 1);

-- User: admin / admin123, kasir / kasir123, viewer / viewer123
INSERT INTO table_user (id, username, password_hash, full_name, is_active) VALUES
 (1, 'admin',  '$2b$10$Dtvsp.Zo2O.UI/5WJpu.oedzvE51prtdnR8KWh3vpJIVR/3yVpOti', 'Administrator', 1),
 (2, 'kasir',  '$2b$10$rLCFSXyfFpgomfGltKdde.hcQAEkvTvKQc/duYE7uaBgSxSqLmS3W', 'Kasir Toko',    1),
 (3, 'viewer', '$2b$10$aEemEZTvOOqZQmuuYZJW9.1E.5FcfXI7Hi6ZD00s..qjA.xP6AqT6', 'Pengamat',      1);

-- Privilege
--   admin  : semua menu, CRUD penuh
--   kasir  : Produk (read+create+update), Kategori (read saja)
--   viewer : Produk & Kategori (read saja)
INSERT INTO table_privilege_user (id_user, id_menu, is_active, can_read, can_create, can_update, can_delete) VALUES
 (1, 2, 1, 1, 1, 1, 1),
 (1, 3, 1, 1, 1, 1, 1),
 (1, 5, 1, 1, 1, 1, 1),
 (1, 6, 1, 1, 1, 1, 1),
 (2, 2, 1, 1, 1, 1, 0),
 (2, 3, 1, 1, 0, 0, 0),
 (3, 2, 1, 1, 0, 0, 0),
 (3, 3, 1, 1, 0, 0, 0),
 (1, 9, 1, 1, 1, 1, 1),
 (1, 10, 1, 1, 1, 1, 1),
 (1, 11, 1, 1, 1, 1, 1),
 (2, 9, 1, 1, 1, 1, 0),
 (2, 10, 1, 1, 1, 1, 1),
 (2, 11, 1, 1, 1, 1, 1),
 (3, 9, 1, 1, 0, 0, 0),
 (3, 10, 1, 1, 0, 0, 0),
 (3, 11, 1, 1, 0, 0, 0),
 -- menu "Tentang Aplikasi": semua user boleh melihat
 (1, 7, 1, 1, 0, 0, 0),
 (2, 7, 1, 1, 0, 0, 0),
 (3, 7, 1, 1, 0, 0, 0);

INSERT INTO table_category (name) VALUES ('Makanan'), ('Minuman'), ('Alat Tulis');
INSERT INTO table_product (name, price, stock, category_id) VALUES
 ('Roti Tawar',  15000, 40, 1),
 ('Teh Botol',    5000, 120, 2),
 ('Pulpen Hitam', 3500, 200, 3);

INSERT INTO table_barang (kode, nama, kategori_id, harga) VALUES
 ('MKN-001', 'Roti Tawar', 1, 15000),
 ('MKN-002', 'Kue Cokelat', 1, 12000),
 ('MKN-003', 'Biskuit Kelapa', 1, 9000),
 ('MNM-001', 'Teh Botol', 2, 5000),
 ('MNM-002', 'Air Mineral', 2, 3500),
 ('MNM-003', 'Kopi Susu', 2, 8000),
 ('ATK-001', 'Pulpen Hitam', 3, 3500),
 ('ATK-002', 'Pensil 2B', 3, 2500),
 ('ATK-003', 'Buku Tulis', 3, 7000),
 ('ATK-004', 'Penghapus', 3, 2000);

INSERT INTO table_penjualan (no_transaksi, tanggal, customer, subtotal, ppn, total) VALUES
 ('TRX-20251201-0001', '2025-12-01 09:30:00', 'Budi Santoso', 40000, 1000, 41000),
 ('TRX-20251202-0001', '2025-12-02 13:15:00', 'Siti Aminah', 23500, 587.50, 24087.50),
 ('TRX-20251203-0001', '2025-12-03 16:45:00', 'PT Sejahtera', 56000, 1400, 57400);

INSERT INTO table_penjualan_detail (penjualan_id, barang_id, qty, harga, subtotal_item) VALUES
 (1, 1, 2, 15000, 30000),
 (1, 4, 2, 5000, 10000),
 (2, 6, 2, 8000, 16000),
 (2, 9, 1, 7000, 7000),
 (2, 10, 1, 500, 500),
 (3, 3, 2, 9000, 18000),
 (3, 5, 2, 3500, 7000),
 (3, 7, 4, 3500, 14000),
 (3, 8, 4, 2500, 10000),
 (3, 9, 1, 7000, 7000);
