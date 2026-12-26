-- 新規登録時に tekuteku_users の行を自動で作る処理を廃止する。
-- 草野球アプリの新規登録でも動いてしまい、失敗すると登録ごと失敗するため。
-- 状態: 未適用。プロフィールを /onboarding で作る版を本番に公開したあとに、承認を得て適用する
begin;

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

commit;

-- 元に戻す場合:
-- create function public.handle_new_user() returns trigger language plpgsql security definer set search_path to 'public' as $$
-- begin
--   insert into public.tekuteku_users (id, api_token) values (new.id, gen_random_uuid())
--   on conflict (id) do update set api_token = coalesce(public.tekuteku_users.api_token, gen_random_uuid());
--   return new;
-- end; $$;
-- revoke all on function public.handle_new_user() from public, anon, authenticated;
-- create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
