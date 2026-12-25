# データベースについて

- Supabase プロジェクト `gankicjpcfmiarmhzeqs`（管理画面での名前は `baseball-score`）を使用。
- **草野球成績アプリと同じDBを共有している。** `tekuteku_` で始まらないテーブル（games, at_bats など）と、共通の `auth.users` には触らない。
- ステージング用DBはない。Vercel のプレビューも本番と同じDBにつながるため、プレビューでの入力・削除は本番データに反映される。

| 種類 | 名前 |
|---|---|
| テーブル | `tekuteku_users` / `tekuteku_step_goals` / `tekuteku_step_logs` / `tekuteku_saved_routes` |
| 関数 | `sync_steps_by_token`（iPhoneショートカットからの歩数登録）、`regenerate_api_token`、`handle_new_user`（登録時トリガー） |

適用済みの変更履歴は Supabase の migrations が正。変更するときは内容を提示して承認を得てから適用し、同じSQLを `supabase/migrations/` に残す。
