# BookEasy Frontend

BookEasy is a clinic appointment-booking web app. This repository contains the React frontend only; the Express/MySQL API must be running separately for sign-in, doctor listings, bookings, and admin or doctor portals to work.

## What you can do

### Patients
- Search verified doctors by specialty and review their profiles, chamber locations, opening hours, and appointment services.
- Book a date at a doctor's chamber and receive a serial number in that doctor's daily queue. The app does not use appointment durations or time slots.
- Review or cancel eligible appointments.
- Browse additional services, such as physical therapy or dietitian support, and send a request to the admin without creating a doctor appointment.

### Doctors
- Apply for verification and manage a profile, appointment services, multiple chambers, and each chamber's hours.
- Review their own appointments and mark attended appointments complete.
- Become visible in patient search after admin verification and setup of an active service and chamber availability.

### Admins
- Review doctor applications and preview submitted documents.
- Manage doctor access, appointments, service requests, and additional services.
- Review dashboard activity and configure the site commission for completed appointments.

## Technology

- React 19
- Vite 6
- React Router 7
- Vitest and Testing Library

## Requirements

- Node.js 20 or newer and npm
- A compatible BookEasy API available at `http://localhost:4000` for full app functionality

## Run locally

Clone this frontend repository and install its dependencies:

```bash
git clone https://github.com/TanzidAhsan/Bookeasyfrontend.git
cd Bookeasyfrontend
npm install
```

Start the BookEasy API in a separate terminal. The API needs its MySQL database configured and listening on port `4000`. Then start the frontend:

```bash
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

### API connection

The frontend sends API requests to relative `/api` paths. During development, [`vite.config.js`](./vite.config.js) proxies those requests to `http://localhost:4000`. If your local API uses another host or port, update that proxy target.

The Vite proxy is for development only. For production, configure your web host or reverse proxy to route `/api` requests to the deployed BookEasy API on the same origin as the frontend. The frontend repository does not include the API or database.

## Available commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm test` | Run the frontend tests once |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Preview the production build locally |

## Build and deploy

Create and preview a production build:

```bash
npm run build
npm run preview
```

Deploy the contents of `dist/` to a static web host and set up the `/api` reverse proxy described above. Make sure the host also supports client-side route fallback to `index.html`.

### Netlify read-only showcase

The included `netlify.toml` is configured for a public, visual-only showcase. It builds with `npm run build`, publishes `dist/`, and enables sample doctor, admin, and extra-service views. The doctor and admin portals are read-only previews. The `public/_redirects` file routes client-side pages back to `index.html`. The showcase does not connect to an API or database. Login, bookings, and service requests are disabled, and the sample names and prices are fictional.

To deploy from GitHub, import the frontend repository in Netlify and deploy the `main` branch; Netlify reads the build settings from `netlify.toml`. For a manual deploy from PowerShell, run `npm install`, set `$env:VITE_SHOWCASE_MODE = "true"`, run `npm run build`, then upload the generated `dist/` folder to Netlify.

This configuration is for a read-only showcase, not a live booking service. Before launching a live service, remove the showcase environment setting and configure a secure production API and database connection.

## Project layout

```text
src/
  api.js          API requests and document previews
  auth.jsx        Authentication state
  showcase.js     Read-only showcase mode
  showcaseData.js Sample doctors and services
  components.jsx  Shared UI components
  pages/          Patient, doctor, and admin screens
  test/           Test setup
  styles.css      Application styles
  format.js       Shared formatting helpers
  lib.js          Shared application helpers
vite.config.js    Vite, development API proxy, and Vitest config
netlify.toml      Netlify build, showcase, and SPA fallback settings
```

## Where to start when changing the app

- `src/App.jsx` connects page components to the app's routes.
- `src/pages/` contains the screens. Start with `Book.jsx` for patient booking, `DoctorPortal.jsx` for doctor tools, or the `admin/` folder for admin tools.
- `src/api.js` is the shared place where pages make requests to the backend.
- `src/auth.jsx` manages the signed-in user and access state.
- `src/components.jsx`, `src/format.js`, and `src/lib.js` contain shared UI and helper functions.
- A page's test is usually next to the other page tests in `src/`; run `npm test` after changing behavior.

For example, a patient booking change usually starts in `src/pages/Book.jsx`, sends its request through `src/api.js`, and should be covered by `src/Book.test.jsx`.
