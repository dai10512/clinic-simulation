# エージェントと AI ツールの分担（PM 用メモ）

親の Claude が PM。作る・直すのは `.claude/agents/` の担当（character・space・controls・ui）、医学の範囲は case-guardian、遊んで確かめるのは ux-review。コミット・push は PM がテストを通してからまとめて行う。

| 道具 | 使いどころ | 呼び方 | 注意 |
|---|---|---|---|
| Claude のエージェント（Sonnet、番人は Opus） | 作る・直す・通しで遊ぶ | Agent ツール | 持ち場のファイルだけ直す |
| Codex（codex-cli） | コミット後の別の目のレビュー（当たり判定・寸法・型） | `codex exec --sandbox read-only "..."` | 細かい数値のずれに強い。直しは PM が判断 |
| Gemini（Antigravity の `agy`） | ときどき、別の目の意見（UI の文・遊びの設計） | `agy -p "..."` | 週の上限あり（`agy usage`）。少しだけ使う |
| qwen3.6:35b-a3b（ローカル） | 画像の見比べ・下ごしらえ | Ollama `/api/chat`（images、`"think": false`） | 取り違えがあるので、自分の目で確かめたものだけ採る |

- どの道具の指摘も参考にとどめ、コードか画像で裏が取れたものだけを採る
- 医学的な内容は、どの道具にも足させない
