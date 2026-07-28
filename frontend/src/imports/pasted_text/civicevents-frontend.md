Project: CivicEvents - Accessible City Events & Services Portal
Due Wednesday by 12:59am Points 100 Submitting a website url Available Jul 16 at 7pm - Jul 30 at 3am
Overview / Goal
Students will build the frontend (UI) only. The backend API is provided and contains endpoints for: auth, users, events, announcements (audio), promos (video + captions), notifications (in-app), dashboard statistics, event registrations and event feedback.

Goal: Your job is to design and implement a polished, accessible, responsive frontend that consumes those APIs, enforces the permission model (admin vs normal user), and demonstrates thoughtful UX for each feature.

Target tech: HTML, Tailwind CSS & jQuery.

1. Authentication & global app behavior
Requirements
Implement Sign up and Login pages.

After login store token with secure client storage rules:

If session-only: use sessionStorage.

If persistent: use localStorage (note security tradeoffs).

Include global auth context (or Redux) to hold user info { id, full_name, role } and token.

Attach Authorization: Bearer <token> header to protected API requests.

UI & Flows
Signup

Fields: full_name, email, password and confirm_password.

Show password strength meter. Enforce strong password policy (min 8 chars, mixed-case, number, special char).

On success redirect to login page with success toast.

Login

Fields: email, password.

On success save token and user, redirect to Dashboard.

Edge cases
Expired tokens should sign the user out and show message.

Show clear errors on 4xx/5xx responses.

2. Permissions (roles)
Two roles: admin, user (normal).

Enforce in UI (hide/show controls) and in any client-side guard. Example:

Only admins can create/edit/delete events, promos, announcements, manage users, and create broadcast notifications.

Normal users can view published content, register for events, submit feedback, view their profile and their registrations, etc

Always rely on backend for real security — frontend controls are only for UX.

3. Global layout & navigation
Logo, Search bar (global), Links: Events, Announcements, Promos, Notifications (bell icon + unread count), Profile (dropdown), Admin (if admin), Dashboard (if admin).

Left or top sidebar for Dashboard pages (admin).

Notification drawer/panel: shows in-app notifications from /api/notifications for logged-in user.

Footer with contact/help and other relevant information.

4. Events feature
Pages/components
Events List (GET /api/events)

Show only events where published=true (unless admin viewing an admin-only list).

Event display: title, date/time, location, image (if metadata.image_url), short description, actions: View, Register (if user), Edit/Delete (admin).

Search and filters (by date, location).

Pagination controls.

Event Detail (GET /api/events/:id)

Full description, image (from metadata.image_url), start/end datetime, location, map link if appropriate.

Register button (calls POST /api/event-registrations or register endpoint) — if already registered show Cancel registration.

Show list of registrants (admin only) from GET /api/event-registrations/event/:event_id.

Feedback section: show average rating, list of feedback, and Add Feedback form (rating 1–5 + comment).

Event create/edit (Admin)

Form fields: title, description, location, starts_at, ends_at, published toggle, image upload field (file: key 'image').

Upload flow: use multipart/form-data and the configured endpoint expects uploadEventImage.single('image') and event JSON fields.

After create/update, display success message and redirect.

UX considerations
Show preview of uploaded image before submit.

For image display, use the public URL: ${baseUrl}/uploads/events/<filename> as returned by the backend (or saved in metadata.image_url).

Show loading state during API calls.

Acceptance criteria
Users can see published events and register.

Admin can create/edit/delete events and upload image; image URL persists and displays.

5. Announcements (audio)
Pages/components
Announcements List (GET /api/announcements) — only published=true.

Card includes title, length (duration_seconds), play button, created_at.

Announcement Detail (GET /api/announcements/:id)

Audio player (HTML5 <audio> with source = audio_url), transcript (if provided).

Create Announcement (Admin)

Form fields: title, audio upload (file key audio), published toggle.

Upload audio using multipart/form-data, field name audio.

After create, backend will create a notification — UI should show success toast.

UX & accessibility
Use accessible audio controls (keyboard focus, labels).

Provide fallback text for browsers that can’t play format.

Display friendly playback UI and current time/duration.

Acceptance criteria
Audio is uploaded and playable from the announcement detail.

Admin-only create/edit/delete controls visible only to admin.

