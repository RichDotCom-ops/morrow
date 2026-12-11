-- Security hardening pass 3 (applied to the live "morrow" project on 2026-12-11).
-- Only tightens: removes unneeded table privileges, speeds up RLS, adds an FK index.
revoke truncate, references, trigger on public.aveniq_cv_canvases from authenticated;
revoke truncate, references, trigger on public.morrow_recording_access from authenticated;
revoke truncate, references, trigger on public.morrow_recordings from authenticated;
revoke truncate, references, trigger on public.morrow_inbox from authenticated;
revoke truncate, references, trigger on public.morrow_room_members from authenticated;
create index if not exists morrow_recordings_created_by_idx on public.morrow_recordings (created_by);
alter policy rec_insert on public.morrow_recordings with check ((created_by = (select auth.uid())) and public.morrow_is_member(room) and path = (room || '/' || id::text) and (select count(*) from public.morrow_recordings r where r.created_by = (select auth.uid())) < 300);
alter policy rec_delete on public.morrow_recordings using (created_by = (select auth.uid()));
alter policy reca_select on public.morrow_recording_access using (user_id = (select auth.uid()));
alter policy reca_delete on public.morrow_recording_access using (user_id = (select auth.uid()));
