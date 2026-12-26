-- てくてくlog のテーブルだけを対象にした権限の整理。草野球アプリのテーブルには触らない。
-- 状態: 適用済み（2026-12-26、migration 名 tekuteku_permissions）
begin;

-- 1) 自分のデータだけを扱えるルールを、ログイン済みユーザー限定で作り直す（重複していた users_self は廃止）
drop policy if exists "users_self" on public.tekuteku_users;
drop policy if exists "users own profile" on public.tekuteku_users;
create policy "users own profile" on public.tekuteku_users for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "users own goals" on public.tekuteku_step_goals;
create policy "users own goals" on public.tekuteku_step_goals for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "users own logs" on public.tekuteku_step_logs;
create policy "users own logs" on public.tekuteku_step_logs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "users can manage own routes" on public.tekuteku_saved_routes;
create policy "users can manage own routes" on public.tekuteku_saved_routes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 2) 使っていない権限を外す
revoke all on public.tekuteku_users, public.tekuteku_step_goals, public.tekuteku_step_logs, public.tekuteku_saved_routes from anon;
revoke truncate, references, trigger on public.tekuteku_users, public.tekuteku_step_goals, public.tekuteku_step_logs, public.tekuteku_saved_routes from authenticated;
-- 自動停止を防ぐ /api/keepalive が使う。上のルールにより行は1件も返らない
grant select on public.tekuteku_step_logs to anon;

-- 3) 保存ルートの一覧を速く取り出すための索引
create index if not exists idx_tekuteku_saved_routes_user on public.tekuteku_saved_routes (user_id, created_at desc);

commit;

-- 元に戻す場合: 1) の各 policy を「to authenticated」を外して作り直し、
-- grant all on <4テーブル> to anon, authenticated; drop index public.idx_tekuteku_saved_routes_user;
