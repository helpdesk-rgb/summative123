const http = require('http');
const { URL } = require('url');

const PORT = 3000;

const events = [
  { id: 1, title: 'Town Hall: Budget Review 2026', description: 'Open discussion on the proposed municipal budget.', location: 'City Hall, Room 204', starts_at: '2026-08-15T18:00:00Z', ends_at: '2026-08-15T20:00:00Z', published: true, metadata: { image_url: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=800&h=500&fit=crop&auto=format' } },
  { id: 2, title: 'Community Garden Workshop', description: 'Learn sustainable gardening techniques from local experts.', location: 'Riverside Park Pavilion', starts_at: '2026-08-22T09:00:00Z', ends_at: '2026-08-22T12:00:00Z', published: true, metadata: { image_url: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800&h=500&fit=crop&auto=format' } }
];
const announcements = [
  { id: 1, title: 'Water Service Maintenance Notice', duration_seconds: 124, published: true, created_at: '2026-07-20T10:00:00Z', audio_url: '#' },
  { id: 2, title: 'Road Closure: Main Street Bridge Repairs', duration_seconds: 87, published: true, created_at: '2026-07-22T14:30:00Z', audio_url: '#' }
];
const promos = [
  { id: 1, title: 'Explore Riverside District', description: 'Discover the vibrant arts and dining scene in our newly revitalized Riverside District.', published: true, video_url: '#', caption_url: '#', thumbnail: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=600&h=380&fit=crop&auto=format' }
];
const notifications = [
  { id: 1, title: 'Registration Confirmed', message: 'You registered for a city event.', type: 'registration', created_at: '2026-07-26T09:00:00Z', read: false, metadata: { event_id: 1 } }
];
const users = [
  { id: 1, full_name: 'Maria Santos', email: 'admin@city.gov', role: 'admin', is_active: true },
  { id: 2, full_name: 'James Okafor', email: 'user@resident.com', role: 'user', is_active: true }
];
const registrations = [];
const feedback = [];

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization'
  });
  res.end(JSON.stringify(payload));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization'
    });
    res.end();
    return;
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      const data = JSON.parse(body || '{}');
      const user = users.find(u => u.email === data.email);
      if (!user || data.password !== (user.role === 'admin' ? 'Admin@123' : 'User@123!')) {
        return sendJson(res, 401, { message: 'Invalid credentials' });
      }
      return sendJson(res, 200, { user, token: `demo-${user.role}` });
    });
    return;
  }

  if (pathname === '/api/auth/signup' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      const data = JSON.parse(body || '{}');
      users.push({ id: users.length + 1, full_name: data.full_name, email: data.email, role: 'user', is_active: true });
      return sendJson(res, 201, { message: 'Account created' });
    });
    return;
  }

  if (pathname === '/api/events' && req.method === 'GET') return sendJson(res, 200, events);
  if (pathname.startsWith('/api/events/') && req.method === 'GET') {
    const id = Number(pathname.split('/').pop());
    const event = events.find(e => e.id === id);
    return event ? sendJson(res, 200, event) : sendJson(res, 404, { message: 'Event not found' });
  }
  if (pathname === '/api/event-registrations' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      const data = JSON.parse(body || '{}');
      registrations.push({ id: registrations.length + 1, event_id: data.event_id, user_id: data.user_id });
      return sendJson(res, 201, { success: true });
    });
    return;
  }
  if (pathname === '/api/event-registrations/my-registrations' && req.method === 'GET') {
    return sendJson(res, 200, registrations.map(r => events.find(e => e.id === r.event_id)).filter(Boolean));
  }
  if (pathname.startsWith('/api/events/') && pathname.endsWith('/feedback') && req.method === 'GET') {
    return sendJson(res, 200, feedback);
  }
  if (pathname.startsWith('/api/events/') && pathname.endsWith('/feedback') && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      const data = JSON.parse(body || '{}');
      feedback.push({ id: feedback.length + 1, ...data, user: 'Guest', created_at: new Date().toISOString() });
      return sendJson(res, 201, feedback[feedback.length - 1]);
    });
    return;
  }

  if (pathname === '/api/announcements' && req.method === 'GET') return sendJson(res, 200, announcements);
  if (pathname.startsWith('/api/announcements/') && req.method === 'GET') {
    const id = Number(pathname.split('/').pop());
    const ann = announcements.find(a => a.id === id);
    return ann ? sendJson(res, 200, ann) : sendJson(res, 404, { message: 'Announcement not found' });
  }

  if (pathname === '/api/promos' && req.method === 'GET') return sendJson(res, 200, promos);
  if (pathname.startsWith('/api/promos/') && req.method === 'GET') {
    const id = Number(pathname.split('/').pop());
    const promo = promos.find(p => p.id === id);
    return promo ? sendJson(res, 200, promo) : sendJson(res, 404, { message: 'Promo not found' });
  }

  if (pathname === '/api/notifications' && req.method === 'GET') return sendJson(res, 200, notifications);
  if (pathname === '/api/dashboard/admin' && req.method === 'GET') return sendJson(res, 200, { summary: { total_events: events.length, total_promos: promos.length, total_users: users.length, total_announcements: announcements.length, total_registrations: registrations.length, unread_notifications: notifications.filter(n => !n.read).length } });
  if (pathname === '/api/users' && req.method === 'GET') return sendJson(res, 200, users);
  if (pathname.startsWith('/api/users/') && req.method === 'PATCH') {
    const id = Number(pathname.split('/')[3]);
    const user = users.find(u => u.id === id);
    if (!user) return sendJson(res, 404, { message: 'User not found' });
    user.is_active = !user.is_active;
    return sendJson(res, 200, user);
  }

  return sendJson(res, 404, { message: 'Not found' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Local backend listening on http://0.0.0.0:${PORT}/api`);
});
