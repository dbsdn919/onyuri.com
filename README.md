# onyuri.com

Static site for On Yuri, served by GitHub Pages (`CNAME`).

- `index.html`, `style.css`, `script.js`: no build step.
- Photos: WebP in `images/<project>/` (`<name>-2400.webp`, `<name>-1200.webp`) and `images/<project>/thumb/<name>.webp` (480px), listed in `PROJECTS` at the top of `script.js`. Originals stay outside the repo. The viewer picks 1200 or 2400 by screen size.
- Layout values come from the Figma file (1512 x 982 frames); see the variables at the top of `style.css`.
