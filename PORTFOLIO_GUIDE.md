# Portfolio — editing guide

A bespoke single-page portfolio: **React (CRA) + GSAP/ScrollTrigger + Lenis** smooth scroll.
Dark "cinematic" theme with a warm amber accent. Everything content-related is **data-driven** — you edit data files, not JSX.

## Run it

```bash
npm install      # first time only
npm start        # dev server → http://localhost:3000
npm run build    # production build into /build
```

> The deploy treats lint warnings as errors. Before pushing, sanity-check with
> `CI=true npm run build` (PowerShell: `$env:CI="true"; npm run build`).

## Where to edit things

| Want to change…                         | Edit                                   |
|-----------------------------------------|----------------------------------------|
| Name, roles, bio, quote, email, socials | `src/data/site.js`                     |
| Skills & tools                          | `src/data/site.js` → `skills`          |
| Work experience / timeline              | `src/data/site.js` → `experience`      |
| **Projects** (the Work section)         | `src/data/projects.js`                 |
| Colors, fonts, spacing, motion          | `src/styles/tokens.css`                |

### Add a new project
1. Drop a screenshot in `public/work/`, e.g. `public/work/my-app.png`.
2. Copy the template block at the bottom of `src/data/projects.js`, fill it in,
   set `image: "/work/my-app.png"`. The layout adapts automatically.
3. *(Optional, recommended)* add a compressed sibling `public/work/my-app.webp`
   (any converter; ~1600px wide, quality ~80). The site serves the `.webp`
   automatically and falls back to the `.png` when no `.webp` exists, so
   skipping this step never breaks anything — it just loads slower.

Featured entries in `site.js → projects` that are **not** already in
`projects.js` (matched by title) appear in the "More projects" list under
the main showcase.

### Swap in your real assets (placeholders are in place now)
- **Your photo:** add `public/profile.jpg`, then set `profileImage: "/profile.jpg"` in `src/data/site.js`.
- **Project shots:** replace `public/work/techupgrad.png` / `thirtysix.png` (or add new ones).
- **Email:** set the real address in `site.js` (`email:`), used by the Contact section.
- **Résumé:** replace `public/DarshanParmarResume2.pdf`.

## Notes
- Respects `prefers-reduced-motion` (animations/smooth-scroll soften or disable).
- Pointer-only effects (custom cursor, 3D tilt, magnetic buttons, hero parallax)
  are skipped on touch devices — see `src/lib/interactions.js`.
- About-section stats are computed from the data files (roles, projects, unique
  skills, latest CGPA), so they update themselves.
- Hero portrait: `public/DarshanParmar-cutout.png` (+ `.webp`) is the original
  photo with the background removed. To change it, export a new transparent PNG
  at the same path (or point `profileCutout` in `site.js` elsewhere).
  `DarshanParmar.jpeg` is still used for link previews (Open Graph).
- Font: Bricolage Grotesque for everything (headings, body, labels, buttons),
  loaded in `public/index.html` and set in `src/styles/tokens.css`.
- Unused template files left in `src/Assets/` are safe to delete.
