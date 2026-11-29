# Homepage

My personal homepage at [sowiemark.us](https://sowiemark.us). It tells how I got from Android apps to cloud infrastructure in a few 3D scenes, then switches to a classic CV with my projects.

Built with React, TypeScript, Vite, [three.js](https://threejs.org/) and [React Three Fiber](https://r3f.docs.pmnd.rs/).

![Opening screen with the phone](docs/screenshots/hero.webp)

|                                                                                                                   |                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| ![The green wave chapter: a rider on a road bike with the phone on the handlebar](docs/screenshots/thesis.webp)   | ![The digital twins chapter: a wind turbine and a solar field on a hill](docs/screenshots/twins.webp) |
| ![The cloud chapter: a data center hall as a point cloud, with a VM being scheduled](docs/screenshots/cloud.webp) | ![The project cards of the CV](docs/screenshots/projects.webp)                                        |

## How it works

One fixed WebGL canvas (the stage) sits behind the page. Each chapter of the story is a normal section of the page that scrolls by, and each one has a scene on the stage:

| Section       | Scene                                                                      |
| ------------- | -------------------------------------------------------------------------- |
| Hero          | A phone that types code and opens the apps I built                         |
| Thesis        | A road bike with the phone on the handlebar, riding a green wave of lights |
| Digital twins | A wind turbine and a solar field with live readings                        |
| Cloud         | A data center where Cortex places VMs on hosts                             |
| CV            | A slowly turning starfield behind the CV and the project cards             |

Scrolling only decides which scene the page wants. The **director** (`src/stage/director.ts`) plays the transitions at their own speed, so a fast scroll never skips or scrubs an animation. Between two scenes the objects dissolve into a point cloud that flies over and forms the next scene (`src/stage/morph/`). The phone is the exception: it flies straight onto the bike's handlebar while the bike builds up around it.

Each scene lives in `src/stage/scenes/<name>/` and keeps its animation as pure functions of time (`loop.ts`), which keeps them testable.

Without WebGL the chapters fall back to plain text. With `prefers-reduced-motion` the transitions become quick cuts.

## Development

```bash
npm install
npm run dev
```

| Script              | What it does                                  |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Dev server with hot reload                    |
| `npm run build`     | Typecheck and production build into `dist/`   |
| `npm run preview`   | Serve the production build locally            |
| `npm run fmt`       | Format everything with oxfmt                  |
| `npm run fmt:check` | Check formatting (CI)                         |
| `npm run lint`      | Lint with oxlint                              |
| `npm run typecheck` | `tsc` without emitting                        |
| `npm test`          | Unit tests with Vitest (content, scene logic) |

## Content

All texts live in typed modules under `src/content/`, in German and English:

- `cv.ts`: profile, the skills on the opening screen, work, education, projects
- `story.ts`: the story chapters
- `skills.ts`: technologies with icon and category
- `ui.ts`: interface strings

Images, icons and project screenshots are served from `public/`. The content tests check that every referenced skill and asset exists.

## Deployment

Every push to `main` builds a Docker image (nginx serving the static build on port 2025) and publishes it to the GitHub Container Registry:

```bash
docker pull ghcr.io/sowiemarkus/homepage:latest
docker run -p 2025:2025 ghcr.io/sowiemarkus/homepage:latest
```

Link previews (Open Graph) need absolute URLs. Set the repository variable `SITE_URL` (e.g. `https://example.com`) and the build adds `og:url`, a canonical link and an absolute `og:image`. Without it the tags stay relative. The preview image is `public/og.png` (1200×630).
