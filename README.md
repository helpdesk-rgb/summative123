# CivicEvents Frontend

This workspace contains the frontend implementation for the CivicEvents portal.

## Project structure

- frontend/: React + Vite + Tailwind frontend application

## Run the frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Update the API base URL in the .env file if your backend is running on a different host or port.

## Backend connection

Set the API base URL before starting the app:

```bash
VITE_API_BASE_URL=http://localhost:3000/api npm run dev
```

## Notes

- Authentication tokens are stored in sessionStorage by default and in localStorage when the remember-me toggle is enabled.
- Admin-only screens and controls are guarded in the client UI to match the assignment requirements.
- The app includes pages for auth, events, announcements, promos, notifications, dashboard, profile, and registrations.
