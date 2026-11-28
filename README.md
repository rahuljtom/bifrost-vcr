# Bifrost growth plan: VCR and tapes

One page: a small TV, a VCR and a rack of tapes. Plain HTML, CSS and JS; no build step.

## Run it
Browsers block a page from reading `tapes.json` and the content files when it is opened straight from disk (`file://`). In this folder run:

```bash
python3 -m http.server 8765
```

then open http://localhost:8765. (Videos themselves play from disk without a server; the tape list and the slide text do not.)

## Controls
`1`–`4` load a tape (the rack order: Pitch, Part 1, Part 2, First Cut) · `Space` or `→` next · `←` back · `Esc` eject · `F` fullscreen · `N` notes · `C` CRT effect on/off.
On the document tape, `↓` / `↑` scroll a long page, and `Space` scrolls first, then turns the page. On the video tapes, `Space` plays and pauses and the arrows skip 5 seconds. On touch screens, back, next and eject buttons appear.

## Add or change a tape (data only)
Edit `tapes.json`. The order of the array is the rack order from top to bottom; `key` is the number key.

| field | meaning |
|---|---|
| `key`, `name`, `color`, `tag` | number key, label on the tape, colour band, optional small flag (for example START HERE) |
| `type` | `video`, `slides` or `doc` |
| `file` | video path, for `video` tapes (a missing file shows a frame that names it) |
| `source`, `split` | Markdown file for `slides` / `doc` tapes; `split` is `hr` (pages separated by `---`) or `h2` (each `## ` heading is a page) |

## Content files (Markdown)
`content/part1.md` (the deck, one slide per `---`) and `content/part2.md` (the detail document, one page per `## ` section). They hold the final Part 1 and Part 2 wording.

Supported: `#` headline (first one is the page title), paragraphs, `-` and `1.` lists, `|` tables, `>` quotes, `**bold**`, `*italic*`, `[links](https://…)`, images `![credit line](assets/stills/xx.jpg "https://profile-link")` (shown in a right-hand column with the credit under it), a final paragraph starting `Source:` (set in the footer), `<!-- notes: speaker notes -->` and `<!-- cover -->` for a title slide.

## Files
`index.html`, `style.css`, `app.js`, `md.js`, `tapes.json`, `content/`, `assets/pitch.mp4`, `assets/stills/` (third-party screenshots; each shows its credit line).
