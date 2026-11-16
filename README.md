# Homepage

My personal homepage at [sowiemark.us](https://sowiemark.us): a scroll-driven story through my career, rendered with Three.js, followed by a classic CV with projects and the tech behind them.

Built with React, TypeScript, Vite and [React Three Fiber](https://r3f.docs.pmnd.rs/).

## Development

```bash
npm install
npm run dev
```

| Script              | What it does                                   |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Dev server with hot reload                     |
| `npm run build`     | Typecheck and production build into `dist/`    |
| `npm run preview`   | Serve the production build locally             |
| `npm run fmt`       | Format everything with oxfmt                   |
| `npm run fmt:check` | Check formatting (CI)                          |
| `npm run lint`      | Lint with oxlint                               |
| `npm run typecheck` | `tsc` without emitting                         |
| `npm test`          | Unit tests with Vitest (data integrity, utils) |

## Content

All texts live in typed modules under `src/content/`, in German and English:

- `cv.ts`: profile, work, education, projects
- `skills.ts`: technologies with icon and category
- `ui.ts`: interface strings

Images and icons are served from `public/`. The content tests check that every referenced skill and asset exists.

## Deployment

Every push to `main` builds a Docker image (nginx serving the static build on port 2025) and publishes it to the GitHub Container Registry:

```bash
docker pull ghcr.io/sowiemarkus/homepage:latest
docker run -p 2025:2025 ghcr.io/sowiemarkus/homepage:latest
```
