# Clyde's Profile

A personal portfolio site — one self-contained page covering who I am, my projects,
team academic work, skills, education, what I'm currently learning, and how to reach me.
There is also a printable resume page at `resume.html`.

Repo: <https://github.com/ClydeLimbaga420/Clyde-s-Profile>

## Features

- **Dark mode** — moon/sun toggle, remembers the choice in `localStorage`
- **Background music** — theme-linked tracks (`lightFantasy.mp3` / `darkFantasy.mp3`), autoplay attempted on load with a first-interaction fallback, spinning disc animation
- **Seasonal effects** — falling snow/petals/leaves or summer fireflies, derived from the current month; in summer the hero photo morphs into a rotating sun
- **Birthday countdown** — live days/hours/minutes/seconds, with confetti on the day
- **Random greeting** — the hero says hi in a different language on each visit
- **Contribution calendar** — GitHub-style commit heatmap for the last 365 days including private contributions, with total, current/longest streaks, and active days; auto-refreshed daily by a GitHub Action into a separate branch so updates don't trigger Netlify redeploys
- **GitHub repo count** — public repository count pulled from the GitHub API in the About section
- **Contact form** — sends through EmailJS with success/error toasts
- **Content admin** — add/edit projects, people, contacts, and logos in `admin.html`; preview changes in the browser, then publish straight to GitHub or export `content.js`
- **Project pagination** — Featured and Academic grids show six cards per page with previous/next arrows when there are more
- **Certificates gallery** — certificate files live in `certs/`; beyond five cards the row scrolls horizontally with arrows and auto-advance
- Smooth-scroll navigation, mobile hamburger menu, and responsive breakpoints at 900px / 700px / 400px

## Stack

No build step and no dependencies to install. Just static files plus three pinned CDN
dependencies: Google Fonts (Inter), Font Awesome 6.4.0, and `@emailjs/browser@4`.

## Structure

```
.gitignore       ignores token.txt (local-only secrets)
.github/workflows/contributions.yml   daily GraphQL sync to the contributions-data branch
AGENTS.md        repo conventions and gotchas
index.html       page shell; hardcoded cards are a no-JS fallback
content.js       source of truth for projects, people, contacts, and logos
certs/           certificate images plus certificates.js, the list the gallery renders
admin.html       browser content editor (also admin.css / admin.js)
Profile.css      all styling, dark/light tokens in :root / .darkmode
Profile.js       content rendering, theme toggle, music, EmailJS, countdown, particles, contribution calendar
resume.html      printable resume page (Clyde-Limbaga-Resume.pdf is the download)
Logo.png         favicon (Logo.jpg, d.jpg, l.jpg are other image assets)
Profile.jpg      hero photo (ProfileButDark.jpg / Hover.jpg / HoverButDark.jpg are the
ProfileButDark.jpg   dark-mode and hover variants, cross-faded with CSS opacity)
Hover.jpg
HoverButDark.jpg
music/           lightFantasy.mp3 and darkFantasy.mp3, switched with dark mode
emailjs_template.html   mockup of the EmailJS message body, for reference only
likes.php / likes.db    SQLite like counter — not currently wired into the site
```

## Running locally

Open `index.html` in a browser; everything works from the filesystem with no server.
The contribution calendar fetches `contributions.json` from the `contributions-data`
branch on GitHub; if that isn't available (for example, offline), it falls back to the
public GitHub contributions API.

If you have PHP installed and want to poke at `likes.php`:

```sh
php -S localhost:8000
```

The contact form needs network access to a live EmailJS account, so it can't be
verified offline.

## Editing content

Open `admin.html` (or click the small gear in the site footer). The admin asks for a
password first; this is a client-side convenience lock, not real server security.
Edits are saved to `localStorage` as you go, so you can refresh without losing work.
When you're happy with the changes:

1. Click **Publish**.
2. Paste a GitHub fine-grained token with **Contents: Read and write** access to
   `ClydeLimbaga420/Clyde-s-Profile`. It is stored only in that browser; use
   **Forget token** on a shared computer.
3. Click **Publish now**. The admin commits `content.js` through the GitHub API,
   and Netlify redeploys automatically.

**Export content.js** still downloads a copy if you prefer to commit manually.
Uploaded avatars and logos are resized and embedded as base64 data URLs inside
`content.js`. **Reset draft** discards browser-only changes and reloads the
committed file.

## Contribution calendar

The **Activity** section (`#contributions`) is powered by
`.github/workflows/contributions.yml`, which runs daily at 03:23 UTC and can also be
triggered manually from **Actions → Update contribution calendar → Run workflow**.

Setup requires:

- A **classic PAT owned by `ClydeLimbaga420` with `read:user`**, stored as the
  `CONTRIBUTIONS_TOKEN` repository secret (server-side only — never put a token in
  client-side JS).
- **Include private contributions** enabled in GitHub profile settings.

The workflow queries GraphQL's `viewer.contributionsCollection` (querying
`user(login:)` or using a fine-grained PAT returns public-only data) and pushes
`contributions.json` to the `contributions-data` branch using the built-in
`github.token`. `main` is never touched, so calendar updates cost zero Netlify
deploy credits. `GITHUB_USERNAME` in `Profile.js` is shared with `loadGithubRepoCount()`.

If the branch data is unavailable, the site falls back to
`github-contributions-api.jogruber.de/v4/ClydeLimbaga420?y=last`, which shows only
public contributions (~276 vs. ~461 with private ones). Calendar colors come from
`--contribution-0` through `--contribution-4` in `Profile.css`.

## Notes for contributors

See `AGENTS.md` for the full list of conventions and gotchas. Retired fallback
projects and sections are kept as commented-out HTML rather than deleted. To retire
something on the live site, remove it from `content.js` (or the admin) and publish
or commit. Avoid `git add -A` — the image and music assets are large.
