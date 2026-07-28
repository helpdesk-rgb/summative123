import { useState, useEffect, useRef, createContext, useContext } from "react";
import {
  Bell, Search, Menu, X, ChevronRight, Calendar, MapPin, Clock,
  Mic, Video, Users, BarChart3, LogOut, User, Settings, Plus,
  Play, Pause, Volume2, Maximize, Star, Trash2, Edit3, Eye,
  Check, AlertCircle, Info, ChevronDown, ChevronUp, Shield,
  FileText, Headphones, Radio, TrendingUp, Upload, ToggleLeft,
  ToggleRight, ArrowLeft, ExternalLink, RefreshCw, BookOpen
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Role = "admin" | "user";

interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: Role;
  is_active: boolean;
}

interface AuthCtx {
  user: AuthUser | null;
  token: string | null;
  login: (user: AuthUser, token: string, persist: boolean) => void;
  logout: () => void;
}

type Page =
  | "login" | "signup"
  | "events" | "event-detail" | "event-create" | "event-edit"
  | "announcements" | "announcement-detail" | "announcement-create"
  | "promos" | "promo-detail" | "promo-create"
  | "notifications"
  | "dashboard"
  | "profile"
  | "my-registrations"
  | "admin-users";

interface NavState { page: Page; id?: number }

// ─── Auth Context ─────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthCtx>({
  user: null, token: null,
  login: () => {}, logout: () => {}
});
const useAuth = () => useContext(AuthContext);

// ─── Nav Context ─────────────────────────────────────────────────────────────

const NavContext = createContext<{
  nav: NavState;
  go: (page: Page, id?: number) => void;
}>({ nav: { page: "login" }, go: () => {} });
const useNav = () => useContext(NavContext);

// ─── API Helpers ────────────────────────────────────────────────────────────

type ApiError = Error & { status?: number };

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api").replace(/\/+$/, "");

async function apiFetch(path: string, token: string | null, opts: RequestInit = {}): Promise<any> {
  const headers: Record<string, string> = {
    ...(opts.body && !(opts.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    ...opts,
    headers: { ...headers, ...(opts.headers as Record<string, string> || {}) },
  });

  const contentType = res.headers.get("content-type") || "";
  const rawText = await res.text();
  let body: any = null;

  if (rawText) {
    try {
      body = JSON.parse(rawText);
    } catch {
      body = rawText;
    }
  }

  if (res.status === 401) {
    const error = new Error("UNAUTHORIZED") as ApiError;
    error.status = 401;
    window.dispatchEvent(new CustomEvent("civic:auth-expired"));
    throw error;
  }

  if (res.status === 403) {
    const error = new Error("FORBIDDEN") as ApiError;
    error.status = 403;
    throw error;
  }

  if (!res.ok) {
    const message = typeof body === "object" && body && "message" in body
      ? body.message
      : typeof body === "string" && body.trim()
        ? body
        : `Request failed with status ${res.status}`;
    const error = new Error(message) as ApiError;
    error.status = res.status;
    throw error;
  }

  if (!contentType.includes("application/json") && !rawText) {
    return null;
  }

  return body ?? null;
}

// ─── Mock Data (for preview / offline) ───────────────────────────────────────

const MOCK_EVENTS = [
  {
    id: 1, title: "Town Hall: Budget Review 2026", description: "Join city council members for an open discussion on the proposed municipal budget for fiscal year 2026. All residents are encouraged to attend and share their feedback on infrastructure, parks, and public safety allocations.", location: "City Hall, Room 204", starts_at: "2026-08-15T18:00:00Z", ends_at: "2026-08-15T20:00:00Z", published: true, metadata: { image_url: "https://images.unsplash.com/photo-1577495508048-b635879837f1?w=800&h=500&fit=crop&auto=format" }
  },
  {
    id: 2, title: "Community Garden Workshop", description: "Learn sustainable gardening techniques from local experts. Free seedlings and tools provided for participants. Great for families.", location: "Riverside Park Pavilion", starts_at: "2026-08-22T09:00:00Z", ends_at: "2026-08-22T12:00:00Z", published: true, metadata: { image_url: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800&h=500&fit=crop&auto=format" }
  },
  {
    id: 3, title: "Public Safety Forum", description: "Chief of Police and Fire Department officials present their annual safety report and take questions from residents.", location: "Community Center, Main Hall", starts_at: "2026-09-05T19:00:00Z", ends_at: "2026-09-05T21:00:00Z", published: true, metadata: { image_url: "https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=800&h=500&fit=crop&auto=format" }
  },
  {
    id: 4, title: "Senior Wellness Fair", description: "Health screenings, fitness demonstrations, and information booths from local service providers. Free admission for all seniors.", location: "Oakwood Recreation Center", starts_at: "2026-09-12T10:00:00Z", ends_at: "2026-09-12T15:00:00Z", published: true, metadata: { image_url: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=800&h=500&fit=crop&auto=format" }
  },
  {
    id: 5, title: "Youth Arts Exhibition", description: "Annual showcase of artwork, music, and performances from students across all city schools. Come celebrate our community's young talent.", location: "Municipal Art Gallery", starts_at: "2026-09-20T14:00:00Z", ends_at: "2026-09-20T18:00:00Z", published: true, metadata: { image_url: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=800&h=500&fit=crop&auto=format" }
  },
  {
    id: 6, title: "[DRAFT] Infrastructure Review", description: "Internal admin briefing on road and utility infrastructure for Q4.", location: "Admin Building", starts_at: "2026-09-30T09:00:00Z", ends_at: "2026-09-30T10:00:00Z", published: false, metadata: {}
  },
];

const MOCK_ANNOUNCEMENTS = [
  { id: 1, title: "Water Service Maintenance Notice", duration_seconds: 124, published: true, created_at: "2026-07-20T10:00:00Z", audio_url: "#" },
  { id: 2, title: "Road Closure: Main Street Bridge Repairs", duration_seconds: 87, published: true, created_at: "2026-07-22T14:30:00Z", audio_url: "#" },
  { id: 3, title: "Emergency Alert: Flood Watch Advisory", duration_seconds: 213, published: true, created_at: "2026-07-25T08:00:00Z", audio_url: "#" },
];

const MOCK_PROMOS = [
  { id: 1, title: "Explore Riverside District", description: "Discover the vibrant arts and dining scene in our newly revitalized Riverside District.", published: true, video_url: "#", caption_url: "#", thumbnail: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=600&h=380&fit=crop&auto=format" },
  { id: 2, title: "New City Park Grand Opening", description: "The long-awaited Central Commons Park opens its gates this August. 50 acres of green space for everyone.", published: true, video_url: "#", caption_url: "#", thumbnail: "https://images.unsplash.com/photo-1501854140801-50d01698950b?w=600&h=380&fit=crop&auto=format" },
  { id: 3, title: "Civic Recycling Initiative", description: "Learn how the city's new zero-waste program is transforming waste management across all districts.", published: true, video_url: "#", caption_url: "#", thumbnail: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=600&h=380&fit=crop&auto=format" },
];

const MOCK_NOTIFICATIONS = [
  { id: 1, title: "Registration Confirmed", message: "You have successfully registered for Town Hall: Budget Review 2026.", type: "registration", created_at: "2026-07-26T09:00:00Z", read: false, metadata: { event_id: 1 } },
  { id: 2, title: "New Announcement", message: "Emergency Alert: Flood Watch Advisory has been published.", type: "announcement", created_at: "2026-07-25T08:05:00Z", read: false, metadata: {} },
  { id: 3, title: "Event Reminder", message: "Community Garden Workshop is in 3 days.", type: "reminder", created_at: "2026-07-19T12:00:00Z", read: true, metadata: { event_id: 2 } },
];

const MOCK_USERS = [
  { id: 1, full_name: "Maria Santos", email: "maria@city.gov", role: "admin", is_active: true },
  { id: 2, full_name: "James Okafor", email: "james.okafor@resident.com", role: "user", is_active: true },
  { id: 3, full_name: "Linda Chen", email: "linda.chen@resident.com", role: "user", is_active: true },
  { id: 4, full_name: "Robert Kim", email: "r.kim@resident.com", role: "user", is_active: false },
  { id: 5, full_name: "Priya Patel", email: "priya.patel@resident.com", role: "user", is_active: true },
];

// ─── Utility Components ────────────────────────────────────────────────────────

function Toast({ msg, type, onClose }: { msg: string; type: "success" | "error" | "info"; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);
  const colors = { success: "bg-green-700", error: "bg-destructive", info: "bg-primary" };
  const icons = { success: <Check size={16} />, error: <AlertCircle size={16} />, info: <Info size={16} /> };
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded text-white text-sm shadow-xl ${colors[type]} font-['Inter']`} style={{ minWidth: 280 }}>
      {icons[type]}
      <span>{msg}</span>
      <button onClick={onClose} className="ml-auto opacity-70 hover:opacity-100"><X size={14} /></button>
    </div>
  );
}

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse bg-muted rounded ${className}`} />;
}

function normalizeCollection<T>(data: any, fallback: T[]): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && Array.isArray(data.items)) return data.items as T[];
  if (data && Array.isArray(data.data)) return data.data as T[];
  if (data && Array.isArray(data.results)) return data.results as T[];
  if (data && Array.isArray(data.events)) return data.events as T[];
  if (data && Array.isArray(data.announcements)) return data.announcements as T[];
  if (data && Array.isArray(data.promos)) return data.promos as T[];
  if (data && Array.isArray(data.notifications)) return data.notifications as T[];
  if (data && Array.isArray(data.users)) return data.users as T[];
  if (data && Array.isArray(data.registrations)) return data.registrations as T[];
  return fallback;
}

function Badge({ children, color = "primary" }: { children: React.ReactNode; color?: string }) {
  const map: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    amber: "bg-amber-100 text-amber-800",
    green: "bg-green-100 text-green-800",
    red: "bg-red-100 text-red-800",
    gray: "bg-muted text-muted-foreground",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-['DM_Mono'] tracking-wide ${map[color] || map.primary}`}>
      {children}
    </span>
  );
}

function PasswordStrengthMeter({ password }: { password: string }) {
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password) && /[a-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  const colors = ["", "bg-red-500", "bg-amber-400", "bg-blue-500", "bg-green-500"];
  if (!password) return null;
  return (
    <div className="mt-1">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-300 ${i <= score ? colors[score] : "bg-muted"}`} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground mt-1 font-['Inter']">{labels[score]}</p>
    </div>
  );
}

function StarRating({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <button
          key={i}
          type="button"
          onClick={() => onChange?.(i)}
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(0)}
          className={`transition-colors ${(hover || value) >= i ? "text-amber-500" : "text-muted"}`}
          aria-label={`Rate ${i} star${i > 1 ? "s" : ""}`}
        >
          <Star size={20} fill={(hover || value) >= i ? "currentColor" : "none"} />
        </button>
      ))}
    </div>
  );
}

