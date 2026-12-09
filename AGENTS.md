# Portfolio site

## One source of truth

`docs/index.html` is the website. GitHub Pages serves the `docs/` folder as it is (Settings → Pages → branch, `/docs`), so keep every path relative (`intro.mp4`, not `/intro.mp4`). Everything outside `docs/` stays unpublished.

One file serves every screen. Desktop and phone layouts differ only through CSS media queries inside that file.

## Canvas frames are previews

The Multipeer canvas shows two frames built from `docs/index.html`. Multipeer stores them in the workspace folder, one level up:

- `../.designs/frame-6.html`: desktop preview, 1440px wide
- `../.designs/frame-7.html`: phone preview, 390px wide

Edit `docs/index.html` only. The master agent rebuilds both frames from it after each change with `tools/sync-frames.sh`. Frames cannot run scripts or play video, so they show `../.assets/intro-still.jpg` in place of the video. The canvas also skips SVG icons whose stroke is set in CSS (the Menu button, the sound icon): judge those from the check's screenshots, not the frames.

## Who owns what

| Agent | Owns |
|---|---|
| designer | HTML structure, copy, base styles, desktop layout: every rule outside the phone media queries |
| mobile-designer | rules inside `@media (max-width:900px)` and narrower queries |

When you need a change in the other agent's part, finish your reply with a line that starts `REQUEST for <agent>:` and describe the change. The master agent passes it on.

## Every change

1. Read `DESIGN-LOG.md` first, to see what the other agent decided.
2. Run the full layout check from `tools/`: `npm run check`. It sweeps every width from 320 to 1920px in 10px steps, plus both sides of each `@media` break point, in Chrome and in WebKit (Safari's engine); phones held sideways (560–940px wide, 320–430px tall); and phone and tablet widths with Roboto, Android's font. Then it saves full-page screenshots at 320, 390, 820, 1180, 1440 and 1920px to `tools/screenshots/<engine>-<width>.png`.
   - Done means no FAIL your change added. A WARN is worth fixing when it falls in your part.
   - Look at the screenshots for the widths your change touches: the check catches overflow, not ugliness.
   - First run on a new machine: `npm run setup`.
3. Add one line to `DESIGN-LOG.md`: date, your name, what changed and why.

A Stop hook (`.claude/settings.json` → `tools/stop-hook.mjs`) runs the fast check (`npm run check:fast`, Chrome sweep, about 3 seconds) each time you finish a turn after `docs/index.html` changed. It blocks you only for failures your change added, and shows them; fix them and finish again.

## Before publishing

The master agent starts a short-lived reviewer agent that looks at every screenshot in both engines and reports problems; each one goes to the agent that owns that part.
