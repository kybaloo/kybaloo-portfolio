# Florentin Tchangai — Portfolio

Bilingual (English/French) portfolio of Florentin Tchangai, a
**software engineer and solution architect** based in Lomé, Togo.

## Pages

Same paths in both languages, under `/en` (default) and `/fr`:

- `/` — the home page, with its WebGL scene
- `/work` — the projects; `?preview=<slug>` opens one in a panel
- `/work/<slug>` — one project: a full case study, or a short page
- `/about`, `/expertise`, `/contact`

The URLs of the previous site redirect to these. A Sanity setup (Studio at
`/studio`, draft mode) is in place but no page reads from it: the content
lives in `src/content`.

## Content and drafts

Projects, jobs and education entries carry a `status`. A `draft` shows up in
development, on Vercel previews and when building with `SHOW_DRAFTS=1`, never
in production. `npm run build` first checks the content and stops on an error.

## Tech stack

- **Next.js 16** (App Router, Turbopack, React Server Components)
- **React 19**
- **TypeScript**, strict mode
- **Tailwind CSS v4**, CSS-first design tokens (semantic color roles only —
  no raw hex values or absolute colors in components), and CSS modules for the
  composed pages
- **Base UI**, through restyled shadcn components
- **WebGL 2 and GSAP** — the home scene, loaded after the title
- **next-intl** — localized routing (`/en`, `/fr`)
- **Resend** — contact form delivery
- **Vitest** — unit tests
- **Playwright** — end-to-end tests
- **ESLint 9** (flat config) and **Prettier**
- Deployed on **Vercel**

## Local setup

Requires Node.js 24 (pinned in `.nvmrc`) and npm — this project does not use
pnpm or yarn.

```bash
git clone https://github.com/kybaloo/kybaloo-portfolio.git
cd kybaloo-portfolio
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) — it redirects to `/fr`
or `/en` depending on the browser's language.

## Environment variables

See `.env.example`. `NEXT_PUBLIC_SITE_URL` is the canonical site URL used to
build absolute URLs (metadata, sitemap, `robots.txt`). It is optional: in its
absence the app uses `https://kybaloo.vercel.app` on Vercel, and
`http://localhost:3000` elsewhere. Set it once a custom domain answers.

`RESEND_API_KEY`, `CONTACT_TO` and `CONTACT_FROM` let the contact form send
messages through [Resend](https://resend.com). Without the first two, the
page shows the email address and no form. It decides at build time, so
redeploy after setting them.

## Scripts

| Command                    | Purpose                                               |
| -------------------------- | ----------------------------------------------------- |
| `npm run dev`              | Start the dev server                                  |
| `npm run build`            | Production build                                      |
| `npm start`                | Serve the production build                            |
| `npm run lint`             | ESLint                                                |
| `npm run typecheck`        | `tsc --noEmit`                                        |
| `npm run format`           | Format the codebase with Prettier                     |
| `npm run format:check`     | Check formatting without writing (used in CI)         |
| `npm test`                 | Unit tests (Vitest)                                   |
| `npm run test:watch`       | Unit tests, watch mode                                |
| `npm run test:e2e`         | End-to-end tests, with drafts then as published       |
| `npm run verify`           | Every check above, as CI runs them                    |
| `npm run vitrines`         | Render the project visuals from `scripts/vitrines`    |
| `npm run validate:archive` | Verify the archived content in `docs/content-archive` |

## Project layout

```
src/
  app/
    (site)/[locale]/       Routes for the bilingual site (layout, pages)
    (studio)/studio/       Sanity Studio
    fil/[name]/            The drawn threads, served as static SVG files
    global-not-found.tsx   The only 404 page, in the visitor's language
    admin/                 Legacy admin path — returns 410 Gone
    robots.ts              robots.txt
    sitemap.ts             sitemap.xml
  components/
    home/                  Sections of the home page
    layout/                Header, menu, footer, page transitions
    ui/                    shadcn components (Base UI), restyled
  modules/                 One folder per feature: projects, case-study, about,
                           expertise, contact
  fil/                     The thread drawings, and the WebGL scene (`scene/`)
  content/                 Projects, career and domains, checked before every build
  i18n/                    next-intl routing, navigation, request config
  lib/                     Site metadata, legacy redirects
  sanity/                  Schemas, queries and client, unused by the pages
  fonts/                   Newsreader display cut and its license
  styles/globals.css       Tailwind v4 tokens: the single, dark palette
messages/
  en.json, fr.json         Translated strings — kept in sync, same keys in both files
docs/
  mesures.md               Page weight and Lighthouse scores, as measured
  design/                  Approved mockups, the reference for every page
  content-archive/         Content extracted from the previous site
  superpowers/             Specs and implementation plans
tests/
  unit/                    Vitest
  e2e/                     Playwright; `budget.spec.ts` caps the page weight
```

## License

Apache License 2.0 — see `LICENSE`.
