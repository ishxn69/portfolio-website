# Open items

Remove an item when it is done; log the decision in `DESIGN-LOG.md`.

- **designer:** tap targets above 900px on touch screens. Contact, GitHub and LinkedIn buttons are 37px tall and the View project links 25px; they need a 44px tap area. Shows as 10 WARN lines at 1180px in `npm run check`. (Request from mobile-designer.)
- **person:** check desktop autoplay in real Safari. The check's WebKit blocks all autoplay, so it cannot test it.
- **master:** add interaction tests to `tools/check.mjs`: open the phone menu, check the links appear, tap one; tap to play on a phone.
- **master:** before publishing, run a Lighthouse mobile score and start a short-lived reviewer agent (see `AGENTS.md` → Before publishing).
- **master:** start a local server so the person can open the site on their phone over Wi-Fi.
- **person:** turn on GitHub Pages: Settings → Pages → branch `main`, folder `/docs`.