6. Promos (video + captions)
Pages/components
Promos List (GET /api/promos) — show only published=true.

Promo display: thumbnail (if backend provides or render first frame), title, short description, Play button.

Promo Detail (GET /api/promos/:id)

HTML5 <video> element with src = video_url and <track kind="captions" src="caption_url" srclang="en" label="English">.

Play/pause, volume, fullscreen.

Create Promo (Admin)

Fields: title, description, video upload (file key video) and caption_text.

Upload uses uploadPromoVideo.single('video') and optional captions.

UX & accessibility
Captions track must be available and enabled by default or easily toggled.

Provide a transcript or description for accessibility if possible.

Acceptance criteria
Videos play with captions when available.

Admin can upload video and captions; promo persists and can be published/unpublished.

7. Notifications (in-app)
Data model assumptions
Notifications returned by /api/notifications should be filtered to the logged-in user (or show broadcast items).

Pages/components
Notification Bell: shows count.

Notifications Drawer/Inbox (GET /api/notifications)

List notifications (title, message, time, type), click opens detail.

Delete (admins) /DELETE /api/notifications/:id.

Notification detail: show full message and include link to related resource using metadata (e.g., event_id → open event).

Acceptance criteria
Notifications list shows broadcast and targeted ones for the user.

Admins can delete notifications via UI (a form in Admin panel).

8. Dashboard (admin)
Pages/components
Dashboard summary (GET /api/dashboard/admin)

Display: total events, total promos, users count, registrations count, unread notifications, etc

Users management (admin)

List users, enable/disable toggle (PATCH endpoints), view profile.

Note: Admins cannot change a user’s role via UI according to rules.

Acceptance criteria
Dashboard displays correct numbers from API.

Charts are readable and update when data changes.

9. Users & Profile
Pages/components
My Profile

Show user info: full_name, email, role, is_active.

Form to update full_name and email; disallow updates to role and is_active.

When user updates email, frontend should show confirmation if API returns conflict.

Admin user management

List users (GET /api/users), view single user (GET /api/users/:id).

Admin-only actions: enable/disable user via PATCH or dedicated endpoints. Admins cannot update user role from the UI (per rules).

Acceptance criteria
Users can update their profile (not their role).

Admin can enable/disable but not change user role.

10. Event registration & feedback
Registration
POST /api/event-registrations with user_id and event_id (or dedicated register endpoint).

Provide “My registrations” page (GET /api/event-registrations/my-registrations) showing registered events.

Cancel registration option calls PATCH/DELETE depending on API.

Feedback
Users can submit one feedback per event (rating + comment).

Display average rating on event detail.

Acceptance criteria
Users can register/unregister; registrations persist and display in “My events”.

Feedback is linked to event and user; user cannot leave multiple feedback entries for same event.

11. Error handling & edge cases
Always show user-friendly error messages from API responses.

Show network error fallback and retry options for critical operations.

Validate inputs client-side before sending to server.

For file uploads: show size/type errors before uploading.

If user is unauthorized (401), redirect to login.

If user is forbidden (403) show appropriate message and options (contact admin).

12. Accessibility & responsive design
Use semantic HTML, proper aria-* attributes, and keyboard focus management.

Ensure color contrast is acceptable.

Make layout responsive: mobile-first breakpoints for lists/cards.

Provide labels for file inputs and show clear progress indicators for uploads.

13. Performance & UX polish
Use lazy loading for heavy media (videos).

Show skeleton loaders for lists when data is loading.

Use optimistic UI for small actions (e.g., marking a notification as read) but revert on failure.

Cache lists where appropriate (e.g., promos) and invalidate on create/update.

14. Backend API Setup
Refer to Readme.md file in the backend directory located in the GitHub repository
Deliverables
Each student must submit:

A working frontend app (GitHub repository) with:

README with how to run locally, and notes on any environment variables.

Instructions for how to connect to the provided backend (base URL).

All UI implementation must go into the frontend directory/folder in the GitHub repository.
Short recorded demo (5–7 minutes) showing:

all admin actions.

all normal user actions.

backend API and database setup.
Code comments explaining where role-based guards are implemented.

 


