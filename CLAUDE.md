# CLAUDE.md – GIC Forge Kit starter

Part of GIC Forge Kit. The plan, rules and current state live in the sibling monorepo: read `../gic-forge-kit/CLAUDE.md` and `../gic-forge-kit/docs/16-status-and-handoff.md` first; the `gic-forge-kit` skill is in `../gic-forge-kit/.claude/skills/`.

- This repo is the template new apps start from. `scripts/init.mjs` turns it into a project and deletes itself; `@gic-forge-kit/create-app` (monorepo `tools/create-app`) runs the same script. A new init option that takes a value must also be added to `initOptions` in `tools/create-app/index.mjs`.
- Files listed in `scripts/init.config.json` (`textFiles`) are rewritten by init – keep the template's name/title/description strings in them exact.
- The libraries come from `vendor/*.tgz` during the trial (`npm run sync-kit`).
- Verify: `npm ci && npm run build && npm test && npm run test:server && npm run test:init`.
