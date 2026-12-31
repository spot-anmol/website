# CLAUDE.md

Anmol Gupta's personal site: hand-written static HTML, CSS and vanilla JS. No framework, packages or build step. GitHub Pages serves the repo root at https://spot-anmol.github.io/website/.

## Files

| Path | Role |
|---|---|
| `index.html` | homepage: ridgeline hero, work, today, experience, testimonials, writing, about, contact |
| `pages/blog.html` | list of posts |
| `pages/resume.html` | full resume, with full and one-page PDF downloads |
| `tools/resume-one-page.html` | source of the one-page PDF |
| `pages/awards.html` | linked from About |
| `selected-work/` | one page for each item under Selected work on the homepage |
| `posts/` | articles, kebab-case file names |
| `assets/css/site.css` | colour tokens, type, header, footer, lists, article body; used by every page |
| `assets/css/home.css`, `assets/css/resume.css` | homepage only; resume only (sheet, phone, print) |
| `assets/css/work.css` | `selected-work/` pages only: two columns, picture, website button |
| `assets/js/site.js` | phone menu |
| `assets/js/home.js` | hero depth and contact form (posts to Formspree) |
| `assets/docs/` | resume PDFs, full and one page |
| `tools/build-resume.sh` | makes the resume PDFs from their pages |
| `tools/build-search-files.py` | makes `sitemap.xml`, `llms.txt` and `llms-full.txt` from the pages; never edit those three by hand |
| `google4359710d8abdbc8c.html` | proves site ownership to Google Search Console; never edit or delete |
| `README.md`, `.github/images/` | GitHub front page and its four screenshots; retake them after a visible redesign |
| `tests/` | link, fact and layout checks |

## Rules

- **Shared header and footer.** Every page repeats the same header, footer and `site.js` tag. Only `../` depth and `aria-current="page"` differ. A change goes into every page and into `HEADER` / `FOOTER` in `tests/static.mjs`.
- All internal links are relative. File names are case-sensitive on GitHub Pages.
- Colours and fonts are the tokens at the top of `site.css`. Light theme only. Motion only in the homepage hero, and none under reduced motion.
- Pages must work without JavaScript and have no sideways scroll from 360px.
- Keep old `.html` paths and the `#slide01` to `#slide07` anchors: people may have bookmarked them.
- No phone number anywhere. No claim or number without a source.
- `docs/` and `.superpowers/` are private and git-ignored. Never commit them.
- The user currently wants no new unit or UI tests. Check changes by hand and run the existing scripts as they are.

## Adding a post

1. Copy a file in `posts/`. Change `<title>` (ends with "Anmol Gupta"), the description (50 to 170 characters), the `og:` tags, `h1`, date and the `.prose` body.
2. Save its photo as `assets/images/posts/<post name>.jpg` (about 1080px wide, under 150 KB) with `width` and `height` on the `img`. Add an `li` to `pages/blog.html`, newest first.
3. Writing in `index.html` shows posts the owner chose: two TestMu AI blog articles (linked to the originals, also first in `pages/blog.html`) and three older posts. Change them only if asked.

## Adding a selected work page

1. Copy a page in `selected-work/`, such as `kaneai.html`. Change the title (ends with "Anmol Gupta"), the description, the `og:` tags, `h1`, the one-line intro and the `.prose` text: an opening summary of 4 to 5 lines that explains it all to a first-time reader, then details under short headings (250 to 400 words) with bold lead-ins (My role straight after the summary, then Problem, What it does, Impact).
2. Replace the inline `<svg class="art">` and its `aria-label`. Every picture uses a 480 x 400 canvas, flat faceted shapes in the `site.css` colours, light from the upper left, and rhododendron for one thing only. Labels are at least 20 units, so they stay readable on phones. No motion, no logos, no made-up numbers or screenshots.
3. Point `.visit` at the product's website and name the product in its `aria-label`. If there is no website, delete the whole `.visit` paragraph; the picture then takes the column and stays in view on desktop.
4. Link the title under Selected work in `index.html`.

## Photo and social image

- The only portrait is `assets/images/profile-small.jpg`: square, 360 x 360, about 30 KB, shown as a circle. Replace that one file, keeping the face centred.
- `assets/images/share.png` (1200 x 630) is the link preview on every page. To remake it, screenshot the homepage at 1200 x 630 with the header, intro text, button, ridge labels and later sections hidden in DevTools: name above the headline (34px), headline 68px, scene 1200px wide with 46px top margin. Do this after changing the headline or ridges.
- Hero positions are percentages of a 1440 x 700 grid. Ridge labels sit on peaks of the layer with `data-depth="0.6"`; move both together.

## Resume

There are two versions, both laid out by `resume.css`:

- `pages/resume.html`: the full resume people read online, on two A4 sheets. Its TestMu AI bullets match Experience on the homepage.
- `tools/resume-one-page.html`: the source of the one-page PDF only. No page links to it.

After an edit, rebuild and commit both PDFs:

```
bash tools/build-resume.sh            # one page
PAGES=2 bash tools/build-resume.sh pages/resume.html assets/docs/anmol-gupta-resume-full.pdf
```

The script needs Chrome (set `CHROME` if it is not in Applications) and keeps the old PDF if the page count is wrong. If a version is too long, shorten the text or lower the `--r-*` values on its `.sheet`. Check the phone view too.

## Facts that repeat

Change these in every place, then rebuild the PDFs:

- Homepage and both resumes: role titles and dates, TestMu AI figures, Timble figures, project figures, degrees.
- Within `index.html`: career steps appear on the ridge, in the small-screen list and in Experience.
- Post titles and blurbs: `index.html` and `pages/blog.html`.
- Selected work facts: `index.html`, the page in `selected-work/`, and the resume where the item appears.

## Checks, preview, deploy

```
node tests/static.mjs                 # every page: head tags, header, footer, links, banned content
node tests/browser.mjs                # layout and menu in headless Chrome
python3 -m http.server 8000           # preview at http://localhost:8000
```

After changing, adding or removing a page, run `python3 tools/build-search-files.py` and commit what it writes. Each page needs its own `canonical` and `og:url` address; the script stops if a canonical is wrong.

Deploy by pushing to `main`; the site goes live directly. The owner wants finished, checked changes pushed straight away.
