# Medication Schedule Calculator

A browser-based project for presenting dated schedules from parameters
prescribed or explicitly approved by a doctor or pharmacist. This is a
calculation and presentation tool, not a prescribing tool.

## Current status

The pure schedule domain engine is implemented and unit tested. It supports
fixed daily changes and exact target-date progressions, validates clinician
approval and quantity increments, and uses calendar-day date arithmetic.
The React schedule form and results presentation have not yet been implemented.

Target-date mode uses exact linear interpolation in permitted-increment units:
the quantity difference in units must divide evenly by the number of calendar
days. The engine never rounds or adjusts an endpoint when this condition is not
met. This mathematical distribution is not a clinical recommendation.

## Local development

Requires Node.js 22.12 or later (or 20.19 or later).

```sh
npm ci
npm run dev
```

Run the current tests and production build with:

```sh
npm test
npm run build
```

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds and tests the project
before deploying it to GitHub Pages. In the repository settings, set **Pages**
to use **GitHub Actions** as the build and deployment source.

## Safety and privacy

Schedule parameters must be prescribed or explicitly approved by a doctor or
pharmacist. Software tests can verify that the implementation follows its
specification; they do not establish that the specification is clinically
appropriate. The project is intended to run in the browser without a backend,
account, analytics, or external API.
