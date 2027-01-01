<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Look of fields and cards

The owner chose this style (reference: davai.az); keep it for anything new. Colours stay the site's own.

- Cards: `.card` in `app/globals.css` (white, 20px corners, hairline ring, deep soft shadow). Each form
  section, the result and each list entry is its own card. Panels inside a card are `bg-raised`, no border.
- Fields: `.field-box` (12px corners, hairline edge, soft ring on focus), unit inside without a divider.
  Quick choices for a field go inside its box, under a hairline (`shortcuts` of `NumberField`).
- Choices: `.chip` pills. Things that open: `.plus` in a circle.
- The car scenes (`components/scene`, `app/scene.css`) are not part of this and stay as they are.

## Pages made from data

- `/fuel-costs/*` (`lib/constants/answers.ts`, texts in `content/answers.ts`) are worked out at build time.
- Pictures for social networks: `npm run build && node scripts/share-pictures.mjs`, after a new title or calculator.
