# Zare Farm

A Persian RTL dairy-farm management app, maintained independently from the legacy `ZARE.app` repository.

## Current state

This repository contains the current Lovable-generated application scaffold and source snapshot. It is **not yet a completed or verified production app**. Core areas represented in the current code include herd, pens, milk records, feed/rations, reproduction and health events, reports, settings, PWA support, and JSON import validation.

## Development

Requirements: Bun (lockfile included) or Node.js.

```sh
bun install
bun run dev
bun run build
bun run test
```

Copy `.env.example` to `.env` and fill in the Supabase project values for the environment you control. Never commit real credentials or private keys.

## Data migration

The legacy farm exports are being normalized separately before import. Do not treat empty inventory quantities or placeholder ingredient prices as real measurements. Preserve original source exports when importing and verify counts after restore.

## Design direction

Mobile-first, Persian RTL, white and jade-green palette, clear priority alerts, quick entry, offline-friendly storage, and explicit backup/restore.

## Separation from legacy

This repository is `ZARE.FARM`. The existing `ZARE.app` repository is not modified by this project.
