---
name: DB libs rebuild rule
description: After any DB/lib schema change, libs must be rebuilt before typechecking artifact packages.
---

## Rule
After changing any file in `lib/` (db schema, api-spec, codegen output), run:
```
pnpm run typecheck:libs
```
before running `pnpm --filter @workspace/<artifact> run typecheck`.

**Why:** Artifact packages import compiled `.d.ts` from `lib/db`, `lib/api-client-react`, etc. If the declaration files are stale, TS reports false "no exported member" errors even though the source is correct.

**How to apply:** Any time a lib-level file changes and the artifact typecheck reports missing exports from `@workspace/*` packages — don't debug the imports, just rebuild libs first.
