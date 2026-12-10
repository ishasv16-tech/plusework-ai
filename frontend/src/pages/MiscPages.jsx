import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { EmptyState } from "../components/ui";
import { useAuth } from "../context/AuthProvider";

function StatCard({ label, value }) {
  return (
    <div className="rounded-lg border border-line bg-white p-4">
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-ash">{label}</p>
    </div>
  );
}

export function AnalyticsPage() {
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api.getTasks().then(setTasks).catch((requestError) => setError(requestError.message));
  }, []);
  const count = (s) => tasks.filter((t) => t.status === s).length;
  return (
    <>
      <h1 className="mb-4 text-lg font-bold">Analytics</h1>
      {error && <p className="mb-4 text-sm text-burgundy" role="alert">Could not load analytics: {error}</p>}
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="All tasks" value={tasks.length} />
        <StatCard label="To do" value={count("To do")} />
        <StatCard label="Doing" value={count("Doing")} />
        <StatCard label="Done" value={count("Done")} />
      </div>
    </>
  );
}

export function SettingsPage() {
  const { user } = useAuth();
  return (
    <>
      <h1 className="mb-4 text-lg font-bold">Settings</h1>
      <p className="text-sm">Signed in as {user.email} ({user.role})</p>
    </>
  );
}

export function AdminPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  return (
    <>
      <h1 className="mb-2 text-lg font-bold">Admin</h1>
      <p className="mb-5 text-sm text-ash">Signed in as {user?.email} ({user?.role}).</p>
      {isAdmin ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Link to="/admin/members" className="rounded-lg border border-line bg-white p-4 hover:border-navy">
            <h2 className="text-sm font-bold">Members</h2>
            <p className="mt-2 text-xs text-ash">View workspace members and their roles.</p>
          </Link>
          <Link to="/admin/audit" className="rounded-lg border border-line bg-white p-4 hover:border-navy">
            <h2 className="text-sm font-bold">Audit logs</h2>
            <p className="mt-2 text-xs text-ash">Review recent workspace activity.</p>
          </Link>
        </div>
      ) : (
        <p className="rounded-lg border border-line bg-white p-4 text-sm text-ash">
          Admin controls are available only to admin accounts. For this demo, sign up or sign in with an email starting with “admin”.
        </p>
      )}
    </>
  );
}

function Table({ head, rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-xs"><tr>{head.map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-paper">{r.map((c, j) => <td key={j} className="p-2">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function MembersPage() {
  return (
    <>
      <h1 className="mb-4 text-lg font-bold">Members</h1>
      <Table head={["Name", "Email", "Role"]} rows={[["Admin", "admin@college.edu", "admin"]]} />
    </>
  );
}

export function AuditLogsPage() {
  return (
    <>
      <h1 className="mb-4 text-lg font-bold">Audit logs</h1>
      <Table head={["When", "Who", "Action"]} rows={[["Today", "admin", "Logged in"]]} />
    </>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto mt-24 max-w-md">
      <EmptyState title="Page not found" hint="The link may be old or mistyped." action={<Link to="/tasks" className="btn-primary">Back to tasks</Link>} />
    </div>
  );
}