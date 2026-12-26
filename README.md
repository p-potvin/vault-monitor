# V.A.U.L.T Monitor

V.A.U.L.T Monitor is the Vault Authenticated Unified Ledger Telemetry Monitor: a front-facing dashboard for VaultWares internal ledger and logging systems.

This repo owns UI, routing, view state, and display components only. Normalized data comes from `vaultwares-api`:

- `GET /monitor/overview`
- `GET /monitor/health-ledger`
- `GET /monitor/agent-ledger`
- `GET /monitor/logging/kiwi`
- `GET /monitor/events/search`

`vaultwares-themes` is included as a submodule and supplies the look: vaultsqware (console and warm side by side), with its fonts, icons and charts. Every colour in this repo is a `--vwsq-*` token.

## Development

```powershell
npm install
npm run dev
```

The Vite dev server proxies `/monitor/*` to `https://api.vaultwares.ca` by default. Override that with `VITE_MONITOR_API_TARGET`.

## Data Boundary

The browser must not read `agent-ledger`, `health-ledger`, or Kiwi data directly. `vaultwares-api` owns adapters and normalization.

The current JSON/JSONL file-backed reads are transitional. `health-ledger`, `agent-ledger`, and Kiwi summaries need durable DB-backed ingestion behind the central API before richer search, alert acknowledgement, or incident actions are added.
