-- Safe to run once on an existing database; preserves existing sales.
SET @has_payment_method = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'table_penjualan'
      AND column_name = 'metode_pembayaran'
);

SET @migration_sql = IF(
    @has_payment_method = 0,
    'ALTER TABLE table_penjualan ADD COLUMN metode_pembayaran VARCHAR(30) NOT NULL DEFAULT ''Tunai'' AFTER customer',
    'SELECT ''metode_pembayaran already exists'' AS migration_status'
);

PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;
