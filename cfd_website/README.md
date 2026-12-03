# Torvex Lab website

A static website: plain HTML, CSS and JavaScript. No framework, no build step and no external requests (the fonts are
self-hosted), so any static host can serve this folder as it is.

```
index.html                 overview: live flow hero, accuracy strip, workflow tabs, screenshots, new in build 135, tutorials
features.html              every feature of the current build, step by step, tagged 2-D / 3-D / new
tutorials/index.html       the tutorials, in learning order
tutorials/<name>.html      one tutorial per case: overview, the six steps with every value to type, check your result
docs.html                  reference manual: installation, every step, file formats, numerical methods, shortcuts, release notes
about.html                 about the developer
cases/*.html               redirects from the old case-study URLs to the tutorials (keeps old links working)
assets/css/style.css       every style (colours, fonts and spacing at the top, in :root)
assets/css/fonts.css       @font-face rules for the self-hosted fonts
assets/fonts/              Schibsted Grotesk, IBM Plex Sans, JetBrains Mono (woff2, SIL Open Font Licence)
assets/js/main.js          menu, header, scroll reveal, workflow tabs, contents highlighting, copy buttons, figure zoom, hero flow
assets/img/                logo, favicon, screenshots, portrait
assets/cases/<case>/       figures, thumbnails and exported data of each tutorial
reports/                   PDF reports (optional)
```

## Editing
* **Colours and fonts**: the variables at the top of `assets/css/style.css`. The accent is the app's own *Ocean* colour,
  orange is used only for heat.
* **New build**: search for `build 135` across the folder, and add a line to the release notes in `docs.html`.
* **Tutorial still waiting for results** (heat exchanger): the cells showing "—" in *Check your result* are for the
  Torvex Lab values. Replace `<td class="pending">—</td>` with `<td class="num">0.668</td>`, and change the chip
  `<span class="chip wip">Reference results in preparation</span>` to `<span class="chip ok">Checked against ε-NTU theory</span>`.
* **New tutorial**: copy one of `tutorials/*.html`, then add a card to `tutorials/index.html` and fix the next / previous links.
* **Figures**: clicking any figure opens it full size; add `<figure class="figure"><img …><figcaption>…</figcaption></figure>`.

## Previewing locally
Run `python -m http.server` in this folder and open http://localhost:8000 (opening the files directly also works).

## Hosting
The GitHub Pages workflow in `.github/workflows/static.yml` publishes this folder on every push to `main`.
Netlify or Cloudflare Pages work too: drag this folder onto the dashboard, or connect the repository.
