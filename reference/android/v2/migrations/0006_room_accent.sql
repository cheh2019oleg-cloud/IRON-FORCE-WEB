ALTER TABLE rooms ADD COLUMN accent TEXT NOT NULL DEFAULT 'orange' CHECK (accent IN ('orange','green','blue'));
