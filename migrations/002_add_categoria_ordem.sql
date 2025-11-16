-- Add ordem column to categoria table
ALTER TABLE categoria ADD COLUMN ordem INT DEFAULT 0;

-- Set initial ordem values based on current id order
UPDATE categoria SET ordem = id * 10;
