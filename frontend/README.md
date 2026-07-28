# CivicEvents Frontend

This frontend provides the accessible, responsive UI for the CivicEvents portal. It is built with React, Vite, Tailwind CSS, and a small set of UI components.

## Run locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open the local Vite URL shown in the terminal.

## Connect to the backend

Set the API base URL before starting the app:

```bash
VITE_API_BASE_URL=http://localhost:3000/api npm run dev
```

If you are using a different backend host or port, replace the URL above accordingly.

## Notes

- Authentication tokens are stored in sessionStorage by default and in localStorage when the Remember me option is enabled.
- Admin-only routes are guarded in the client UI to match the assignment requirements.
- The app is designed to work with the provided backend API endpoints for auth, events, announcements, promos, notifications, registrations, feedback, and user management.
  