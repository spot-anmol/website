# My Website

Anmol Gupta's profile site: experience, selected work, writing and a one-page resume.

**Live at:** https://spot-anmol.github.io/website/

Hand-written HTML, CSS and JavaScript with no build step, served by GitHub Pages from `main`.

```
index.html       Homepage
pages/           Writing list, resume, awards, certifications
posts/           Articles
selected-work/   One page for each item in Selected work
assets/          CSS, JS, images, PDFs
tools/           build-resume.sh, which makes the resume PDF
tests/           Link and layout checks
```

```
python3 -m http.server 8000      # preview at http://localhost:8000
node tests/static.mjs            # page checks
node tests/browser.mjs           # layout checks (needs Chrome)
bash tools/build-resume.sh       # rebuild the PDF after editing the resume
```
