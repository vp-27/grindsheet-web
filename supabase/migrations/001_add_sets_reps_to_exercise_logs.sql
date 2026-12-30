-- GrindSheet: optional sets and reps on a log.
--
-- Run once in the Supabase dashboard (SQL Editor) BEFORE using the Sets/Reps fields in the app.
-- Both columns are nullable, so existing rows and the PWA keep working unchanged.
-- Row Level Security policies are per-row and need no change for new columns.

alter table public.exercise_logs
  add column if not exists sets integer
    check (sets is null or (sets between 1 and 99)),
  add column if not exists reps integer
    check (reps is null or (reps between 1 and 999));

-- To undo:
--   alter table public.exercise_logs drop column if exists sets, drop column if exists reps;
