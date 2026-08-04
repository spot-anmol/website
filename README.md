# My Website

Anmol Gupta's personal profile & portfolio site. Static HTML/CSS/JS, served via GitHub Pages.

**Live at:** https://spot-anmol.github.io/website/

## Structure

```
index.html          Homepage (single-page fullPage.js scroller)
posts/              Blog articles
case-studies/       AI-engineering case studies
pages/              Blog listing, awards, certifications
assets/
  css/ js/ fonts/   Shared theme (TemplateMo + Bootstrap)
  images/           Images and favicon
  docs/             PDFs
  css/article.css   Themed layout for posts, case studies & the blog listing
```

## Develop

No build step. Edit files and preview locally over HTTP so relative paths resolve:

```
python3 -m http.server 8000   # http://localhost:8000
```

Deploy by pushing to `main` — GitHub Pages serves the repo root directly.
