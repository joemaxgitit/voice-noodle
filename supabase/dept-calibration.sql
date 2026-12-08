-- ============================================================
-- Calibration: moves the grader's scores onto the manager's scale, learned
-- from the answer key (lib/calibration.ts). Also clears the current opener
-- lessons (one of them pushed scoring the wrong way); Retune writes new ones.
-- Safe to run more than once.
-- ============================================================
set lock_timeout = '5s';

alter table public.dept_guidance add column if not exists calibration jsonb;

update public.dept_guidance
   set lessons = null, key_hash = null, key_agreement = null,
       last_test = 'Dec 8: lessons cleared; scores now calibrated to the answer key.'
 where dept = 'openers';

notify pgrst, 'reload schema';

select dept, lessons is null as lessons_cleared, calibration from public.dept_guidance order by dept;
