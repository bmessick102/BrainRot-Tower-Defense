// Account limits shared by the game's backends (v0.19.9: one copy instead of one per backend). The Supabase server
// enforces the same village limit in SQL (supabase/schema.sql and the base-limit migrations), so change both together.
export const MAX_BASES = 5;
