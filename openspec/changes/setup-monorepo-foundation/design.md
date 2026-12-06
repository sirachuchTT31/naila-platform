# Design: setup-monorepo-foundation

## Repository layout

npm Workspaces discovers `apps/*` and `packages/*`; Turborepo coordinates build, dev, lint, test, and typecheck tasks. The root package is private and contains orchestration scripts only.

## Instruction hierarchy

Root policy remains authoritative. Existing app and package `AGENTS.md` files provide scoped constraints. Deferred apps retain placeholder-only instructions.

## Compatibility boundary

The manifest records npm `11.9.0` and a Turborepo dependency range. Native OpenSpec configuration is intentionally not fabricated until the installed OpenSpec version is known. PStack is not introduced unless its compatibility with that OpenSpec version is proven.
