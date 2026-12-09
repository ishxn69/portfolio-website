# Open items

Remove an item when it is done; log the decision in `DESIGN-LOG.md`.

- **person → designer:** real text still needed for the three project cards (titles, descriptions, tools, links) and the "Get in touch" line; they still hold Lorem.
- **person:** add resume PDF to docs/ and link the Download Resume button to it (nav `#resumeBtn`, currently `href="#"`; add the `download` attribute).
- **designer (optional):** screen readers read the About profile card before the lede, because the phone order (h2 → lede → card → copy) is CSS-only. Moving `.profile` after `.lede` in the HTML would fix it; the person has not asked for it.
- **person:** check desktop autoplay in real Safari. The check's WebKit blocks all autoplay, so it cannot test it.
- **master:** add interaction tests to `tools/check.mjs`: open the phone menu, check the links appear, tap one; tap to play on a phone.
- **master:** before publishing, run a Lighthouse mobile score and start a short-lived reviewer agent (see `AGENTS.md` → Before publishing).
- **master:** start a local server so the person can open the site on their phone over Wi-Fi.
- **person:** turn on GitHub Pages: Settings → Pages → branch `main`, folder `/docs`.
