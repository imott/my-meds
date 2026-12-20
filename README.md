# Medication Schedule Calendar

A browser-based clinician tool for turning a clinician-defined medication
dose plan into a dated calendar. It does not recommend doses or prescribe a
medication regimen.

## Current status

The browser app supports clinician-entered increase-through-date,
increase-to-target, decrease-to-target, and increase/hold/decrease plans.
Starting doses are set separately for each active meal: once daily uses a
selected meal, twice daily uses breakfast and dinner, and three times daily
uses breakfast, lunch, and dinner. Each pill increment rotates through active
meals from the clinician's selected starting meal; decreases skip meals
already at zero. The generated calendar lists only meals with a positive dose
and also provides a printable chronological list.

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

The test suite covers date-only arithmetic, phase scheduling, meal rotation,
validation, adapters, and schedule presentation.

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
pharmacist. The clinician must review every generated dose, meal, date, and
phase transition before sharing a calendar with a patient. Software tests can
verify that the implementation follows its specification; they do not
establish that a medication plan is clinically appropriate. The project is
public and does not authenticate users; it is intended for clinician use, not
patient self-service. Do not enter patient-identifying information. It runs in
the browser without a backend, account, analytics, or external API.
