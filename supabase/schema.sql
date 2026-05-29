-- Run this in the Supabase SQL Editor to set up the database.

CREATE TABLE IF NOT EXISTS groups (
  id         UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  name       TEXT        NOT NULL,
  slug       TEXT        UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS members (
  id         UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id   UUID        REFERENCES groups(id) ON DELETE CASCADE NOT NULL,
  name       TEXT        NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS availability (
  id         UUID     DEFAULT gen_random_uuid() PRIMARY KEY,
  member_id  UUID     REFERENCES members(id) ON DELETE CASCADE NOT NULL,
  day        SMALLINT NOT NULL CHECK (day  >= 0 AND day  <= 6),
  slot       SMALLINT NOT NULL CHECK (slot >= 0 AND slot <= 47),
  UNIQUE (member_id, day, slot)
);

-- Indexes for fast look-ups
CREATE INDEX IF NOT EXISTS idx_members_group    ON members    (group_id);
CREATE INDEX IF NOT EXISTS idx_avail_member     ON availability (member_id);

-- Enable Row-Level Security (all reads public, writes via service role)
ALTER TABLE groups       ENABLE ROW LEVEL SECURITY;
ALTER TABLE members      ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability ENABLE ROW LEVEL SECURITY;

-- Anyone can read (needed for the heatmap and join page)
CREATE POLICY "public read groups"       ON groups       FOR SELECT USING (true);
CREATE POLICY "public read members"      ON members      FOR SELECT USING (true);
CREATE POLICY "public read availability" ON availability FOR SELECT USING (true);

-- Only service role (our API) can write – anon key gets no write access
-- (No additional INSERT/UPDATE/DELETE policies → only service_role can write)
