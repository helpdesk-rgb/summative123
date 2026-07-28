# Submission Notes

This frontend is a standalone static app.

## How to run

1. Open the frontend folder.
2. Start a simple server:
   ```bash
   python3 -m http.server 8000
   ```
3. Open:
   ```text
   http://127.0.0.1:8000/
   ```

## Backend connection

The app uses the backend URL from the query parameter `api` or from the global variable `window.__API_BASE__`.

Example:

```text
http://127.0.0.1:8000/?api=http://localhost:3000/api
```

## Important note

This frontend is intentionally built as plain HTML, Tailwind CSS, and jQuery so it matches the rubric requirement and can be moved into another repository without needing React/Vite.
