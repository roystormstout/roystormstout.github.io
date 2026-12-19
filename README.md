# Roy Guo Portfolio

Run `npm ci` and `npm run dev` with Node 24. The homepage uses the Underground Rave design: an animated halftone character and a scrollable lineup of illustrated project posters.

Edit `src/projects.ts` to update the profile and projects. Keep projects newest first, with unique IDs and paired link URLs and labels. `npm run validate:content` runs the content tests.

`src/rave/printModels.ts` maps the seven projects to models in `src/rave/models/`. `stage.ts` provides the shared primitives, lighting, and materials. `ProjectPrint.tsx` handles input. Filters hide projects without resetting their controls or open descriptions.

`printPlayback.ts` loads the renderer when a print becomes visible, batches input per frame, and releases distant models. `printRenderer.ts` sizes each drawing buffer to the display density up to 720 pixels wide, shares one WebGL context and falls back to a software depth buffer. If the renderer fails to load, `public/prints/` supplies light and dark stills instead. Keep both stills current when changing a model.

`src/App.tsx` renders the portfolio and project illustrations. `src/Artwork.tsx` loads the Three.js scene in `src/rave/raveScene.ts` and handles sizing, interaction, motion preferences, and cleanup. `public/rave.webp` is the fallback when WebGL is unavailable or animation is paused.

`src/rave/Cable.tsx` connects the headphones to the project lineup and turntables. `cableRoute.ts` measures the visible prints when the layout changes, then scrubs the stroke and plug along the same SVG paths. When adding a project, include its socket symbol and artwork clearance there. The header motion control also disables the cable.

`public/portfolio.png` is the 1200 × 630 link preview. Visible prints loop subtle details independently of scroll position, capped at about 20 fps. Touch-first devices and devices reporting up to four logical cores target 30 fps for idle hero motion and 12 fps for idle prints.

Run `npm run check` to lint, run unit tests, and build. Install Chromium once with `npx playwright install chromium --only-shell`, then run `npm run test:browser`. Playwright starts a local production preview on port 4173 and compares software-rendered tile images against `tests/browser/snapshots/`. Review visual changes before updating those baselines with `npm run test:browser -- --update-snapshots`.

GitHub Actions runs both checks on pull requests and pushes to `main`. Successful pushes to `main` publish `dist` to GitHub Pages at https://ultroy.com/.
