# Medication Schedule Calculator

A browser-based project for presenting dated schedules from parameters
prescribed or explicitly approved by a doctor or pharmacist. This is a
calculation and presentation tool, not a prescribing tool.

## Current status

This repository contains the initial React, TypeScript, and Vite scaffold.
The schedule form and calculation logic have not been implemented, and the
starter screen does not generate a schedule.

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
