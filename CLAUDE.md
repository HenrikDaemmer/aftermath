# AFTERMATH – notes for AI assistants

Read docs/ARCHITECTURE.md and docs/CONTRIBUTING.md first.

- The future is a pure function of level + interventions (src/timeline/resolve.ts). Never mutate world state from scenes.
- New items/levels/rules are new files in items/defs, levels/defs, timeline/rules (auto-registered via import.meta.glob). Do not edit core/ for content.
- Keep timeline code deterministic and Phaser-free; add a Vitest test for new behaviour.
- src/shared/types.ts is shared by both devs: only add optional fields unless asked.
- Before finishing: `npm test && npm run build`.
- Hackathon scope: simple over clever, no backend, no networking.
- After changing levels or items: `npm run level:report` and commit docs/level-report.md.
