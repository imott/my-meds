# Medication Schedule Calendar

A browser-based clinician tool for turning a clinician-defined medication
dose plan into a dated calendar. It does not recommend doses or prescribe a
medication regimen.

## Current status

The browser app supports clinician-entered increase, decrease, or combined
increase/hold/decrease phases. For either phase, the clinician can set a total
dose across meals or a calendar end date. A decrease end date is a cutoff:
the clinician also enters the amount and interval, and the calendar retains
the last calculated dose through that date. Any combination of breakfast,
lunch, and dinner can be selected. Starting doses are entered separately for
each selected meal, and at least one must be greater than zero. Dose changes
rotate through selected meals from the clinician's chosen starting meal;
decreases skip meals already at zero. The calendar lists only meals with a
positive dose and can be printed by itself, as a chronological list, or as the
whole results page.

The setup date defaults to the clinician's local current date, and increase
and decrease intervals default to every day. Starting-dose and dose-step
values remain at zero until entered or changed by the clinician.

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
