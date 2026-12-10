-- Safe to run once on an existing database; preserves existing sales.
SET @has_ppn_persen = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'table_penjualan'
      AND column_name = 'ppn_persen'
);

SET @migration_sql = IF(
    @has_ppn_persen = 0,
    'ALTER TABLE table_penjualan ADD COLUMN ppn_persen DECIMAL(5,2) NOT NULL DEFAULT 2.50 AFTER subtotal',
    'SELECT ''ppn_persen already exists'' AS migration_status'
);

PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;