Rubric
Civic Events Rubric
Civic Events Rubric
Criteria	Ratings	Pts
This criterion is linked to a Learning OutcomeFeature Completeness
20 to >17.0 pts
Excellent
All required features implemented: auth, events, promos, announcements, notifications, service requests, event registration, feedback, and role-based behavior fully functional.
17 to >12.0 pts
Proficient
Missing 1–2 required features or minor UX gaps.
12 to >7.0 pts
Developing
Missing 3+ required features or one major module incomplete.
7 to >0 pts
Needs Improvement
Major portions of the app missing or incomplete.
20 pts
This criterion is linked to a Learning OutcomeUI Structure & Organization
10 to >8.0 pts
Excellent
Clear, intuitive navigation and layout; logical component structure; routing works; pages grouped sensibly.
8 to >6.0 pts
Proficient
Mostly organized; a few confusing flows or misplaced components.
6 to >3.0 pts
Developing
Disorganized app structure; navigation is confusing.
3 to >0 pts
Needs Improvement
No clear structure; routing/navigation broken.
10 pts
This criterion is linked to a Learning OutcomeStyling, Visual Design & Accessibility
15 to >13.0 pts
Excellent
Polished visuals, consistent theme, good spacing/typography; semantic HTML; ARIA labels & alt text; color contrast OK.
13 to >9.0 pts
Proficient
Consistent styling with minor accessibility gaps.
9 to >4.0 pts
Developing
Inconsistent styles, accessibility neglected.
4 to >0 pts
Needs Improvement
Very little/no styling; inaccessible UI.
15 pts
This criterion is linked to a Learning OutcomeResponsiveness & Functionality
10 to >8.0 pts
Excellent
Fully responsive across devices; media (images, audio, video) load and play correctly; forms validate and submit.
8 to >6.0 pts
Proficient
Mostly responsive with one or two minor issues.
6 to >3.0 pts
Developing
Several responsive or functional defects.
3 to >0 pts
Needs Improvement
Not responsive; major functionality broken.
10 pts
This criterion is linked to a Learning OutcomeAPI Integration & Data Handling
15 to >13.0 pts
Excellent
All endpoints consumed correctly; handles loading, errors, empty states; protected routes enforce role UI; token management correct.
13 to >9.0 pts
Proficient
Most endpoints work; small error/loading handling gaps.
9 to >4.0 pts
Developing
Many API integration issues or poor state handling.
4 to >0 pts
Needs Improvement
Little/no backend integration functioning.
15 pts
This criterion is linked to a Learning OutcomeBackend API & Database Setup
5 to >4.0 pts
Excellent
Student demonstrates ability to configure environment, connect to provided API & DB, run migrations/seed, and document setup steps; app works against backend.
4 to >3.0 pts
Proficient
Setup mostly correct; small docs or env hiccups but app connects.
3 to >1.5 pts
Developing
Setup incomplete or students required help; partial DB/API use.
1.5 to >0 pts
Needs Improvement
No working connection to backend or DB not set up.
5 pts
This criterion is linked to a Learning OutcomeCode Quality, Cleanliness & Documentation
10 to >8.0 pts
Excellent
Clean, modular, well-commented code; reusable components; tidy project structure; README explains how to run and connect to backend.
8 to >6.0 pts
Proficient
Readable code with some inconsistencies; README present but minimal.
6 to >3.0 pts
Developing
Hard to follow code; little documentation.
3 to >0 pts
Needs Improvement
Messy, unreadable code; missing README.
10 pts
This criterion is linked to a Learning OutcomeCreativity, UX & Polish
7 to >5.5 pts
Excellent
Thoughtful interactions, smooth micro-interactions, helpful UX touches (toasts, confirmations, skeletons), optional enhancements included.
5.5 to >3.5 pts
Proficient
Good UX with some enhancements.
3.5 to >1.5 pts
Developing
Minimal UX consideration; few enhancements.
1.5 to >0 pts
Needs Improvement
Poor UX or no polish.
7 pts
This criterion is linked to a Learning OutcomeDemo Video
8 to >7.0 pts
Excellent
Clear 5-7 minute demo showing all required features
7 to >4.0 pts
Proficient
Demo covers most flows but misses one or two required actions or is slightly over/under time.
4 to >1.0 pts
Developing
Demo incomplete, missing major flows, or unclear.
1 to >0 pts
Needs Improvement
No demo or demo does not show required functionality.
8 pts
Total Points: 100
