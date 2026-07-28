# CivicEvents Frontend

This frontend is a standalone HTML, Tailwind CSS, and jQuery portal. It follows the rubric requirement for a non-React frontend and is designed to work with the same backend contract when pasted into another repository.

## Full setup

### 1. Start the backend

If you are using the local demo backend provided in this project, run:

```bash
cd /workspaces/summative123
node backend-server.cjs
```

If you are using your own assignment backend repository instead, start that backend using its normal run command first.

### 2. Start the frontend

From the frontend folder, run:

```bash
cd /workspaces/summative123/frontend
python3 -m http.server 8000
```

### 3. Open the app

Open the following URL in your browser:

```text
http://127.0.0.1:8000/
```

### 4. Connect to the backend

The frontend will use the backend URL from the query parameter `api` if present. For example:

```text
http://127.0.0.1:8000/?api=http://localhost:3000/api
```

If your backend is hosted at the same place as the frontend under `/api`, then no extra change is needed.

## What this app does

- Displays events, announcements, promos, notifications, and profile information
- Supports login and logout
- Connects to backend API endpoints for auth, events, announcements, promos, notifications, registrations, feedback, and user management
- Uses a configurable API base so it can be moved into another repository without changing the frontend logic

## Notes

- Authentication tokens are stored in sessionStorage by default and in localStorage when the Remember me option is enabled.
- If you paste this folder into another repo, keep the files [frontend/index.html](frontend/index.html) and [frontend/main.js](frontend/main.js) together with the backend URL configuration.
- This setup is intended to make the project easier to submit and evaluate while still meeting the rubric expectations.
  