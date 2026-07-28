const state = {
  view: 'events',
  user: null,
  token: '',
  persist: false,
  events: [],
  announcements: [],
  promos: [],
  notifications: [],
  users: [],
  dashboardSummary: {},
};

const apiBase = (window.__API_BASE__ || (window.location.hostname === 'localhost' ? 'http://localhost:3000/api' : '/api')).replace(/\/+$/, '');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function restoreAuth() {
  try {
    const storedUser = sessionStorage.getItem('civicUser') || localStorage.getItem('civicUser');
    const storedToken = sessionStorage.getItem('civicToken') || localStorage.getItem('civicToken');
    if (storedUser && storedToken) {
      state.user = JSON.parse(storedUser);
      state.token = storedToken;
      state.persist = Boolean(localStorage.getItem('civicToken'));
      state.view = state.user?.role === 'admin' ? 'dashboard' : 'events';
    }
  } catch {}
}

function saveAuth(user, token, persist) {
  state.user = user;
  state.token = token;
  state.persist = persist;
  const store = persist ? localStorage : sessionStorage;
  store.setItem('civicUser', JSON.stringify(user));
  store.setItem('civicToken', token);
  if (!persist) {
    localStorage.removeItem('civicUser');
    localStorage.removeItem('civicToken');
  }
}

function clearAuth() {
  state.user = null;
  state.token = '';
  sessionStorage.removeItem('civicUser');
  sessionStorage.removeItem('civicToken');
  localStorage.removeItem('civicUser');
  localStorage.removeItem('civicToken');
  state.view = 'login';
}

function api(path, options = {}) {
  const headers = {};
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  return fetch(`${apiBase}${path}`, { ...options, headers: { ...headers, ...(options.headers || {}) } })
    .then(async res => {
      const text = await res.text();
      let body = null;
      if (text) {
        try { body = JSON.parse(text); } catch { body = text; }
      }
      if (!res.ok) throw new Error(body?.message || body || 'Request failed');
      return body;
    });
}

function showToast(message, type = 'info') {
  $('.toast').remove();
  const color = type === 'error' ? 'bg-rose-600' : type === 'success' ? 'bg-emerald-600' : 'bg-slate-800';
  const toast = $( `<div class="toast fixed bottom-4 right-4 z-50 rounded-lg px-4 py-3 text-sm text-white shadow-lg ${color}">${escapeHtml(message)}</div>` );
  $('body').append(toast);
  setTimeout(() => toast.remove(), 3200);
}

