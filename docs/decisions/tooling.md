# Tooling decisions

[Decision index](../DECISIONS.md) | [Product overview](../PLAN.md)

**Decision:** React 19 + React Compiler, Vite, Tailwind CSS v4 and TypeScript, managed
with pnpm, linted with oxlint and formatted with oxfmt.

**Rationale:** A fresh, fast setup with as few moving parts as possible.

**Constraints:** `package.json` is authoritative for versions and scripts.

## Build

- React Compiler runs through Babel: `@rolldown/plugin-babel` with `reactCompilerPreset()`
  from `@vitejs/plugin-react` (`vite.config.ts`). The native `compiler: true` option is
  experimental and not used.
- Tailwind v4 through `@tailwindcss/vite`; CSS entry is `src/index.css`.
- TypeScript is pinned to 6.0.x. The pin was made for `typescript-eslint`, which is no longer
  installed since the switch to oxlint; upgrading to TypeScript 7 is open.

## Lint and format

- oxlint replaces ESLint. `.oxlintrc.json` enables oxlint's native React Compiler rules
  (`react/purity`, `react/set-state-in-render`, …), so `eslint-plugin-react-hooks` is not needed.
- oxfmt with 4-space indentation, single quotes and 120-character lines (`.oxfmtrc.json`).
- Scripts: `pnpm lint`, `pnpm lint:fix`, `pnpm format`, `pnpm format:check`.
