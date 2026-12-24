# Family Tree

A custom, re-rootable family tree for the Almeida / Marques / Silva family of Madeira.
All **149 people** in `public/data.json` are always on screen, with the focused person
in the middle:

- **Landscape:** father's branch on the **left**, mother's branch on the **right**,
  children/descendants **below**, partner's family above.
- **Portrait (phone):** father's branch **up**, mother's branch and children
  **down**, partner's family up-right — generations wrap into compact grids so the
  tree is tall and narrow instead of one huge horizontal strip.
- **Click any person** to re-center the whole tree on them, with their parents on the
  two sides and their descendants below. The detail panel shows all recorded facts,
  dates, occupation, notes and clickable parents / partners / children / siblings.
- **Search** (`/` to focus, arrow keys + Enter), **drag** to pan, **scroll / pinch** to
  zoom, `+`/`-`/`0` keyboard shortcuts, and three themes: **parchment** (default,
  inspired by `docs/reference/tree-style-reference.png`), **light**, and **dark**.
- Distant generations fade and shrink slightly, with descendants receding the most, to
  keep the hierarchy readable when the whole tree is visible.

**Live site:** https://Yeshey.github.io/family-tree

## Reference & research

- [`docs/reference/tree-style-reference.png`](docs/reference/tree-style-reference.png) —
  visual reference for the parchment/antique-map look and the smaller, lighter
  descendants.
- [`docs/research-prompt.md`](docs/research-prompt.md) — copy-paste prompt for a browser
  agent to research Portuguese/Madeira parish and civil records, plus the current data
  gaps, source list and privacy rules.

## Develop

```bash
direnv allow   # or: nix develop
npm install
npm run dev    # http://localhost:5173/family-tree/
```

Node is pinned by `.nvmrc`; the Nix flake provides Node and npm.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on `0.0.0.0` |
| `npm run build` | Type-check (`tsc --noEmit`) and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | TypeScript check only |
| `npm run validate:data` | Structural validation of `public/data.json` |
| `npm run test:layout` | Layout test: all 149 people × 2 orientations — every person placed once, zero overlaps, focus at the origin |
| `npm test` | `validate:data` + `test:layout` |
| `npm run deploy` | Build and push `dist/` to the `gh-pages` branch |

### Deploy / CI

- `.github/workflows/ci.yml` — on every push/PR to `main`: `npm ci`, data validation,
  layout test for every focus person, type-check and build; uploads `dist` as an
  artifact.
- `.github/workflows/deploy.yml` — on pushes to `main` (or manual run): runs the same
  tests and publishes `dist/` to GitHub Pages via `peaceiris/actions-gh-pages`
  (Settings → Pages → Source: `gh-pages` branch / root).
- `.github/workflows/auto-dependency-deploy.yml` — weekly `npm update`; commits only if
  validation, layout tests and build all pass (which then triggers a deploy), and opens
  an issue on failure so the live site is never left broken.

## Architecture

No graph library is used at runtime. The tree is a deterministic layout engine plus
plain HTML cards and an SVG edge layer, so it is fast, testable, and fully under our
control.

| File | Responsibility |
| --- | --- |
| `src/types.ts` | Shared data, partition and layout types |
| `src/data.ts` | Normalises `data.json` (both sides of `rels`), indexes parents/children/partners, computes generations, relations, ages, display names |
| `src/partition.ts` | Splits the family around the focus into disjoint `paternal`, `maternal`, `descendants`, `partner` wings plus the centre block |
| `src/layout.ts` | Card/partnership-block layout: generation layers, barycenter ordering, stress relaxation, wing placement, collision resolution, overlap check |
| `src/render.ts` | Builds zone panels, parent/partner edges, cards, and the detail panel HTML |
| `src/main.ts` | App state, pan/zoom/pinch gestures, focus changes, hash routing (`#person_id`), search, theme, panel, responsive orientation switch |
| `src/style.css` | Themes, layout styles, responsive phone bottom sheet |
| `scripts/validate-data.mjs` | Data integrity checks used by CI and `npm test` |
| `scripts/check-layout.ts` | Exhaustive layout test for every person in both orientations |

### How the layout works

1. **Partition** around the focus person: centre = focus + partners; descendants =
   blood descendants + their partners; paternal = blood kindred of the father;
   maternal = blood kindred of the mother (shared relatives tie-break to paternal);
   partner = blood kindred of the focus's partners and any remaining people, so every
   person is always placed.
2. **Each wing** groups couples/co-parents into partnership blocks, orders each
   generation layer with barycenter sweeps, then relaxes positions with a
   pool-adjacent-violators pass so blocks stay near their relatives without overlapping.
3. **Map to the screen:** sideways wings (left/right) extend by generation along the
   horizontal axis and wrap dense generations into columns; vertical wings
   (up/down) stack generations vertically and wrap each generation into a grid of
   blocks. Portrait tries side-by-side and stacked lane arrangements and picks the one
   that gives the largest all-visible fit.
4. **Fit view:** every card stays inside the viewport, with the focus kept as close to
   dead-centre as the bounds allow. The focus person is always at world `(0, 0)`.

### Data format

`public/data.json` is an array of people:

```json
{
  "id": "joao_filipe",
  "data": {
    "first name": "João Filipe",
    "last name": "Silva de Almeida",
    "gender": "M",
    "born": "19 July 2002",
    "died": "",
    "job": "",
    "notes": ""
  },
  "rels": { "spouses": ["..."], "children": ["..."] }
}
```

- Relationships may be listed from either side; `buildModel` symmetrises spouses,
  children and parent links.
- `first name` may be a placeholder like `Unknown` (rendered in italics).
- Any extra `data` keys are shown as additional "Life & records" fields in the detail
  panel. `notes` are shown in a highlighted block.
- `public/data.json` is the single source of truth; there is no in-app editor anymore
  (edit the JSON directly, then run `npm run validate:data && npm test`).

## Updating the tree

1. Add or edit people in `public/data.json` (use the browser-agent prompt in
   `docs/research-prompt.md` to gather sourced facts).
2. Run `npm run validate:data` — catches duplicate IDs, broken relationship
   references, asymmetric links and missing required fields.
3. Run `npm test` — validates the data and lays out every person in both orientations
   to guarantee everyone is visible and nothing overlaps.
4. Commit and push to `main`; GitHub Actions tests, builds and publishes to Pages.

## Local static bundle without npm

If the npm registry is unavailable, the app can be bundled with any local `esbuild`:

```bash
ESBUILD=/path/to/esbuild
$ESBUILD src/main.ts --bundle --minify --format=esm --target=es2020 \
  --define:import.meta.env='{"BASE_URL":"./"}' --outdir=dist/assets \
  --loader:.css=css
cp public/data.json public/favicon.svg public/icons.svg dist/
# rewrite %BASE_URL% -> ./ in index.html and load ./assets/main.css + ./assets/main.js
python3 -m http.server 8787 --bind 0.0.0.0 --directory dist
```