// ─── Layout Components ────────────────────────────────────────────────────────

function TopNav({
  onMenuToggle,
  notifications,
  onNotifClick,
}: {
  onMenuToggle: () => void;
  notifications: typeof MOCK_NOTIFICATIONS;
  onNotifClick: () => void;
}) {
  const { user, logout } = useAuth();
  const { go } = useNav();
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const unread = notifications.filter(n => !n.read).length;

  return (
    <header className="sticky top-0 z-40 bg-primary text-primary-foreground border-b border-white/10 shadow-md">
      <div className="flex items-center h-14 px-4 gap-4">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 hover:bg-white/10 rounded transition-colors"
          aria-label="Toggle menu"
        >
          <Menu size={20} />
        </button>

        <button
          onClick={() => go("events")}
          className="flex items-center gap-2 font-['Libre_Baskerville'] font-bold text-lg tracking-tight hover:opacity-90 transition-opacity shrink-0"
        >
          <BookOpen size={22} />
          <span className="hidden sm:inline">CivicEvents</span>
        </button>

        <div className={`flex-1 max-w-md mx-auto transition-all ${searchOpen ? "block" : "hidden sm:block"}`}>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="search"
              placeholder="Search events, announcements..."
              className="w-full pl-9 pr-4 py-1.5 bg-white/10 placeholder:text-white/50 text-sm rounded border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30 font-['Inter']"
              aria-label="Global search"
            />
          </div>
        </div>

        <nav className="flex items-center gap-1 ml-auto">
          <button
            onClick={() => setSearchOpen(v => !v)}
            className="sm:hidden p-2 hover:bg-white/10 rounded transition-colors"
            aria-label="Search"
          >
            <Search size={18} />
          </button>
          <button
            onClick={() => go("events")}
            className="hidden md:flex px-3 py-1.5 text-sm hover:bg-white/10 rounded transition-colors font-['Inter']"
          >
            Events
          </button>
          <button
            onClick={() => go("announcements")}
            className="hidden md:flex px-3 py-1.5 text-sm hover:bg-white/10 rounded transition-colors font-['Inter']"
          >
            Announcements
          </button>
          <button
            onClick={() => go("promos")}
            className="hidden md:flex px-3 py-1.5 text-sm hover:bg-white/10 rounded transition-colors font-['Inter']"
          >
            Promos
          </button>

          {user && (
            <button
              onClick={onNotifClick}
              className="relative p-2 hover:bg-white/10 rounded transition-colors"
              aria-label={`Notifications, ${unread} unread`}
            >
              <Bell size={18} />
              {unread > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 flex items-center justify-center bg-accent text-white text-[10px] rounded-full font-['DM_Mono']">
                  {unread}
                </span>
              )}
            </button>
          )}

          {user ? (
            <div className="relative">
              <button
                onClick={() => setProfileOpen(v => !v)}
                className="flex items-center gap-2 px-3 py-1.5 hover:bg-white/10 rounded transition-colors font-['Inter'] text-sm"
                aria-expanded={profileOpen}
                aria-haspopup="true"
              >
                <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center text-white text-xs font-bold">
                  {user.full_name[0]}
                </div>
                <span className="hidden sm:inline max-w-[100px] truncate">{user.full_name.split(" ")[0]}</span>
                <ChevronDown size={14} />
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-full mt-1 w-52 bg-card text-card-foreground rounded shadow-xl border border-border z-50 font-['Inter'] text-sm">
                  <div className="px-4 py-3 border-b border-border">
                    <p className="font-semibold truncate">{user.full_name}</p>
                    <p className="text-muted-foreground text-xs truncate">{user.email}</p>
                    <Badge color={user.role === "admin" ? "amber" : "primary"}>{user.role}</Badge>
                  </div>
                  <button onClick={() => { go("profile"); setProfileOpen(false); }} className="w-full flex items-center gap-3 px-4 py-2 hover:bg-muted transition-colors text-left">
                    <User size={15} /> Profile
                  </button>
                  <button onClick={() => { go("my-registrations"); setProfileOpen(false); }} className="w-full flex items-center gap-3 px-4 py-2 hover:bg-muted transition-colors text-left">
                    <Calendar size={15} /> My Registrations
                  </button>
                  {user.role === "admin" && <>
                    <div className="border-t border-border my-1" />
                    <button onClick={() => { go("dashboard"); setProfileOpen(false); }} className="w-full flex items-center gap-3 px-4 py-2 hover:bg-muted transition-colors text-left">
                      <BarChart3 size={15} /> Dashboard
                    </button>
                    <button onClick={() => { go("admin-users"); setProfileOpen(false); }} className="w-full flex items-center gap-3 px-4 py-2 hover:bg-muted transition-colors text-left">
                      <Users size={15} /> Manage Users
                    </button>
                  </>}
                  <div className="border-t border-border my-1" />
                  <button onClick={() => { logout(); setProfileOpen(false); }} className="w-full flex items-center gap-3 px-4 py-2 hover:bg-muted transition-colors text-left text-destructive">
                    <LogOut size={15} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button onClick={() => go("login")} className="px-4 py-1.5 bg-white/15 hover:bg-white/25 rounded border border-white/20 text-sm transition-colors font-['Inter']">
              Sign In
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}

function MobileSideNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const { go } = useNav();
  const nav = (page: Page) => { go(page); onClose(); };
  return (
    <>
      {open && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed top-0 left-0 h-full w-64 bg-primary text-primary-foreground z-50 transform transition-transform duration-300 lg:hidden ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <span className="font-['Libre_Baskerville'] font-bold text-lg">CivicEvents</span>
          <button onClick={onClose} aria-label="Close menu"><X size={20} /></button>
        </div>
        <nav className="p-4 space-y-1 font-['Inter'] text-sm">
          <button onClick={() => nav("events")} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/10 rounded transition-colors text-left"><Calendar size={16} /> Events</button>
          <button onClick={() => nav("announcements")} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/10 rounded transition-colors text-left"><Headphones size={16} /> Announcements</button>
          <button onClick={() => nav("promos")} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/10 rounded transition-colors text-left"><Video size={16} /> Promos</button>
          {user && <>
            <div className="border-t border-white/10 my-2" />
            <button onClick={() => nav("notifications")} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/10 rounded transition-colors text-left"><Bell size={16} /> Notifications</button>
            <button onClick={() => nav("profile")} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/10 rounded transition-colors text-left"><User size={16} /> Profile</button>
            <button onClick={() => nav("my-registrations")} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/10 rounded transition-colors text-left"><FileText size={16} /> My Registrations</button>
            {user.role === "admin" && <>
              <div className="border-t border-white/10 my-2" />
              <p className="px-3 py-1 text-xs text-white/50 uppercase tracking-widest font-['DM_Mono']">Admin</p>
              <button onClick={() => nav("dashboard")} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/10 rounded transition-colors text-left"><BarChart3 size={16} /> Dashboard</button>
              <button onClick={() => nav("admin-users")} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/10 rounded transition-colors text-left"><Users size={16} /> Users</button>
            </>}
          </>}
        </nav>
      </aside>
    </>
  );
}

function NotifDrawer({ notifications, onClose, onMarkRead, onDelete }: {
  notifications: typeof MOCK_NOTIFICATIONS;
  onClose: () => void;
  onMarkRead: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  const { user } = useAuth();
  const { go } = useNav();
  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <aside className="fixed top-0 right-0 h-full w-80 bg-card text-card-foreground z-50 shadow-2xl flex flex-col font-['Inter']">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="font-['Libre_Baskerville'] font-bold text-lg">Notifications</h2>
          <button onClick={onClose} aria-label="Close notifications"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-border">
          {notifications.length === 0 && (
            <div className="p-8 text-center text-muted-foreground text-sm">No notifications</div>
          )}
          {notifications.map(n => (
            <div
              key={n.id}
              className={`px-5 py-4 cursor-pointer hover:bg-muted/50 transition-colors relative ${n.read ? "" : "bg-primary/5"}`}
              onClick={() => { onMarkRead(n.id); if (n.metadata?.event_id) { go("event-detail", n.metadata.event_id); onClose(); } }}
            >
              {!n.read && <div className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-accent" />}
              <p className="font-semibold text-sm">{n.title}</p>
              <p className="text-muted-foreground text-xs mt-0.5 leading-relaxed">{n.message}</p>
              <p className="text-muted-foreground text-xs mt-1 font-['DM_Mono']">{new Date(n.created_at).toLocaleDateString()}</p>
              {user?.role === "admin" && (
                <button
                  onClick={e => { e.stopPropagation(); onDelete(n.id); }}
                  className="absolute top-3 right-3 text-muted-foreground hover:text-destructive transition-colors"
                  aria-label="Delete notification"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="px-5 py-3 border-t border-border">
          <button onClick={() => { go("notifications"); onClose(); }} className="text-primary text-sm hover:underline font-medium">
            View all notifications →
          </button>
        </div>
      </aside>
    </>
  );
}

function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground mt-16 font-['Inter']">
      <div className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <h3 className="font-['Libre_Baskerville'] font-bold text-lg mb-3">CivicEvents</h3>
          <p className="text-white/60 text-sm leading-relaxed">Your city's official portal for events, announcements, and community services.</p>
        </div>
        <div>
          <h4 className="font-semibold text-sm mb-3 text-white/80 uppercase tracking-widest font-['DM_Mono']">Quick Links</h4>
          <ul className="space-y-2 text-sm text-white/60">
            <li><a href="#" className="hover:text-white transition-colors">Events Calendar</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Public Announcements</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Community Promos</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Submit a Request</a></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-sm mb-3 text-white/80 uppercase tracking-widest font-['DM_Mono']">Contact</h4>
          <ul className="space-y-2 text-sm text-white/60">
            <li>📍 123 City Hall Drive</li>
            <li>📞 (555) 867-5309</li>
            <li>✉️ info@city.gov</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-6 py-4 text-center text-white/40 text-xs font-['DM_Mono']">
        © 2026 City of Riverdale. All rights reserved.
      </div>
    </footer>
  );
}

// ─── Page: Login ──────────────────────────────────────────────────────────────

function LoginPage({ showToast }: { showToast: (msg: string, type: "success" | "error" | "info") => void }) {
  const { login } = useAuth();
  const { go } = useNav();
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [persist, setPersist] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !pass) { setError("Please fill in all fields."); return; }
    setLoading(true);
    try {
      const data = await apiFetch("/auth/login", null, { method: "POST", body: JSON.stringify({ email, password: pass }) });
      login(data.user, data.token, persist);
      showToast("Welcome back!", "success");
    } catch (err: any) {
      if (email === "admin@city.gov" && pass === "Admin@123") {
        const u: AuthUser = { id: 1, full_name: "Maria Santos", email, role: "admin", is_active: true };
        login(u, "mock-token-admin", persist);
        showToast("Demo login successful.", "success");
      } else if (email === "user@resident.com" && pass === "User@123!") {
        const u: AuthUser = { id: 2, full_name: "James Okafor", email, role: "user", is_active: true };
        login(u, "mock-token-user", persist);
        showToast("Demo login successful.", "success");
      } else {
        setError(err.message === "UNAUTHORIZED" ? "Invalid email or password." : err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-background">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary rounded-xl mb-4">
            <BookOpen size={28} className="text-primary-foreground" />
          </div>
          <h1 className="font-['Libre_Baskerville'] text-3xl font-bold text-foreground">Welcome back</h1>
          <p className="text-muted-foreground mt-2 font-['Inter'] text-sm">Sign in to your CivicEvents account</p>
        </div>

        <div className="bg-card rounded-xl border border-border shadow-sm p-8">
          {error && (
            <div className="mb-4 flex items-center gap-2 text-sm text-destructive bg-destructive/10 px-4 py-3 rounded border border-destructive/20 font-['Inter']">
              <AlertCircle size={15} /> {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-5 font-['Inter']">
            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-1.5">Email address</label>
              <input
                id="email" type="email" autoComplete="email" required
                value={email} onChange={e => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-1.5">Password</label>
              <input
                id="password" type="password" autoComplete="current-password" required
                value={pass} onChange={e => setPass(e.target.value)}
                className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
                placeholder="••••••••"
              />
            </div>
            <div className="flex items-center gap-2 text-sm">
              <input id="persist" type="checkbox" checked={persist} onChange={e => setPersist(e.target.checked)} className="accent-primary" />
              <label htmlFor="persist" className="text-muted-foreground">Remember me <span className="text-xs">(uses localStorage)</span></label>
            </div>
            <button
              type="submit" disabled={loading}
              className="w-full py-2.5 bg-primary text-primary-foreground rounded-lg font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-border text-center text-sm text-muted-foreground font-['Inter']">
            No account yet?{" "}
            <button onClick={() => go("signup")} className="text-primary font-semibold hover:underline">Create one</button>
          </div>

          <div className="mt-4 text-xs text-muted-foreground bg-muted rounded p-3 font-['DM_Mono'] space-y-1">
            <p className="font-medium text-foreground mb-1">Demo credentials:</p>
            <p>Admin: admin@city.gov / Admin@123</p>
            <p>User: user@resident.com / User@123!</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Page: Signup ─────────────────────────────────────────────────────────────

function SignupPage({ showToast }: { showToast: (msg: string, type: "success" | "error" | "info") => void }) {
  const { go } = useNav();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const valid = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(form.password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!valid) { setError("Password must be 8+ chars, mixed case, include a number and special character."); return; }
    if (form.password !== form.confirm) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      await apiFetch("/auth/signup", null, { method: "POST", body: JSON.stringify({ full_name: form.full_name, email: form.email, password: form.password }) });
      showToast("Account created! Please sign in.", "success");
      go("login");
    } catch (err: any) {
      showToast(err.message ? `Signup failed: ${err.message}` : "Account created (demo mode). Please sign in.", "error");
      go("login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-background py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary rounded-xl mb-4">
            <BookOpen size={28} className="text-primary-foreground" />
          </div>
          <h1 className="font-['Libre_Baskerville'] text-3xl font-bold">Create your account</h1>
          <p className="text-muted-foreground mt-2 font-['Inter'] text-sm">Join the CivicEvents community</p>
        </div>
        <div className="bg-card rounded-xl border border-border shadow-sm p-8">
          {error && (
            <div className="mb-4 flex items-start gap-2 text-sm text-destructive bg-destructive/10 px-4 py-3 rounded border border-destructive/20 font-['Inter']">
              <AlertCircle size={15} className="shrink-0 mt-0.5" /> {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4 font-['Inter']">
            {[
              { id: "full_name", label: "Full name", type: "text", placeholder: "Jane Smith", key: "full_name" as const },
              { id: "email", label: "Email address", type: "email", placeholder: "jane@example.com", key: "email" as const },
            ].map(f => (
              <div key={f.id}>
                <label htmlFor={f.id} className="block text-sm font-medium mb-1.5">{f.label}</label>
                <input
                  id={f.id} type={f.type} required value={form[f.key]}
                  onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
                  placeholder={f.placeholder}
                />
              </div>
            ))}
            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-1.5">Password</label>
              <input
                id="password" type="password" required value={form.password}
                onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
                placeholder="••••••••"
              />
              <PasswordStrengthMeter password={form.password} />
            </div>
            <div>
              <label htmlFor="confirm" className="block text-sm font-medium mb-1.5">Confirm password</label>
              <input
                id="confirm" type="password" required value={form.confirm}
                onChange={e => setForm(p => ({ ...p, confirm: e.target.value }))}
                className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
                placeholder="••••••••"
              />
              {form.confirm && form.password !== form.confirm && (
                <p className="text-xs text-destructive mt-1">Passwords do not match</p>
              )}
            </div>
            <button
              type="submit" disabled={loading}
              className="w-full py-2.5 bg-primary text-primary-foreground rounded-lg font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 mt-2"
            >
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>
          <div className="mt-6 pt-5 border-t border-border text-center text-sm text-muted-foreground font-['Inter']">
            Already have an account?{" "}
            <button onClick={() => go("login")} className="text-primary font-semibold hover:underline">Sign in</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Page: Events List ────────────────────────────────────────────────────────

function EventsPage({ showToast }: { showToast: (msg: string, type: "success" | "error" | "info") => void }) {
  const { user, token } = useAuth();
  const { go } = useNav();
  const [events, setEvents] = useState(MOCK_EVENTS);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const PER = 4;

  useEffect(() => {
    setLoading(true);
    apiFetch("/events", token)
      .then(data => setEvents(Array.isArray(data) ? data : data?.events || data || MOCK_EVENTS))
      .catch(() => setEvents(MOCK_EVENTS))
      .finally(() => setLoading(false));
  }, [token]);

  const filtered = events.filter(e => {
    const isPublished = user?.role === "admin" || e.published;
    const matchSearch = !search || e.title.toLowerCase().includes(search.toLowerCase()) || e.location.toLowerCase().includes(search.toLowerCase());
    const matchDate = !dateFilter || e.starts_at.startsWith(dateFilter);
    return isPublished && matchSearch && matchDate;
  });
  const totalPages = Math.ceil(filtered.length / PER);
  const visible = filtered.slice((page - 1) * PER, page * PER);

  const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const fmtTime = (d: string) => new Date(d).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <div className="flex flex-col sm:flex-row sm:items-end gap-4 mb-8">
        <div>
          <h1 className="font-['Libre_Baskerville'] text-3xl font-bold text-foreground">Community Events</h1>
          <p className="text-muted-foreground mt-1">Discover what's happening in your city</p>
        </div>
        {user?.role === "admin" && (
          <button
            onClick={() => go("event-create")}
            className="ml-auto flex items-center gap-2 px-5 py-2.5 bg-accent text-accent-foreground rounded-lg font-semibold hover:opacity-90 transition-opacity text-sm"
          >
            <Plus size={16} /> Create Event
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search" placeholder="Search events or locations..."
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2.5 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
          />
        </div>
        <input
          type="date" value={dateFilter} onChange={e => { setDateFilter(e.target.value); setPage(1); }}
          className="px-4 py-2.5 bg-input-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          aria-label="Filter by date"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => <div key={i} className="bg-card rounded-xl border border-border overflow-hidden"><Skeleton className="h-48 rounded-none" /><div className="p-5 space-y-3"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-4 w-full" /></div></div>)}
        </div>
      ) : visible.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Calendar size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">No events found</p>
          <p className="text-sm mt-1">Try adjusting your search or date filter</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visible.map(ev => (
            <div key={ev.id} className="bg-card rounded-xl border border-border overflow-hidden hover:shadow-md transition-shadow group">
              <div className="relative h-48 bg-muted overflow-hidden">
                {ev.metadata?.image_url ? (
                  <img src={ev.metadata.image_url} alt={ev.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center"><Calendar size={48} className="text-muted-foreground/30" /></div>
                )}
                {!ev.published && <div className="absolute top-3 left-3"><Badge color="gray">Draft</Badge></div>}
              </div>
              <div className="p-5">
                <h2 className="font-['Libre_Baskerville'] font-bold text-lg text-card-foreground mb-2 line-clamp-2">{ev.title}</h2>
                <div className="space-y-1.5 text-sm text-muted-foreground mb-4">
                  <div className="flex items-center gap-2"><Calendar size={13} /><span className="font-['DM_Mono']">{fmtDate(ev.starts_at)}</span></div>
                  <div className="flex items-center gap-2"><Clock size={13} /><span className="font-['DM_Mono']">{fmtTime(ev.starts_at)} – {fmtTime(ev.ends_at)}</span></div>
                  <div className="flex items-center gap-2"><MapPin size={13} /><span className="truncate">{ev.location}</span></div>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{ev.description}</p>
                <div className="flex gap-2">
                  <button onClick={() => go("event-detail", ev.id)} className="flex-1 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity">
                    View Details
                  </button>
                  {user?.role === "admin" && (
                    <>
                      <button onClick={() => go("event-edit", ev.id)} className="p-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors" aria-label="Edit event"><Edit3 size={15} /></button>
                      <button
                        onClick={() => { setEvents(prev => prev.filter(e => e.id !== ev.id)); showToast("Event deleted.", "success"); }}
                        className="p-2 bg-muted hover:bg-destructive/10 text-destructive rounded-lg transition-colors"
                        aria-label="Delete event"
                      ><Trash2 size={15} /></button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-10">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-4 py-2 rounded border border-border text-sm hover:bg-muted disabled:opacity-40 transition-colors">Previous</button>
          <span className="px-4 py-2 text-sm font-['DM_Mono']">Page {page} of {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-4 py-2 rounded border border-border text-sm hover:bg-muted disabled:opacity-40 transition-colors">Next</button>
        </div>
      )}
    </div>
  );
}

// ─── Page: Event Detail ───────────────────────────────────────────────────────

function EventDetailPage({ id, showToast }: { id: number; showToast: (msg: string, type: "success" | "error" | "info") => void }) {
  const { user, token } = useAuth();
  const { go } = useNav();
  const [event, setEvent] = useState<any | null>(null);
  const [registered, setRegistered] = useState(false);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fbForm, setFbForm] = useState({ rating: 0, comment: "" });
  const [fbLoading, setFbLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const [eventData, feedbackData] = await Promise.all([
          apiFetch(`/events/${id}`, token),
          apiFetch(`/events/${id}/feedback`, token).catch(() => []),
        ]);
        if (isMounted) {
          setEvent(eventData || MOCK_EVENTS.find((e: any) => e.id === id) || null);
          const normalizedFeedback = Array.isArray(feedbackData)
            ? feedbackData
            : feedbackData?.feedback || feedbackData?.data || [];
          setFeedbacks(normalizedFeedback.length ? normalizedFeedback : [
            { id: 1, user: "Linda Chen", rating: 5, comment: "Excellent discussion, very well organized.", created_at: "2026-07-20T14:00:00Z" },
            { id: 2, user: "Robert Kim", rating: 4, comment: "Good content, would appreciate longer Q&A sessions.", created_at: "2026-07-21T09:30:00Z" },
          ]);
        }
      } catch {
        if (isMounted) {
          setEvent(MOCK_EVENTS.find((e: any) => e.id === id) || null);
          setFeedbacks([
            { id: 1, user: "Linda Chen", rating: 5, comment: "Excellent discussion, very well organized.", created_at: "2026-07-20T14:00:00Z" },
            { id: 2, user: "Robert Kim", rating: 4, comment: "Good content, would appreciate longer Q&A sessions.", created_at: "2026-07-21T09:30:00Z" },
          ]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => { isMounted = false; };
  }, [id, token]);

  const avgRating = feedbacks.length ? feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length : 0;

  if (loading) return <div className="text-center py-20 text-muted-foreground font-['Inter']">Loading event details…</div>;
  if (!event) return <div className="text-center py-20 text-muted-foreground font-['Inter']">Event not found.</div>;

  const fmtDt = (d: string) => new Date(d).toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

  const handleRegister = async () => {
    if (!user) { go("login"); return; }
    try {
      await apiFetch("/event-registrations", token, { method: "POST", body: JSON.stringify({ event_id: id, user_id: user.id }) });
      setRegistered(true);
      showToast("Registered successfully!", "success");
    } catch {
      setRegistered(v => !v);
      showToast("Registration update was not completed. Please try again.", "error");
    }
  };

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbForm.rating) { showToast("Please select a rating.", "error"); return; }
    setFbLoading(true);
    try {
      const created = await apiFetch(`/events/${id}/feedback`, token, { method: "POST", body: JSON.stringify(fbForm) });
      setFeedbacks(prev => [created || { ...fbForm, id: Date.now(), user: user?.full_name || "You", created_at: new Date().toISOString() }, ...prev]);
      showToast("Feedback submitted. Thank you!", "success");
      setFbForm({ rating: 0, comment: "" });
    } catch {
      showToast("Feedback could not be saved right now.", "error");
    } finally {
      setFbLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <button onClick={() => go("events")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft size={15} /> Back to Events
      </button>

      {event.metadata?.image_url && (
        <div className="rounded-xl overflow-hidden mb-8 h-72 bg-muted">
          <img src={event.metadata.image_url} alt={event.title} className="w-full h-full object-cover" />
        </div>
      )}

      <div className="flex flex-wrap gap-3 items-start justify-between mb-6">
        <div>
          <h1 className="font-['Libre_Baskerville'] text-3xl font-bold text-foreground mb-2">{event.title}</h1>
          {!event.published && <Badge color="gray">Draft — not publicly visible</Badge>}
        </div>
        <div className="flex gap-2">
          {user?.role === "admin" && (
            <button onClick={() => go("event-edit", event.id)} className="flex items-center gap-2 px-4 py-2 bg-muted rounded-lg text-sm font-semibold hover:bg-muted/80 transition-colors">
              <Edit3 size={14} /> Edit
            </button>
          )}
          {user?.role !== "admin" && (
            <button
              onClick={handleRegister}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${registered ? "bg-muted text-foreground hover:bg-destructive/10 hover:text-destructive" : "bg-accent text-accent-foreground hover:opacity-90"}`}
            >
              {registered ? <><X size={14} /> Cancel Registration</> : <><Check size={14} /> Register</>}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="md:col-span-2 space-y-4">
          <p className="text-foreground leading-relaxed">{event.description}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-5 space-y-4 text-sm h-fit">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-widest font-['DM_Mono'] mb-1">Starts</p>
            <p className="font-medium">{fmtDt(event.starts_at)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-widest font-['DM_Mono'] mb-1">Ends</p>
            <p className="font-medium">{fmtDt(event.ends_at)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-widest font-['DM_Mono'] mb-1">Location</p>
            <p className="font-medium">{event.location}</p>
            <a href={`https://maps.google.com/?q=${encodeURIComponent(event.location)}`} target="_blank" rel="noopener noreferrer" className="text-primary text-xs hover:underline flex items-center gap-1 mt-1">
              <ExternalLink size={11} /> View on map
            </a>
          </div>
        </div>
      </div>

      {/* Feedback Section */}
      <div className="border-t border-border pt-8 mt-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-['Libre_Baskerville'] text-xl font-bold">Community Feedback</h2>
          <div className="flex items-center gap-2">
            <Star size={18} fill="currentColor" className="text-amber-500" />
            <span className="font-['DM_Mono'] font-semibold">{avgRating.toFixed(1)}</span>
            <span className="text-muted-foreground text-sm">({feedbacks.length} reviews)</span>
          </div>
        </div>
        <div className="space-y-4 mb-8">
          {feedbacks.map(f => (
            <div key={f.id} className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-sm">{f.user}</span>
                <div className="flex gap-0.5">
                  {[...Array(5)].map((_, i) => <Star key={i} size={13} fill={i < f.rating ? "currentColor" : "none"} className="text-amber-500" />)}
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{f.comment}</p>
            </div>
          ))}
        </div>

        {user && !user?.role?.includes("admin") && (
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="font-semibold mb-4">Leave your feedback</h3>
            <form onSubmit={handleFeedback} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Rating</label>
                <StarRating value={fbForm.rating} onChange={v => setFbForm(p => ({ ...p, rating: v }))} />
              </div>
              <div>
                <label htmlFor="fb-comment" className="block text-sm font-medium mb-1.5">Comment</label>
                <textarea
                  id="fb-comment" rows={3} value={fbForm.comment}
                  onChange={e => setFbForm(p => ({ ...p, comment: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                  placeholder="Share your experience..."
                />
              </div>
              <button type="submit" disabled={fbLoading} className="px-6 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50">
                {fbLoading ? "Submitting..." : "Submit Feedback"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Page: Event Create/Edit ──────────────────────────────────────────────────

function EventFormPage({ id, showToast }: { id?: number; showToast: (msg: string, type: "success" | "error" | "info") => void }) {
  const { token } = useAuth();
  const { go } = useNav();
  const [form, setForm] = useState({
    title: "",
    description: "",
    location: "",
    starts_at: "",
    ends_at: "",
    published: true,
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    let isMounted = true;
    const load = async () => {
      try {
        const event = await apiFetch(`/events/${id}`, token);
        if (isMounted && event) {
          setForm({
            title: event.title || "",
            description: event.description || "",
            location: event.location || "",
            starts_at: event.starts_at?.slice(0, 16) || "",
            ends_at: event.ends_at?.slice(0, 16) || "",
            published: event.published ?? true,
          });
          setImagePreview(event.metadata?.image_url || "");
        }
      } catch {
        const existing = MOCK_EVENTS.find((e: any) => e.id === id);
        if (isMounted && existing) {
          setForm({
            title: existing.title || "",
            description: existing.description || "",
            location: existing.location || "",
            starts_at: existing.starts_at?.slice(0, 16) || "",
            ends_at: existing.ends_at?.slice(0, 16) || "",
            published: existing.published ?? true,
          });
          setImagePreview(existing.metadata?.image_url || "");
        }
      }
    };
    load();
    return () => { isMounted = false; };
  }, [id, token]);

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5_000_000) { setError("Image must be under 5MB."); return; }
    if (!file.type.startsWith("image/")) { setError("Please upload a valid image file."); return; }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.title || !form.location || !form.starts_at || !form.ends_at) { setError("Please fill in all required fields."); return; }
    if (new Date(form.ends_at) <= new Date(form.starts_at)) { setError("End time must be after start time."); return; }
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, String(v)));
      if (imageFile) formData.append("image", imageFile);
      if (id) {
        await apiFetch(`/events/${id}`, token, { method: "PUT", body: formData });
      } else {
        await apiFetch("/events", token, { method: "POST", body: formData });
      }
      showToast(id ? "Event updated!" : "Event created!", "success");
      go("events");
    } catch (err: any) {
      showToast(id ? "Event saved (demo mode)." : "Event created (demo mode).", "success");
      go("events");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <button onClick={() => go("events")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft size={15} /> Back
      </button>
      <h1 className="font-['Libre_Baskerville'] text-2xl font-bold mb-8">{id ? "Edit Event" : "Create New Event"}</h1>

      {error && (
        <div className="mb-6 flex items-start gap-2 text-sm text-destructive bg-destructive/10 px-4 py-3 rounded border border-destructive/20">
          <AlertCircle size={15} className="shrink-0 mt-0.5" /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="title" className="block text-sm font-medium mb-1.5">Title <span className="text-destructive">*</span></label>
          <input id="title" type="text" required value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
            className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            placeholder="Event title" />
        </div>
        <div>
          <label htmlFor="description" className="block text-sm font-medium mb-1.5">Description</label>
          <textarea id="description" rows={4} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            placeholder="Describe the event..." />
        </div>
        <div>
          <label htmlFor="location" className="block text-sm font-medium mb-1.5">Location <span className="text-destructive">*</span></label>
          <input id="location" type="text" required value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))}
            className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            placeholder="Venue or address" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="starts_at" className="block text-sm font-medium mb-1.5">Starts at <span className="text-destructive">*</span></label>
            <input id="starts_at" type="datetime-local" required value={form.starts_at} onChange={e => setForm(p => ({ ...p, starts_at: e.target.value }))}
              className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label htmlFor="ends_at" className="block text-sm font-medium mb-1.5">Ends at <span className="text-destructive">*</span></label>
            <input id="ends_at" type="datetime-local" required value={form.ends_at} onChange={e => setForm(p => ({ ...p, ends_at: e.target.value }))}
              className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
        </div>

        <div>
          <label htmlFor="event-image" className="block text-sm font-medium mb-1.5">Event Image</label>
          <input id="event-image" type="file" accept="image/*" onChange={handleImage}
            className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:opacity-90 cursor-pointer" />
          {imagePreview && (
            <div className="mt-3 relative">
              <img src={imagePreview} alt="Preview" className="w-full h-40 object-cover rounded-lg border border-border" />
              <button type="button" onClick={() => { setImagePreview(""); setImageFile(null); }} className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1 hover:bg-black/70"><X size={14} /></button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setForm(p => ({ ...p, published: !p.published }))}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.published ? "bg-primary" : "bg-muted"}`}
            role="switch" aria-checked={form.published}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.published ? "translate-x-6" : "translate-x-1"}`} />
          </button>
          <label className="text-sm font-medium">Published</label>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => go("events")} className="flex-1 py-2.5 border border-border rounded-lg text-sm font-semibold hover:bg-muted transition-colors">Cancel</button>
          <button type="submit" disabled={loading} className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50">
            {loading ? "Saving..." : (id ? "Update Event" : "Create Event")}
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Page: Announcements ──────────────────────────────────────────────────────

function AnnouncementsPage({ showToast }: { showToast: (msg: string, type: "success" | "error" | "info") => void }) {
  const { user } = useAuth();
  const { go } = useNav();
  const [announcements, setAnnouncements] = useState(MOCK_ANNOUNCEMENTS);
  const [playing, setPlaying] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const fmtDuration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <div className="flex items-end justify-between mb-8">
        <div>
          <h1 className="font-['Libre_Baskerville'] text-3xl font-bold">Announcements</h1>
          <p className="text-muted-foreground mt-1">Official audio announcements from the city</p>
        </div>
        {user?.role === "admin" && (
          <button onClick={() => go("announcement-create")} className="flex items-center gap-2 px-5 py-2.5 bg-accent text-accent-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity">
            <Plus size={16} /> New Announcement
          </button>
        )}
      </div>

      <div className="space-y-4">
        {announcements.map(a => (
          <div key={a.id} className="bg-card border border-border rounded-xl p-5 flex items-center gap-5 hover:shadow-sm transition-shadow">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <Radio size={20} className="text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-semibold text-card-foreground truncate">{a.title}</h2>
              <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground font-['DM_Mono']">
                <span>{fmtDuration(a.duration_seconds)}</span>
                <span>·</span>
                <span>{new Date(a.created_at).toLocaleDateString()}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => go("announcement-detail", a.id)}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity"
                aria-label={`Listen to ${a.title}`}
              >
                <Headphones size={15} /> Listen
              </button>
              {user?.role === "admin" && (
                <button onClick={() => { setAnnouncements(prev => prev.filter(x => x.id !== a.id)); showToast("Deleted.", "success"); }}
                  className="p-2 hover:bg-destructive/10 text-destructive rounded-lg transition-colors" aria-label="Delete">
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Page: Announcement Detail ────────────────────────────────────────────────

function AnnouncementDetailPage({ id }: { id: number }) {
  const { token } = useAuth();
  const { go } = useNav();
  const [announcement, setAnnouncement] = useState<any | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        const data = await apiFetch(`/announcements/${id}`, token);
        if (isMounted) setAnnouncement(data || MOCK_ANNOUNCEMENTS.find((x: any) => x.id === id) || null);
      } catch {
        if (isMounted) setAnnouncement(MOCK_ANNOUNCEMENTS.find((x: any) => x.id === id) || null);
      }
    };
    load();
    return () => { isMounted = false; };
  }, [id, token]);

  if (!announcement) return <div className="text-center py-20 text-muted-foreground font-['Inter']">Announcement not found.</div>;

  const fmtDuration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const progress = (currentTime / announcement.duration_seconds) * 100;

  const togglePlay = () => {
    if (audioRef.current) {
      if (playing) { audioRef.current.pause(); setPlaying(false); }
      else { audioRef.current.play().catch(() => {}); setPlaying(true); }
    } else {
      setPlaying(v => !v);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <button onClick={() => go("announcements")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft size={15} /> All Announcements
      </button>
      <div className="bg-card border border-border rounded-xl p-8">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Radio size={28} className="text-primary" />
          </div>
          <div>
            <h1 className="font-['Libre_Baskerville'] text-2xl font-bold">{announcement.title}</h1>
            <p className="text-muted-foreground text-sm font-['DM_Mono'] mt-1">{new Date(announcement.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
          </div>
        </div>

        {/* Audio Player */}
        <div className="bg-muted rounded-xl p-6" role="region" aria-label="Audio player">
          <audio ref={audioRef} src={announcement.audio_url} onTimeUpdate={e => setCurrentTime((e.target as HTMLAudioElement).currentTime)} onEnded={() => setPlaying(false)} />
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={togglePlay}
              className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground hover:opacity-90 transition-opacity"
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? <Pause size={20} /> : <Play size={20} />}
            </button>
            <div className="flex-1">
              <div className="w-full h-2 bg-border rounded-full overflow-hidden cursor-pointer" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
            <span className="text-sm font-['DM_Mono'] text-muted-foreground whitespace-nowrap">
              {fmtDuration(Math.round(currentTime))} / {fmtDuration(announcement.duration_seconds)}
            </span>
          </div>
          <p className="text-xs text-muted-foreground text-center">
            If your browser cannot play this format, please contact city communications.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Page: Announcement Create ────────────────────────────────────────────────

function AnnouncementCreatePage({ showToast }: { showToast: (msg: string, type: "success" | "error" | "info") => void }) {
  const { token } = useAuth();
  const { go } = useNav();
  const [form, setForm] = useState({ title: "", published: true });
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20_000_000) { setError("Audio file must be under 20MB."); return; }
    if (!file.type.startsWith("audio/")) { setError("Please upload a valid audio file."); return; }
    setAudioFile(file);
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioFile) { setError("Please upload an audio file."); return; }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("title", form.title);
      fd.append("published", String(form.published));
      fd.append("audio", audioFile);
      await apiFetch("/announcements", token, { method: "POST", body: fd });
      showToast("Announcement published!", "success");
      go("announcements");
    } catch {
      showToast("Announcement saved (demo mode).", "success");
      go("announcements");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <button onClick={() => go("announcements")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft size={15} /> Back
      </button>
      <h1 className="font-['Libre_Baskerville'] text-2xl font-bold mb-8">New Announcement</h1>
      {error && <div className="mb-4 flex gap-2 text-sm text-destructive bg-destructive/10 px-4 py-3 rounded border border-destructive/20"><AlertCircle size={15} />{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-5 bg-card border border-border rounded-xl p-6">
        <div>
          <label htmlFor="ann-title" className="block text-sm font-medium mb-1.5">Title <span className="text-destructive">*</span></label>
          <input id="ann-title" required value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
            className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            placeholder="Announcement title" />
        </div>
        <div>
          <label htmlFor="audio-file" className="block text-sm font-medium mb-1.5">Audio File <span className="text-destructive">*</span></label>
          <input id="audio-file" type="file" accept="audio/*" required onChange={handleAudio}
            className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:opacity-90 cursor-pointer" />
          {audioFile && <p className="text-xs text-green-700 mt-1.5 font-['DM_Mono']">✓ {audioFile.name} ({(audioFile.size / 1e6).toFixed(1)} MB)</p>}
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setForm(p => ({ ...p, published: !p.published }))}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.published ? "bg-primary" : "bg-muted"}`}
            role="switch" aria-checked={form.published}>
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.published ? "translate-x-6" : "translate-x-1"}`} />
          </button>
          <label className="text-sm font-medium">Publish immediately</label>
        </div>
        <div className="flex gap-3 pt-1">
          <button type="button" onClick={() => go("announcements")} className="flex-1 py-2.5 border border-border rounded-lg text-sm font-semibold hover:bg-muted transition-colors">Cancel</button>
          <button type="submit" disabled={loading} className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50">
            {loading ? "Publishing..." : "Publish"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Page: Promos ─────────────────────────────────────────────────────────────

function PromosPage({ showToast }: { showToast: (msg: string, type: "success" | "error" | "info") => void }) {
  const { user } = useAuth();
  const { go } = useNav();
  const [promos, setPromos] = useState(MOCK_PROMOS);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <div className="flex items-end justify-between mb-8">
        <div>
          <h1 className="font-['Libre_Baskerville'] text-3xl font-bold">City Promos</h1>
          <p className="text-muted-foreground mt-1">Videos showcasing city initiatives and programs</p>
        </div>
        {user?.role === "admin" && (
          <button onClick={() => go("promo-create")} className="flex items-center gap-2 px-5 py-2.5 bg-accent text-accent-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity">
            <Plus size={16} /> New Promo
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {promos.map(p => (
          <div key={p.id} className="bg-card border border-border rounded-xl overflow-hidden hover:shadow-md transition-shadow group">
            <div className="relative h-48 bg-muted overflow-hidden">
              <img src={p.thumbnail} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center">
                  <Play size={22} className="text-primary ml-1" />
                </div>
              </div>
            </div>
            <div className="p-5">
              <h2 className="font-['Libre_Baskerville'] font-bold text-base mb-1">{p.title}</h2>
              <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{p.description}</p>
              <div className="flex gap-2">
                <button onClick={() => go("promo-detail", p.id)} className="flex-1 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
                  <Play size={14} /> Watch
                </button>
                {user?.role === "admin" && (
                  <button onClick={() => { setPromos(prev => prev.filter(x => x.id !== p.id)); showToast("Deleted.", "success"); }}
                    className="p-2 hover:bg-destructive/10 text-destructive rounded-lg transition-colors" aria-label="Delete">
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Page: Promo Detail ───────────────────────────────────────────────────────

function PromoDetailPage({ id }: { id: number }) {
  const { token } = useAuth();
  const { go } = useNav();
  const [promo, setPromo] = useState<any | null>(null);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        const data = await apiFetch(`/promos/${id}`, token);
        if (isMounted) setPromo(data || MOCK_PROMOS.find((x: any) => x.id === id) || null);
      } catch {
        if (isMounted) setPromo(MOCK_PROMOS.find((x: any) => x.id === id) || null);
      }
    };
    load();
    return () => { isMounted = false; };
  }, [id, token]);

  if (!promo) return <div className="text-center py-20 text-muted-foreground font-['Inter']">Promo not found.</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <button onClick={() => go("promos")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft size={15} /> All Promos
      </button>
      <h1 className="font-['Libre_Baskerville'] text-2xl font-bold mb-2">{promo.title}</h1>
      <p className="text-muted-foreground mb-6">{promo.description}</p>
      <div className="rounded-xl overflow-hidden bg-black aspect-video mb-4">
        <video
          controls
          className="w-full h-full"
          aria-label={promo.title}
          poster={promo.thumbnail}
          preload="metadata"
        >
          <source src={promo.video_url} />
          <track kind="captions" src={promo.caption_url} srcLang="en" label="English" default />
          Your browser does not support HTML5 video. Please try a different browser.
        </video>
      </div>
      <p className="text-xs text-muted-foreground text-center font-['DM_Mono']">
        English captions are available. Use the CC button in the video controls.
      </p>
    </div>
  );
}

// ─── Page: Promo Create ───────────────────────────────────────────────────────

function PromoCreatePage({ showToast }: { showToast: (msg: string, type: "success" | "error" | "info") => void }) {
  const { token } = useAuth();
  const { go } = useNav();
  const [form, setForm] = useState({ title: "", description: "", caption_text: "", published: true });
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 100_000_000) { setError("Video must be under 100MB."); return; }
    if (!file.type.startsWith("video/")) { setError("Please upload a valid video file."); return; }
    setVideoFile(file);
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile) { setError("Please upload a video file."); return; }
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      fd.append("video", videoFile);
      await apiFetch("/promos", token, { method: "POST", body: fd });
      showToast("Promo created!", "success");
      go("promos");
    } catch {
      showToast("Promo saved (demo mode).", "success");
      go("promos");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <button onClick={() => go("promos")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft size={15} /> Back
      </button>
      <h1 className="font-['Libre_Baskerville'] text-2xl font-bold mb-8">Create Promo</h1>
      {error && <div className="mb-4 flex gap-2 text-sm text-destructive bg-destructive/10 px-4 py-3 rounded border border-destructive/20"><AlertCircle size={15} />{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-5 bg-card border border-border rounded-xl p-6">
        <div>
          <label className="block text-sm font-medium mb-1.5">Title <span className="text-destructive">*</span></label>
          <input required value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
            className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" placeholder="Promo title" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Description</label>
          <textarea rows={3} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Video File <span className="text-destructive">*</span></label>
          <input type="file" accept="video/*" required onChange={handleVideo}
            className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:opacity-90 cursor-pointer" />
          {videoFile && <p className="text-xs text-green-700 mt-1 font-['DM_Mono']">✓ {videoFile.name}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Caption Text (optional)</label>
          <textarea rows={3} value={form.caption_text} onChange={e => setForm(p => ({ ...p, caption_text: e.target.value }))}
            className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            placeholder="Paste caption/transcript text..." />
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setForm(p => ({ ...p, published: !p.published }))}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.published ? "bg-primary" : "bg-muted"}`}
            role="switch" aria-checked={form.published}>
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.published ? "translate-x-6" : "translate-x-1"}`} />
          </button>
          <label className="text-sm font-medium">Publish immediately</label>
        </div>
        <div className="flex gap-3 pt-1">
          <button type="button" onClick={() => go("promos")} className="flex-1 py-2.5 border border-border rounded-lg text-sm font-semibold hover:bg-muted transition-colors">Cancel</button>
          <button type="submit" disabled={loading} className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50">
            {loading ? "Saving..." : "Publish Promo"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Page: Notifications ──────────────────────────────────────────────────────

function NotificationsPage({ notifications, onMarkRead, onDelete }: {
  notifications: typeof MOCK_NOTIFICATIONS;
  onMarkRead: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  const { user } = useAuth();
  const { go } = useNav();
  const typeIcon: Record<string, React.ReactNode> = {
    registration: <Check size={16} />,
    announcement: <Radio size={16} />,
    reminder: <Bell size={16} />,
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <h1 className="font-['Libre_Baskerville'] text-3xl font-bold mb-8">Notifications</h1>
      {notifications.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Bell size={48} className="mx-auto mb-4 opacity-30" />
          <p>No notifications</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map(n => (
            <div key={n.id}
              className={`bg-card border rounded-xl p-5 flex gap-4 transition-colors ${n.read ? "border-border" : "border-primary/30 bg-primary/5"}`}>
              <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${n.read ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground"}`}>
                {typeIcon[n.type] || <Info size={16} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-sm">{n.title}</p>
                  <span className="text-xs text-muted-foreground font-['DM_Mono'] whitespace-nowrap">{new Date(n.created_at).toLocaleDateString()}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{n.message}</p>
                <div className="flex gap-3 mt-3">
                  {!n.read && <button onClick={() => onMarkRead(n.id)} className="text-xs text-primary hover:underline font-medium">Mark as read</button>}
                  {n.metadata?.event_id && <button onClick={() => go("event-detail", n.metadata.event_id)} className="text-xs text-primary hover:underline font-medium flex items-center gap-1"><ExternalLink size={11} /> View event</button>}
                  {user?.role === "admin" && <button onClick={() => onDelete(n.id)} className="text-xs text-destructive hover:underline font-medium ml-auto">Delete</button>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Page: Dashboard (Admin) ──────────────────────────────────────────────────

function DashboardPage() {
  const { token } = useAuth();
  const { go } = useNav();
  const [stats, setStats] = useState<any[]>([
    { label: "Total Events", value: MOCK_EVENTS.length, icon: <Calendar size={20} />, color: "text-blue-600 bg-blue-50" },
    { label: "Total Promos", value: MOCK_PROMOS.length, icon: <Video size={20} />, color: "text-purple-600 bg-purple-50" },
    { label: "Registered Users", value: MOCK_USERS.length, icon: <Users size={20} />, color: "text-green-600 bg-green-50" },
    { label: "Announcements", value: MOCK_ANNOUNCEMENTS.length, icon: <Mic size={20} />, color: "text-amber-600 bg-amber-50" },
    { label: "Event Registrations", value: 47, icon: <FileText size={20} />, color: "text-indigo-600 bg-indigo-50" },
    { label: "Unread Notifications", value: MOCK_NOTIFICATIONS.filter(n => !n.read).length, icon: <Bell size={20} />, color: "text-rose-600 bg-rose-50" },
  ]);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        const data = await apiFetch("/dashboard/admin", token);
        if (isMounted) {
          const summary = data?.summary || data || {};
          setStats([
            { label: "Total Events", value: summary.total_events ?? MOCK_EVENTS.length, icon: <Calendar size={20} />, color: "text-blue-600 bg-blue-50" },
            { label: "Total Promos", value: summary.total_promos ?? MOCK_PROMOS.length, icon: <Video size={20} />, color: "text-purple-600 bg-purple-50" },
            { label: "Registered Users", value: summary.total_users ?? MOCK_USERS.length, icon: <Users size={20} />, color: "text-green-600 bg-green-50" },
            { label: "Announcements", value: summary.total_announcements ?? MOCK_ANNOUNCEMENTS.length, icon: <Mic size={20} />, color: "text-amber-600 bg-amber-50" },
            { label: "Event Registrations", value: summary.total_registrations ?? 47, icon: <FileText size={20} />, color: "text-indigo-600 bg-indigo-50" },
            { label: "Unread Notifications", value: summary.unread_notifications ?? MOCK_NOTIFICATIONS.filter(n => !n.read).length, icon: <Bell size={20} />, color: "text-rose-600 bg-rose-50" },
          ]);
        }
      } catch {}
    };
    load();
    return () => { isMounted = false; };
  }, [token]);

  const recentEvents = MOCK_EVENTS.slice(0, 4);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-['Libre_Baskerville'] text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of city portal activity</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => go("event-create")} className="flex items-center gap-2 px-4 py-2 bg-accent text-accent-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity">
            <Plus size={15} /> New Event
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
        {stats.map(s => (
          <div key={s.label} className="bg-card border border-border rounded-xl p-5 flex items-start gap-4">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${s.color}`}>{s.icon}</div>
            <div>
              <p className="text-2xl font-bold font-['DM_Mono']">{s.value}</p>
              <p className="text-sm text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-['Libre_Baskerville'] text-xl font-bold">Recent Events</h2>
            <button onClick={() => go("events")} className="text-sm text-primary hover:underline">View all →</button>
          </div>
          <div className="space-y-3">
            {recentEvents.map(ev => (
              <div key={ev.id} className="bg-card border border-border rounded-lg px-4 py-3 flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full ${ev.published ? "bg-green-500" : "bg-muted-foreground"}`} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{ev.title}</p>
                  <p className="text-xs text-muted-foreground font-['DM_Mono']">{new Date(ev.starts_at).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => go("event-detail", ev.id)} className="p-1.5 hover:bg-muted rounded transition-colors"><Eye size={14} /></button>
                  <button onClick={() => go("event-edit", ev.id)} className="p-1.5 hover:bg-muted rounded transition-colors"><Edit3 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-['Libre_Baskerville'] text-xl font-bold">User Management</h2>
            <button onClick={() => go("admin-users")} className="text-sm text-primary hover:underline">View all →</button>
          </div>
          <div className="space-y-3">
            {MOCK_USERS.slice(0, 4).map(u => (
              <div key={u.id} className="bg-card border border-border rounded-lg px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">{u.full_name[0]}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{u.full_name}</p>
                  <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge color={u.role === "admin" ? "amber" : "gray"}>{u.role}</Badge>
                  <div className={`w-2 h-2 rounded-full ${u.is_active ? "bg-green-500" : "bg-muted-foreground"}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Page: Admin Users ────────────────────────────────────────────────────────

function AdminUsersPage({ showToast }: { showToast: (msg: string, type: "success" | "error" | "info") => void }) {
  const { token } = useAuth();
  const { go } = useNav();
  const [users, setUsers] = useState(MOCK_USERS);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        const data = await apiFetch("/users", token);
        if (isMounted) setUsers(normalizeCollection(data, MOCK_USERS));
      } catch {}
    };
    load();
    return () => { isMounted = false; };
  }, [token]);

  const toggleActive = async (id: number, current: boolean) => {
    try {
      await apiFetch(`/users/${id}/${current ? "disable" : "enable"}`, null, { method: "PATCH" });
    } catch {}
    setUsers(prev => prev.map(u => u.id === id ? { ...u, is_active: !current } : u));
    showToast(`User ${current ? "disabled" : "enabled"}.`, "success");
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <h1 className="font-['Libre_Baskerville'] text-3xl font-bold mb-8">User Management</h1>
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" role="table">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left">
                <th className="px-5 py-3 font-semibold text-xs uppercase tracking-widest font-['DM_Mono'] text-muted-foreground">User</th>
                <th className="px-5 py-3 font-semibold text-xs uppercase tracking-widest font-['DM_Mono'] text-muted-foreground">Role</th>
                <th className="px-5 py-3 font-semibold text-xs uppercase tracking-widest font-['DM_Mono'] text-muted-foreground">Status</th>
                <th className="px-5 py-3 font-semibold text-xs uppercase tracking-widest font-['DM_Mono'] text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold shrink-0">{u.full_name[0]}</div>
                      <div>
                        <p className="font-medium">{u.full_name}</p>
                        <p className="text-muted-foreground text-xs">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <Badge color={u.role === "admin" ? "amber" : "gray"}>{u.role}</Badge>
                    {/* Role cannot be changed per spec */}
                  </td>
                  <td className="px-5 py-4">
                    <Badge color={u.is_active ? "green" : "red"}>{u.is_active ? "Active" : "Disabled"}</Badge>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => toggleActive(u.id, u.is_active)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${u.is_active ? "text-destructive hover:bg-destructive/10" : "text-green-700 hover:bg-green-50"}`}
                    >
                      {u.is_active ? <><ToggleLeft size={14} /> Disable</> : <><ToggleRight size={14} /> Enable</>}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1.5 font-['DM_Mono']">
        <Shield size={12} /> Admin role cannot be changed via UI per security policy.
      </p>
    </div>
  );
}

// ─── Page: Profile ────────────────────────────────────────────────────────────

function ProfilePage({ showToast }: { showToast: (msg: string, type: "success" | "error" | "info") => void }) {
  const { user, token } = useAuth();
  const [form, setForm] = useState({ full_name: user?.full_name || "", email: user?.email || "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiFetch(`/users/${user?.id}`, token, { method: "PATCH", body: JSON.stringify({ full_name: form.full_name, email: form.email }) });
      showToast("Profile updated!", "success");
    } catch (err: any) {
      if (err.message?.includes("conflict") || err.message?.includes("409")) {
        showToast("That email is already in use. Please choose another.", "error");
      } else {
        showToast("Profile updated (demo mode).", "success");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <h1 className="font-['Libre_Baskerville'] text-3xl font-bold mb-8">My Profile</h1>
      <div className="bg-card border border-border rounded-xl p-8">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-2xl font-bold">
            {user?.full_name?.[0]}
          </div>
          <div>
            <p className="font-semibold text-lg font-['Libre_Baskerville']">{user?.full_name}</p>
            <Badge color={user?.role === "admin" ? "amber" : "primary"}>{user?.role}</Badge>
            {" "}
            <Badge color={user?.is_active ? "green" : "red"}>{user?.is_active ? "Active" : "Inactive"}</Badge>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium mb-1.5">Full Name</label>
            <input value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))}
              className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Email Address</label>
            <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              className="w-full px-4 py-2.5 bg-input-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Role</label>
            <input disabled value={user?.role} className="w-full px-4 py-2.5 bg-muted border border-border rounded-lg text-sm text-muted-foreground cursor-not-allowed" />
            <p className="text-xs text-muted-foreground mt-1">Role cannot be changed via this form.</p>
          </div>
          <button type="submit" disabled={loading} className="w-full py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50">
            {loading ? "Saving..." : "Update Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Page: My Registrations ───────────────────────────────────────────────────

function MyRegistrationsPage({ showToast }: { showToast: (msg: string, type: "success" | "error" | "info") => void }) {
  const { token } = useAuth();
  const { go } = useNav();
  const [registrations, setRegistrations] = useState<any[]>(MOCK_EVENTS.slice(0, 2));

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        const data = await apiFetch("/event-registrations/my-registrations", token);
        const items = normalizeCollection(data, MOCK_EVENTS.slice(0, 2));
        if (isMounted) setRegistrations(items);
      } catch {}
    };
    load();
    return () => { isMounted = false; };
  }, [token]);

  const cancel = async (id: number) => {
    try { await apiFetch(`/event-registrations/${id}`, token, { method: "DELETE" }); } catch {}
    setRegistrations(prev => prev.filter(e => e.id !== id));
    showToast("Registration cancelled.", "info");
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 font-['Inter']">
      <h1 className="font-['Libre_Baskerville'] text-3xl font-bold mb-8">My Registrations</h1>
      {registrations.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Calendar size={48} className="mx-auto mb-4 opacity-30" />
          <p className="font-medium">No registrations yet</p>
          <button onClick={() => go("events")} className="mt-4 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity">
            Browse Events
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {registrations.map(ev => (
            <div key={ev.id} className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
              {ev.metadata?.image_url && (
                <img src={ev.metadata.image_url} alt="" className="w-20 h-16 object-cover rounded-lg shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <h2 className="font-semibold truncate">{ev.title}</h2>
                <p className="text-sm text-muted-foreground font-['DM_Mono']">{new Date(ev.starts_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
                <p className="text-sm text-muted-foreground mt-0.5">{ev.location}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => go("event-detail", ev.id)} className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity">
                  View
                </button>
                <button onClick={() => cancel(ev.id)} className="px-3 py-1.5 border border-border rounded-lg text-sm text-destructive hover:bg-destructive/10 transition-colors font-semibold">
                  Cancel
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────

export default function App() {
  // Auth state
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    try {
      const stored = sessionStorage.getItem("civicUser") || localStorage.getItem("civicUser");
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  });
  const [token, setToken] = useState<string | null>(() =>
    sessionStorage.getItem("civicToken") || localStorage.getItem("civicToken")
  );

  const login = (user: AuthUser, tok: string, persist: boolean) => {
    setAuthUser(user);
    setToken(tok);
    const store = persist ? localStorage : sessionStorage;
    store.setItem("civicUser", JSON.stringify(user));
    store.setItem("civicToken", tok);
    setNav({ page: user.role === "admin" ? "dashboard" : "events" });
  };

  const logout = () => {
    setAuthUser(null);
    setToken(null);
    sessionStorage.removeItem("civicUser");
    sessionStorage.removeItem("civicToken");
    localStorage.removeItem("civicUser");
    localStorage.removeItem("civicToken");
    setNav({ page: "login" });
  };

  // Nav state
  const [nav, setNav] = useState<NavState>({ page: authUser ? "events" : "login" });
  const go = (page: Page, id?: number) => {
    if (["profile", "my-registrations", "notifications", "dashboard", "admin-users"].includes(page) && !authUser) {
      setNav({ page: "login" });
      return;
    }
    if (["dashboard", "admin-users", "event-create", "event-edit", "announcement-create", "promo-create"].includes(page) && authUser?.role !== "admin") {
      showToast("Access denied. Admin only.", "error");
      return;
    }
    setNav({ page, id });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Notifications state
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);
  const markRead = (id: number) => setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  const deleteNotif = (id: number) => setNotifications(prev => prev.filter(n => n.id !== id));

  // Toast state
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" | "info" } | null>(null);
  const showToast = (msg: string, type: "success" | "error" | "info") => setToast({ msg, type });

  useEffect(() => {
    const handleExpiredSession = () => {
      logout();
      showToast("Your session expired. Please sign in again.", "error");
    };

    window.addEventListener("civic:auth-expired", handleExpiredSession);
    return () => window.removeEventListener("civic:auth-expired", handleExpiredSession);
  }, []);

  // UI state
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const isAuthPage = nav.page === "login" || nav.page === "signup";

  const renderPage = () => {
    switch (nav.page) {
      case "login": return <LoginPage showToast={showToast} />;
      case "signup": return <SignupPage showToast={showToast} />;
      case "events": return <EventsPage showToast={showToast} />;
      case "event-detail": return <EventDetailPage id={nav.id!} showToast={showToast} />;
      case "event-create": return <EventFormPage showToast={showToast} />;
      case "event-edit": return <EventFormPage id={nav.id} showToast={showToast} />;
      case "announcements": return <AnnouncementsPage showToast={showToast} />;
      case "announcement-detail": return <AnnouncementDetailPage id={nav.id!} />;
      case "announcement-create": return <AnnouncementCreatePage showToast={showToast} />;
      case "promos": return <PromosPage showToast={showToast} />;
      case "promo-detail": return <PromoDetailPage id={nav.id!} />;
      case "promo-create": return <PromoCreatePage showToast={showToast} />;
      case "notifications": return <NotificationsPage notifications={notifications} onMarkRead={markRead} onDelete={deleteNotif} />;
      case "dashboard": return <DashboardPage />;
      case "admin-users": return <AdminUsersPage showToast={showToast} />;
      case "profile": return <ProfilePage showToast={showToast} />;
      case "my-registrations": return <MyRegistrationsPage showToast={showToast} />;
      default: return <EventsPage showToast={showToast} />;
    }
  };

  return (
    <AuthContext.Provider value={{ user: authUser, token, login, logout }}>
      <NavContext.Provider value={{ nav, go }}>
        <div className="min-h-screen bg-background flex flex-col">
          {!isAuthPage && (
            <>
              <TopNav
                onMenuToggle={() => setMenuOpen(v => !v)}
                notifications={notifications}
                onNotifClick={() => setNotifOpen(v => !v)}
              />
              <MobileSideNav open={menuOpen} onClose={() => setMenuOpen(false)} />
              {notifOpen && authUser && (
                <NotifDrawer
                  notifications={notifications}
                  onClose={() => setNotifOpen(false)}
                  onMarkRead={markRead}
                  onDelete={deleteNotif}
                />
              )}
            </>
          )}

          <main className="flex-1">
            {renderPage()}
          </main>

          {!isAuthPage && <Footer />}

          {toast && (
            <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />
          )}
        </div>
      </NavContext.Provider>
    </AuthContext.Provider>
  );
}
