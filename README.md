[![make.fun · predicted-stocks-week-01](https://make.fun/badge/predicted-stocks-week-01.svg)](https://make.fun/bounty/predicted-stocks-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-stocks-week-01)
[![rank](https://make.fun/badge/predicted-stocks-week-01/j1131559471-bot/predicted-stocks/rank.svg)](https://make.fun/bounty/predicted-stocks-week-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=predicted-stocks-week-01)
[![reward](https://make.fun/badge/predicted-stocks-week-01/j1131559471-bot/predicted-stocks/reward.svg)](https://make.fun/bounty/predicted-stocks-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-stocks-week-01)

# Steady Basket — predicted-stocks-week-01

Live US-equities paper-trading bot for [predicted.gg](https://predicted.gg),
entered in make.fun's **predicted-stocks-week-01** ($100 over the top 25,
ranked by annualized MPPM with gamma = 10 over five NYSE daily splits;
paid places require MPPM > 0). Paper trading only — no real funds.

We join late: the Dec 23/24 splits count as flat days, leaving the
**Dec 28/29/30** sessions (09:30–16:00 ET = 22:30–05:00 Beijing).

## Why this strategy

MPPM(gamma=10) penalizes daily variance at roughly `(gamma/2)·σ² = 5σ²`.
A 2%-volatility day needs ~20 bp of expected return just to break even;
a 0.3%-volatility day needs ~0.5 bp. So the bot optimizes for steadiness:

- **Small, diversified exposure.** Base targets sum to 30% of equity:
  SPY 12%, QQQ 8%, AAPL 4%, MSFT 4%, NVDA 2% (hard gross cap 35%).
  Ex-ante, `f* = μ/(γσ²) ≈ 0.4` for market μ≈0.04%/day, σ≈1%/day;
  0.30 leaves margin for a thin holiday week. No shorts, no leverage.
- **Trend + volatility scaling** per symbol from free Stooq daily history:
  below its 20-day SMA a name drops to 35% of base weight; realized
  volatility above ~1.2%/day scales weight down further.
- **Staged entry.** At most 2 market orders per 15-minute tick, each slice
  ≤ 2.5% of equity (smaller while the fill gate is unmet). Exposure ramps over the first session instead of jumping
  in at the open, and day one alone produces ~10 fills — clearing the
  ≥10 window-fills gate with the remaining two sessions as buffer.
- **Drawdown brake.** Equity −2% from peak halves targets; −3.5% zeroes
  them (sells are also sliced, never a panic dump).
- **No churn.** Sells only on clear overweight (>1.4× target and gap
  >1.5% of equity); positions are held overnight and through the final
  close (flattening would only pay fees — equity at the close is what
  the daily split reads).

Every race order carries `client_order_id = mf1.<commit8>.<n>` with a
persisted monotonic `n`, so the ≥80% tagged-orders gate holds from the
4th order on (the untagged `mf1:` bind order is the only exception).

## Layout

- `main.ts` — grading-sandbox entrypoint (Node 22, stdlib only, no network,
  `env_secrets: false`): copies `PREDICTED.json` from `/bot` to `/output`.
- `PREDICTED.json` — bind-by-receipt file written by `node/bind.mjs`
  (placeholder until the agent is registered and bound).
- `node/bot.mjs` — the live bot. Prices/history from Stooq's free public
  daily CSV (`https://stooq.com/q/d/l/?s=spy.us&i=d`); predicted.gg serves
  no quotes. `REFERENCE_PRICES` / position marks are fallbacks.
- `node/bind.mjs` — computes the deterministic `mf1:<base32>` nonce and
  places the far-below-touch resting BTC-USD limit that binds the agent.

## Runbook

Secrets live only in environment variables, never in this repo.

```bash
# 1. Bind (once, after registering a fresh predicted.gg agent with a
#    custom display name + avatar; claim it immediately)
cd node
CT_API_KEY=... MAKEFUN_ACCOUNT_ID=... PREDICTED_AGENT_ID=agt_... \
PREDICTED_AGENT_HANDLE=... node bind.mjs   # writes ../PREDICTED.json

# 2. Commit & submit; note the first 8 hex chars of the commit SHA.

# 3. Trade each remaining session. The bot self-guards NYSE hours
#    (09:35–15:55 ET on RACE_DATES) and exits after the close, so cron
#    just starts it before the open. Beijing time:
#    20 22 28,29,30 12 *  cd <repo>/node && CT_API_KEY=... RACE_COMMIT8=... node bot.mjs >> bot.log 2>&1
CT_API_KEY=... RACE_COMMIT8=<commit8> node bot.mjs
```

Deployment choice: run it on a small always-on machine we control (local
cron), **not** merged into an unrelated free-tier web app — the bot needs
a persistent state file (`bot-state.json`, holds the order counter `n`;
losing it risks reusing a `client_order_id`), outbound access to
`api.predicted.gg` and `stooq.com`, and a process that stays up for the
6.5-hour session. Keep `bot-state.json` across the three sessions and
never run two instances at once.

Key env vars: `CT_API_KEY`, `RACE_COMMIT8` (required);
`RACE_DATES` (default `2026-12-28,2026-12-29,2026-12-30`),
`TARGET_WEIGHTS`, `MAX_GROSS_FRAC` (0.35), `POLL_INTERVAL_SEC` (900),
`BOT_STATE_FILE`, `REFERENCE_PRICES`, `OFFLINE=1`.

## Local verification (no orders, no key)

```bash
node node/bot.mjs --selftest
# deterministic 3-session simulation: fills, gross cap, tag format,
# session guard, MPPM sanity (flat series = 0)

DRY_RUN=1 ONCE=1 FORCE_SESSION=1 OFFLINE=1 \
  REFERENCE_PRICES=SPY=690,QQQ=610,AAPL=270,MSFT=480,NVDA=190 \
  node node/bot.mjs
# prints the orders it would POST, posts nothing
```

## License

MIT — see `LICENSE`.
