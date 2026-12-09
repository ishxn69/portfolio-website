# Open items

Remove an item when it is done; log the decision in `DESIGN-LOG.md`.

- **master:** Firefox can't be automated on this Mac: headless Firefox (Playwright's and the Firefox 162 app) fails with "Could not find profile folder". The check SKIPs it; retry after a Playwright/Firefox/macOS update. Windows Firefox/Edge fonts (Segoe UI) are still unverified on screen.
- **person → designer:** real text still needed for the three project cards (titles, descriptions, tools, links); they still hold Lorem.
- **person:** the hero video (`docs/intro.mp4`, still `intro-still.jpg`) is stock footage of another man; replace it with the person's own intro video.
- **person:** decide whether to keep the experiments `SCROLL CUE` (covers the video edge on desktop and the LinkedIn button on phones for ~1.9s) and `TIMELINE FILL`; see `AGENTS.md` → Page conventions.
- **person:** decide whether to remove `docs/profile-pic.png` (656KB original, unused; the site uses `profile-pic.jpg`, but anything in `docs/` is public once Pages is on).
- **person → designer (optional):** over the black Projects section the translucent sticky nav looks light grey and "Projects." shows through faintly; keep, or make it more opaque there.
- **person:** add resume PDF to docs/ and link the Download Resume button to it (nav `#resumeBtn`, currently `href="#"`; add the `download` attribute).
- **designer (optional):** screen readers read the About profile card before the lede, because the phone order (h2 → lede → card → copy) is CSS-only. Moving `.profile` after `.lede` in the HTML would fix it; the person has not asked for it.
- **person:** Samsung Internet darkens the page by default (see `tools/screenshots/samsung-*.png`). It reads fine, but the typing caret almost disappears. Keep it, or opt out with `<meta name="color-scheme" content="only light">`.
- **person:** in real Safari, check desktop video autoplay and the sticky nav's blur. The check's WebKit blocks autoplay and doesn't render the blur.
- **master:** add interaction tests to `tools/check.mjs`: open the phone menu, check the links appear, tap one; tap to play on a phone.
- **master:** before publishing, run a Lighthouse mobile score and start a short-lived reviewer agent (see `AGENTS.md` → Before publishing).
- **master:** start a local server so the person can open the site on their phone over Wi-Fi.
- **person:** turn on GitHub Pages: Settings → Pages → branch `main`, folder `/docs`.
