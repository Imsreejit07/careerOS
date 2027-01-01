-- ============================================================================
-- CareerOS — Performance Indexes Migration
-- Run this in: Supabase Dashboard → SQL Editor → New query
-- ============================================================================

-- Speed up runAnalysis DB-level cache lookup by input_hash
CREATE INDEX IF NOT EXISTS idx_analyses_user_type_hash
  ON analyses(user_id, type, input_hash)
  WHERE input_hash IS NOT NULL;

-- Speed up tracker list sorting by updated_at DESC
CREATE INDEX IF NOT EXISTS idx_applications_user_updated
  ON applications(user_id, updated_at DESC);

-- Speed up dashboard status aggregation
CREATE INDEX IF NOT EXISTS idx_applications_user_status
  ON applications(user_id, status);

-- Speed up lifetime/per-tool usage count queries
CREATE INDEX IF NOT EXISTS idx_usage_user_tool
  ON usage_events(user_id, tool);