function formatDate(value) {
  if (!value) return 'TBD';
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function renderLoginPage() {
  $('#app').html(`
    <div class="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(15,76,129,0.2),_transparent_30%),linear-gradient(135deg,#0f172a_0%,#1e3a5f_55%,#0f766e_100%)] px-4 py-16 text-slate-900">
      <div class="mx-auto flex max-w-6xl flex-col gap-10 lg:flex-row lg:items-center">
        <div class="max-w-xl rounded-3xl border border-white/20 bg-white/90 p-8 shadow-2xl backdrop-blur">
          <p class="text-sm font-semibold uppercase tracking-[0.3em] text-brand">CivicEvents Portal</p>
          <h1 class="mt-3 text-4xl font-bold tracking-tight text-slate-900">A polished, accessible gateway to city events and services.</h1>
          <p class="mt-4 text-lg text-slate-600">Sign in to register for public events, view announcements, and manage city updates from a single modern experience.</p>
          <div class="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
            <div class="font-semibold text-slate-800">Try the demo accounts</div>
            <div class="mt-2">Admin: admin@city.gov / Admin@123</div>
            <div>User: user@resident.com / User@123!</div>
          </div>
        </div>
        <div class="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
          <h2 class="text-2xl font-semibold text-slate-900">Welcome back</h2>
          <p class="mt-2 text-sm text-slate-600">Access your account to continue.</p>
          <form id="loginForm" class="mt-6 space-y-4">
            <div>
              <label class="block text-sm font-medium text-slate-700">Email</label>
              <input id="email" type="email" class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 focus:border-brand focus:outline-none" required />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-700">Password</label>
              <input id="password" type="password" class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 focus:border-brand focus:outline-none" required />
            </div>
            <label class="flex items-center gap-2 text-sm text-slate-600">
              <input id="persist" type="checkbox" class="rounded border-slate-300" />
              Keep me signed in on this device
            </label>
            <button class="w-full rounded-xl bg-brand px-4 py-3 font-semibold text-white transition hover:opacity-90">Sign in</button>
          </form>
        </div>
      </div>
    </div>
  `);

  $('#loginForm').on('submit', async function (e) {
    e.preventDefault();
    const email = $('#email').val();
    const password = $('#password').val();
    const persist = $('#persist').is(':checked');
    try {
      const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      saveAuth(data.user, data.token, persist);
      state.view = data.user?.role === 'admin' ? 'dashboard' : 'events';
      render();
      showToast(`Welcome back, ${data.user?.full_name || 'there'}!`, 'success');
    } catch (err) {
      showToast(err.message || 'Unable to sign in right now.', 'error');
    }
  });
}

function renderShell() {
  $('#app').html(`
    <div class="min-h-screen bg-slate-50 text-slate-900">
      <header class="border-b border-slate-200 bg-white/90 shadow-sm backdrop-blur">
        <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white">C</div>
            <div>
              <div class="font-semibold text-slate-900">CivicEvents</div>
              <div class="text-sm text-slate-500">City portal</div>
            </div>
          </div>
          <nav class="flex flex-wrap items-center gap-2 text-sm">
            <button class="nav-btn rounded-full px-3 py-2 transition hover:bg-slate-100 ${state.view === 'events' ? 'bg-slate-900 text-white' : 'text-slate-700'}" data-view="events">Events</button>
            <button class="nav-btn rounded-full px-3 py-2 transition hover:bg-slate-100 ${state.view === 'announcements' ? 'bg-slate-900 text-white' : 'text-slate-700'}" data-view="announcements">Announcements</button>
            <button class="nav-btn rounded-full px-3 py-2 transition hover:bg-slate-100 ${state.view === 'promos' ? 'bg-slate-900 text-white' : 'text-slate-700'}" data-view="promos">Promos</button>
            <button class="nav-btn rounded-full px-3 py-2 transition hover:bg-slate-100 ${state.view === 'notifications' ? 'bg-slate-900 text-white' : 'text-slate-700'}" data-view="notifications">Notifications</button>
            ${state.user?.role === 'admin' ? `<button class="nav-btn rounded-full px-3 py-2 transition hover:bg-slate-100 ${state.view === 'dashboard' ? 'bg-slate-900 text-white' : 'text-slate-700'}" data-view="dashboard">Dashboard</button>` : ''}
            <button class="nav-btn rounded-full px-3 py-2 transition hover:bg-slate-100 ${state.view === 'profile' ? 'bg-slate-900 text-white' : 'text-slate-700'}" data-view="profile">Profile</button>
            ${state.user ? `<button id="signOutBtn" class="rounded-full border border-slate-300 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100">Sign out</button>` : `<button id="goLoginBtn" class="rounded-full bg-brand px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90">Sign in</button>`}
          </nav>
        </div>
      </header>

      <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section class="mb-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p class="text-sm font-semibold uppercase tracking-[0.3em] text-brand">CivicEvents</p>
              <h1 class="mt-2 text-3xl font-bold text-slate-900">Everything the city wants you to know, in one place.</h1>
              <p class="mt-3 max-w-2xl text-sm text-slate-600">Browse upcoming events, listen to official announcements, watch local promos, and stay informed with in-app notifications.</p>
            </div>
            <div class="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
              <div class="font-semibold text-slate-800">Connected to backend</div>
              <div class="mt-1">${apiBase}</div>
            </div>
          </div>
        </section>
        <div id="content"></div>
      </main>

      <footer class="border-t border-slate-200 bg-white/80 px-4 py-6 text-center text-sm text-slate-500">
        CivicEvents portal • Contact city services at support@city.gov
      </footer>
    </div>
  `);

  $('.nav-btn').on('click', function () {
    const view = $(this).data('view');
    state.view = view;
    render();
  });

  $('#goLoginBtn').on('click', () => {
    state.view = 'login';
    render();
  });

  $('#signOutBtn').on('click', () => {
    clearAuth();
    render();
    showToast('You have been signed out.', 'info');
  });
}

function renderContent() {
  const content = $('#content');
  if (state.view === 'events') {
    content.html('<div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><div class="h-4 w-40 animate-pulse rounded bg-slate-200"></div><div class="mt-4 h-3 w-64 animate-pulse rounded bg-slate-200"></div></div>');
    loadEvents();
    return;
  }

  if (state.view === 'announcements') {
    content.html('<div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><div class="h-4 w-48 animate-pulse rounded bg-slate-200"></div><div class="mt-4 h-3 w-72 animate-pulse rounded bg-slate-200"></div></div>');
    loadAnnouncements();
    return;
  }

  if (state.view === 'promos') {
    content.html('<div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><div class="h-4 w-48 animate-pulse rounded bg-slate-200"></div><div class="mt-4 h-3 w-72 animate-pulse rounded bg-slate-200"></div></div>');
    loadPromos();
    return;
  }

  if (state.view === 'notifications') {
    content.html('<div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><div class="h-4 w-48 animate-pulse rounded bg-slate-200"></div><div class="mt-4 h-3 w-72 animate-pulse rounded bg-slate-200"></div></div>');
    loadNotifications();
    return;
  }

  if (state.view === 'dashboard' && state.user?.role === 'admin') {
    content.html('<div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><div class="h-4 w-48 animate-pulse rounded bg-slate-200"></div><div class="mt-4 h-3 w-72 animate-pulse rounded bg-slate-200"></div></div>');
    loadDashboard();
    return;
  }

  if (state.view === 'profile') {
    content.html(`
      <div class="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h2 class="text-2xl font-semibold text-slate-900">Your profile</h2>
        <p class="mt-2 text-sm text-slate-600">View your account details and role.</p>
        <div class="mt-6 space-y-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
          <div><span class="font-semibold">Name:</span> ${escapeHtml(state.user?.full_name || 'Guest')}</div>
          <div><span class="font-semibold">Email:</span> ${escapeHtml(state.user?.email || 'Not signed in')}</div>
          <div><span class="font-semibold">Role:</span> ${escapeHtml(state.user?.role || 'guest')}</div>
        </div>
      </div>
    `);
    return;
  }

  if (!state.user) {
    state.view = 'login';
    render();
  }
}

function render() {
  restoreAuth();
  if (state.view === 'login' || !state.user && state.view !== 'events' && state.view !== 'announcements' && state.view !== 'promos') {
    renderLoginPage();
    return;
  }

  renderShell();
  renderContent();
}

async function loadEvents() {
  try {
    const data = await api('/events');
    state.events = Array.isArray(data) ? data : data?.events || [];
    const cards = state.events.map(event => `
      <article class="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h3 class="text-xl font-semibold text-slate-900">${escapeHtml(event.title)}</h3>
            <p class="mt-2 text-sm text-slate-600">${escapeHtml(event.description || '')}</p>
          </div>
          <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">${event.published ? 'Live' : 'Draft'}</span>
        </div>
        <div class="mt-4 space-y-2 text-sm text-slate-600">
          <div class="flex items-center gap-2"><span class="text-brand">📅</span>${escapeHtml(formatDate(event.starts_at))} • ${escapeHtml(formatTime(event.starts_at))}</div>
          <div class="flex items-center gap-2"><span class="text-brand">📍</span>${escapeHtml(event.location || 'TBD')}</div>
        </div>
        <div class="mt-5 flex flex-wrap gap-3">
          <button class="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90" data-action="register" data-id="${event.id}">Register</button>
          <button class="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100" data-action="detail" data-id="${event.id}">View details</button>
        </div>
      </article>
    `).join('');

    $('#content').html(`
      <div class="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 class="text-2xl font-semibold text-slate-900">Explore upcoming events</h2>
          <p class="text-sm text-slate-600">Public events from the connected backend API.</p>
        </div>
        <div class="rounded-full bg-slate-100 px-4 py-2 text-sm text-slate-600">${state.events.length} results</div>
      </div>
      <div class="grid gap-6 lg:grid-cols-2">${cards}</div>
    `);

    $('[data-action="register"]').on('click', async function () {
      if (!state.user) {
        state.view = 'login';
        render();
        showToast('Please sign in to register for an event.', 'info');
        return;
      }
      const id = $(this).data('id');
      try {
        await api('/event-registrations', { method: 'POST', body: JSON.stringify({ event_id: id, user_id: state.user.id }) });
        showToast('Registration submitted successfully.', 'success');
      } catch (err) {
        showToast(err.message || 'Registration could not be completed.', 'error');
      }
    });

    $('[data-action="detail"]').on('click', async function () {
      const id = Number($(this).data('id'));
      const event = state.events.find(item => item.id === id);
      if (!event) return;
      showToast(`${event.title} is available in the connected backend data.`, 'info');
    });
  } catch (err) {
    $('#content').html(`<div class="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">${escapeHtml(err.message || 'Unable to load events.')}</div>`);
  }
}

async function loadAnnouncements() {
  try {
    const data = await api('/announcements');
    state.announcements = Array.isArray(data) ? data : data?.announcements || [];
    const cards = state.announcements.map(item => `
      <article class="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="text-xl font-semibold text-slate-900">${escapeHtml(item.title)}</h3>
            <p class="mt-2 text-sm text-slate-600">Published ${escapeHtml(formatDate(item.created_at))}</p>
          </div>
          <div class="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700">${item.duration_seconds || 0}s</div>
        </div>
        <div class="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
          Audio playback is available through the backend data when the resource URL is supplied.
        </div>
      </article>
    `).join('');

    $('#content').html(`
      <div class="mb-6">
        <h2 class="text-2xl font-semibold text-slate-900">Official announcements</h2>
        <p class="text-sm text-slate-600">Audio updates from the connected API.</p>
      </div>
      <div class="space-y-4">${cards}</div>
    `);
  } catch (err) {
    $('#content').html(`<div class="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">${escapeHtml(err.message || 'Unable to load announcements.')}</div>`);
  }
}

async function loadPromos() {
  try {
    const data = await api('/promos');
    state.promos = Array.isArray(data) ? data : data?.promos || [];
    const cards = state.promos.map(item => `
      <article class="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 class="text-xl font-semibold text-slate-900">${escapeHtml(item.title)}</h3>
        <p class="mt-2 text-sm text-slate-600">${escapeHtml(item.description || '')}</p>
        <div class="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
          Video and caption resources are fetched from the backend when available.
        </div>
      </article>
    `).join('');

    $('#content').html(`
      <div class="mb-6">
        <h2 class="text-2xl font-semibold text-slate-900">City promos</h2>
        <p class="text-sm text-slate-600">Short videos and campaign highlights.</p>
      </div>
      <div class="grid gap-6 lg:grid-cols-2">${cards}</div>
    `);
  } catch (err) {
    $('#content').html(`<div class="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">${escapeHtml(err.message || 'Unable to load promos.')}</div>`);
  }
}

async function loadNotifications() {
  try {
    const data = await api('/notifications');
    state.notifications = Array.isArray(data) ? data : data?.notifications || [];
    const cards = state.notifications.map(item => `
      <article class="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h3 class="text-lg font-semibold text-slate-900">${escapeHtml(item.title)}</h3>
            <p class="mt-2 text-sm text-slate-600">${escapeHtml(item.message || '')}</p>
          </div>
          <div class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">${item.read ? 'Read' : 'New'}</div>
        </div>
      </article>
    `).join('');

    $('#content').html(`
      <div class="mb-6">
        <h2 class="text-2xl font-semibold text-slate-900">Notifications</h2>
        <p class="text-sm text-slate-600">Your latest updates from the backend.</p>
      </div>
      <div class="space-y-4">${cards}</div>
    `);
  } catch (err) {
    $('#content').html(`<div class="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">${escapeHtml(err.message || 'Unable to load notifications.')}</div>`);
  }
}

async function loadDashboard() {
  try {
    const data = await api('/dashboard/admin');
    state.dashboardSummary = data?.summary || data || {};
    const cards = [
      ['Events', state.dashboardSummary.total_events || 0],
      ['Promos', state.dashboardSummary.total_promos || 0],
      ['Users', state.dashboardSummary.total_users || 0],
      ['Notifications', state.dashboardSummary.unread_notifications || 0],
    ].map(([label, value]) => `
      <div class="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="text-sm text-slate-500">${escapeHtml(label)}</div>
        <div class="mt-2 text-3xl font-semibold text-slate-900">${escapeHtml(value)}</div>
      </div>
    `).join('');

    const users = await api('/users');
    state.users = Array.isArray(users) ? users : users?.users || [];
    const list = state.users.map(user => `
      <div class="flex items-center justify-between rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <div class="font-semibold text-slate-900">${escapeHtml(user.full_name)}</div>
          <div class="text-sm text-slate-600">${escapeHtml(user.email)}</div>
        </div>
        <div class="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">${escapeHtml(user.role)}</div>
      </div>
    `).join('');

    $('#content').html(`
      <div class="mb-6">
        <h2 class="text-2xl font-semibold text-slate-900">Admin dashboard</h2>
        <p class="text-sm text-slate-600">Live data from the backend API.</p>
      </div>
      <div class="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">${cards}</div>
      <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 class="text-xl font-semibold text-slate-900">User roster</h3>
        <div class="mt-4 space-y-3">${list}</div>
      </div>
    `);
  } catch (err) {
    $('#content').html(`<div class="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">${escapeHtml(err.message || 'Unable to load dashboard.')}</div>`);
  }
}

$(function () {
  restoreAuth();
  render();
});
