# Third parties

Ringo uses very few, and builds what matters inside Interlace (Ofri, 2026-12-14). Every direct
dependency of a Ringo repo is listed here with a reason to keep it or the Interlace package that
will replace it. `node scripts/third-parties.mjs` fails on any dependency not in this table.

Kinds, from PRINCIPLES.md rule 2: we complement the platforms and beat every small third party.
- **platform**: stays. Vite+, Next.js, NestJS and what they stand on (react, typescript, the
  eslint host, Tailwind, Base UI).
- **utility**: a small library or supporting CLI. Interlace builds a drop-in, graded by its own
  tests, and this row goes when that ships.
- **ours**: already an Interlace-family package.
- **types**: type definitions for a platform.

| Package | Repo | Kind | Keep because / replaced by |
|---|---|---|---|
| burgee | lab | ours | Interlace (ours) |
| eslint-plugin-mcp-sdk-security | lab | ours | Interlace (ours) |
| eslint-plugin-node-security | lab | ours | Interlace (ours) |
| eslint-plugin-secure-coding | lab | ours | Interlace (ours) |
| eslint | lab | platform | the host our plugins run in; an oxc-based host is its own intent |
| @typescript-eslint/parser | lab | utility | reads TS for the scan; an oxc parser built in Interlace replaces it |
| next | ringosec | platform | static export of the site; replace when Interlace ships a static site builder |
| react | ringosec | platform | Interlace UI is React |
| react-dom | ringosec | platform | Interlace UI is React |
| typescript | ringosec | platform | type checking |
| tailwindcss | ringosec | platform | Interlace UI styles are Tailwind |
| @tailwindcss/postcss | ringosec | platform | Tailwind's build step |
| tw-animate-css | ringosec | utility | pulled in by Interlace UI; replaced by Interlace motion tokens |
| @base-ui-components/react | ringosec | utility | Interlace UI primitives; duplicate of @base-ui/react, remove one |
| @base-ui/react | ringosec | platform | Interlace UI primitives |
| class-variance-authority | ringosec | utility | Interlace UI variants; a few lines in Interlace replace it |
| clsx | ringosec | utility | class joining; replaced by an Interlace `cn` with no deps |
| tailwind-merge | ringosec | utility | Interlace `cn`; replaced with it |
| lucide-react | ringosec | utility | icons; replaced by an Interlace icon set |
| @types/node | ringosec | types | types only |
| @types/react | ringosec | types | types only |
| @types/react-dom | ringosec | types | types only |
| oxc-parser | lab | utility | parses repo and package source for `scripts/reach.mjs`, which never executes it |
