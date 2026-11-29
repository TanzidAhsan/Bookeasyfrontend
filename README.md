
# BookEasy – Clinic Appointment Booking System

BookEasy is a web-based clinic appointment booking platform designed to make finding doctors and managing appointments easier. Patients can explore verified doctors, check their availability, and book appointments online. Doctors can manage their profiles and appointments, while administrators have access to manage the overall platform.

This repository contains the **frontend of BookEasy**, built with React. The backend API, developed with Express and MySQL, runs separately and is required for the application's main features to work properly.

## Features

### For Patients
- Search for verified doctors based on their medical specialties.
- View doctor profiles, chamber locations, available hours, and services.
- Book appointments at a doctor's chamber and receive a serial number for the day.
- Check upcoming appointments and cancel eligible bookings.
- Explore additional healthcare services, including physical therapy and dietitian support.
- Send service requests directly to the admin.

### For Doctors
- Submit applications for doctor verification.
- Create and update professional profiles.
- Manage appointment services and multiple chamber locations.
- Set and update chamber opening hours.
- View and manage patient appointments.
- Mark attended appointments as completed.

Doctors become visible in patient searches once their accounts are verified and they have an active service and available chamber schedule.

### For Administrators
- Review doctor verification applications and submitted documents.
- Manage doctor accounts and access permissions.
- Monitor and manage appointments.
- Handle additional healthcare service requests.
- Add and manage the services offered through the platform.
- View dashboard activity and configure commission rates for completed appointments.

## How Appointment Booking Works

BookEasy uses a daily serial-based appointment system rather than fixed time slots.

Patients select a doctor, choose an available date, and confirm their booking. The system then assigns them a serial number in the doctor's daily appointment queue.

## Technologies Used

- React 19
- Vite 6
- React Router 7
- Vitest
- Testing Library
- Express.js (Backend API)
- MySQL (Database)

## Getting Started

To run the frontend locally, make sure you have the following installed:

- Node.js 20 or later
- npm
- A running BookEasy backend API

The backend should be accessible at `http://localhost:4000`.

### 1. Clone the Repository

```bash
git clone https://github.com/TanzidAhsan/Bookeasyfrontend.git
```

### 2. Navigate to the Project

```bash
cd Bookeasyfrontend
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Backend

Make sure the BookEasy Express API is running separately with its MySQL database properly configured on port `4000`.

### 5. Run the Frontend

```bash
npm run dev
```

Once the development server starts, open the URL provided by Vite. By default, it is:

`http://localhost:5173`

## Backend Configuration

The frontend communicates with the backend through relative `/api` endpoints.

During development, Vite automatically forwards API requests to:

`http://localhost:4000`

This configuration is available in `vite.config.js`.

If your backend is running on a different host or port, update the proxy configuration accordingly.

For production deployment, configure your hosting provider or reverse proxy to forward `/api` requests to your deployed backend API. The production server should also support React Router's client-side routing by redirecting unknown frontend routes to `index.html`.

**Note:** This repository contains only the frontend. The Express API and MySQL database must be configured separately.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm test` | Run frontend tests |
| `npm run build` | Generate the production build |
| `npm run preview` | Preview the production build locally |

## Build for Production

To create an optimized production version, run:

```bash
npm run build
```

The generated files will be available in the `dist/` directory.

To preview the production build locally:

```bash
npm run preview
```

You can then deploy the contents of `dist/` to a static hosting provider such as Netlify or Vercel, with the required backend proxy and routing configuration.

## Project Structure

```text
Bookeasyfrontend/
│
├── src/
│   ├── api.js           # API requests and document previews
│   ├── auth.jsx         # Authentication state management
│   ├── components.jsx   # Reusable UI components
│   ├── pages/           # Patient, doctor and admin pages
│   ├── test/            # Test configuration
│   ├── styles.css       # Application styling
│   ├── format.js        # Formatting utilities
│   └── lib.js           # Shared application helpers
│
├── vite.config.js       # Vite, API proxy and Vitest configuration
├── package.json
└── README.md
```

---

**BookEasy – Making healthcare appointments simpler.**
