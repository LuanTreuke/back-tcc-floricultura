-- Migration: add enabled column to produto
-- Adjust and run this SQL in your MySQL database (use backup before running in production)

ALTER TABLE `produto`
  ADD COLUMN `enabled` TINYINT(1) NOT NULL DEFAULT 1;

-- Verify:
-- SELECT id, nome, enabled FROM produto LIMIT 10;
