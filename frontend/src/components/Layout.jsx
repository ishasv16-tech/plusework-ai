import { Link, NavLink, Navigate, Outlet, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { useSocket } from "../context/SocketProvider";
import { useToast } from "./ui";

export function SystemBanner() {
  return (
    <div className="system-banner">
      <span>SystemBanner:</span> PulseWorks AI <span className="banner-divider">|</span> development
    </div>
  );
}

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-paper">
      <SystemBanner />
      <main className="flex min-h-[calc(100vh-28px)] items-center justify-center p-4">
        <Outlet />
      </main>
    </div>
  );
}

export function RoleRoute({ role }) {
  const { user } = useAuth();
  return user?.role === role ? <Outlet /> : <Navigate to="/tasks" replace />;
}

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = searchParams.get("search") || "";
  const toast = useToast();

  const handleSearch = (event) => {
    event.preventDefault();
    const query = searchTerm.trim();
    navigate(query ? `/tasks?search=${encodeURIComponent(query)}` : "/tasks");
  };

  const updateSearchTerm = (value) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value) nextParams.set("search", value);
    else nextParams.delete("search");
    setSearchParams(nextParams, { replace: true });
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      toast(`Could not log out: ${error.message}`, "error");
    }
  };

  return (
    <header className="app-topbar">
      <Link to="/tasks" className="app-brand">PulseWorks</Link>
      <form className="topbar-search-form" role="search" onSubmit={handleSearch}>
        <input
          type="search"
          aria-label="Search tasks"
          placeholder="Search tasks"
          className="topbar-search"
          value={searchTerm}
          onChange={(event) => updateSearchTerm(event.target.value)}
        />
        <button type="submit" className="topbar-search-button">Search</button>
      </form>
      <div className="topbar-actions">
        <Link to="/tasks/new" className="topbar-quick-action" aria-label="Create a task">
          <span aria-hidden="true" />
        </Link>
        <button
          className="topbar-avatar"
          title="Log out"
          onClick={handleLogout}
        >
          {user?.name?.[0]?.toUpperCase() || "U"}
        </button>
      </div>
    </header>
  );
}

function Sidebar() {
  const items = [
    ["/tasks", "Tasks"],
    ["/analytics", "Analytics"],
    ["/settings", "Settings"],
    ["/admin", "Admin"],
  ];
  return (
    <nav className="app-sidebar" aria-label="Main navigation">
      {items.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `sidebar-link ${
              isActive ? "is-active" : ""
            }`
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export function AppLayout() {
  return (
    <div className="app-shell">
      <SystemBanner />
      <Navbar />
      <div className="app-body">
        <Sidebar />
        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function ActivityFeed() {
  const { activity } = useSocket();
  return (
    <aside className="activity-feed">
      <h2>Activity feed</h2>
      {activity.length === 0 ? (
        <p className="activity-empty">Activity will appear here.</p>
      ) : (
      <ul>
        {activity.map((a) => (
          <li key={a.id} className="flex gap-3">
            <span className="mt-1 h-4 w-4 shrink-0 rounded-full bg-line" />
            <div>
              <p className="text-xs">{a.text}</p>
              <p className="text-[11px] text-ash">{a.time}</p>
            </div>
          </li>
        ))}
      </ul>
      )}
    </aside>
  );
}