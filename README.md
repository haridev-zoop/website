# Zoop — website (first draft)

Vanilla HTML + CSS + JS, built with Vite. No framework, ~5 kB of JS (gzipped).

```bash
npm install
npm run dev       # local dev server
npm run build     # production build → dist/
npm run assets    # re-optimise images from assets-src/ → public/img/
```

## How the hero works

- **Stage.** The hero is the Figma frame (`Desktop - 2`) rebuilt at 1:1 design pixels on a 1440×1000 stage,
  scaled with `--u`. Below 900px (or on tall portrait screens) it switches to a 390×760 mobile stage with its own
  positions. `--u` is set by a tiny inline script in `<head>` before first paint, so there's no layout shift.
- **ZOOP glitch.** Each letter cycles through its 5 materials from the "zoop letters — cut" sheet
  (`img/l-*.webp`). RGB split, slice displacement and a mid-glitch material swap; hover or tap any letter to trigger it.
- **Products and moods.** Four demo lots cycle on a 7-second auction clock (story bars, countdown ring, live bids,
  a SOLD stamp). Each lot sets a mood on `<html data-mood>`: the sky floods with a new colour from the phone outward,
  clouds re-tint, the starburst recolours and a sticker set pops in.
  Add a product in `PRODUCTS` in `src/main.js` and a mood in `src/style.css`.
- **Swipe to bid.** Drag the knob (or tap it, or press Enter) to place a bid. Confetti follows and the next lot starts.
- **Performance.** WebP everywhere, subset variable fonts, lazy below-the-fold images, and the animation loop runs only
  while the hero is on screen. Respects `prefers-reduced-motion`.

## Placeholder content

Everything below the manifesto (How it works → footer) is a stand-in in the same collage style, built from the
current site's copy. It will be replaced by the real designs.

The perfume, sunglasses and court-sneaker cut-outs are low-resolution (150–300px) originals from Figma. Swap in
higher-res cut-outs before launch.
