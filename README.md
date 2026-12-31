# AI Breakout

React 19 + React Compiler + Vite + Tailwind CSS v4, TypeScript.

```bash
pnpm install
pnpm dev      # http://localhost:5173
pnpm build
pnpm lint           # oxlint
pnpm lint:fix
pnpm format         # oxfmt
pnpm format:check
```

React Compiler runs via Babel (`@rolldown/plugin-babel` + `reactCompilerPreset`) in `vite.config.ts`.

## GitHub Pages

Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. Pushes to
`main` and manually triggered runs build and deploy the app to
`https://supernaibaf.github.io/ai-breakout/`. The deployment workflow sets Vite's base path
to `/ai-breakout/`; local builds retain the default root path.

Playing requires Chrome with WebMCP enabled, as explained on the home screen.
