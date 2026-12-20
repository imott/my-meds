# Medication Schedule Calculator

A browser-based project for presenting dated schedules from parameters
prescribed or explicitly approved by a doctor or pharmacist. This is a
calculation and presentation tool, not a prescribing tool.

## Current status

The browser app supports clinician-approved fixed-daily-change and
target-date schedules. It validates inputs before generating a schedule and
shows results as a summary, calendar, and chronological list.

Target-date mode uses exact linear interpolation in permitted-increment units:
the quantity difference in units must divide evenly by the number of calendar
days. The engine never rounds or adjusts an endpoint when this condition is not
met. This mathematical distribution is not a clinical recommendation.

## Local development

Requires nvm and Node.js 22.24.0, pinned in `.nvmrc`. If nvm is not installed,
follow the [nvm installation instructions](https://github.com/nvm-sh/nvm#installing-and-updating).
From the repository root:

```sh
nvm install
nvm use
node --version
npm --version
npm ci
npm run dev
```

Vite prints the local development URL. To run checks and verify the production
bundle:

```sh
npm test
npm run build
npm run preview
```

The test suite covers date-only arithmetic, validation, both schedule
calculation modes, and schedule presentation.

## GitHub Pages

In **Settings → Pages → Build and deployment**, set **Source** to **GitHub
Actions** (not **Deploy from a branch**). No custom domain is required. The
`Build and deploy to GitHub Pages` workflow in `.github/workflows/deploy.yml`
installs the `.nvmrc` Node version, runs `npm ci`, `npm test`, and
`npm run build`, then deploys only the generated `dist/` artifact. A failed
test or build prevents deployment.

After merging changes into `main`, check the **Actions** tab for a successful
`Build and deploy to GitHub Pages` run. The site URL is
<https://imott.github.io/my-meds/>.

## Safety and privacy

Schedule parameters must be prescribed or explicitly approved by a doctor or
pharmacist. Software tests can verify that the implementation follows its
specification; they do not establish that the specification is clinically
appropriate. The project is intended to run in the browser without a backend,
account, analytics, or external API.
