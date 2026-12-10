import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { TaskFilters, TaskCard } from "../components/Tasks";
import { ActivityFeed } from "../components/Layout";
import { LoadingSkeleton } from "../components/ui";
import { useAuth } from "../context/AuthProvider";

export default function TasksPage() {
  const [tasks, setTasks] = useState(null);
  const [workspaces, setWorkspaces] = useState(null);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState("");
  const [error, setError] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [workspaceError, setWorkspaceError] = useState("");
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  const [savingWorkspace, setSavingWorkspace] = useState(false);
  const [filter, setFilter] = useState("All");
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const searchQuery = (searchParams.get("search") || "").trim().toLowerCase();

  useEffect(() => {
    let active = true;
    Promise.all([api.getTasks(), api.getWorkspaces()])
      .then(([taskData, workspaceData]) => {
        if (!active) return;
        setTasks(taskData);
        setWorkspaces(workspaceData);
        const savedId = localStorage.getItem("pw_workspace_id");
        const selected = workspaceData.some((workspace) => workspace.id === savedId)
          ? savedId
          : workspaceData[0]?.id || "";
        setSelectedWorkspaceId(selected);
        if (selected) localStorage.setItem("pw_workspace_id", selected);
        else localStorage.removeItem("pw_workspace_id");
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => { active = false; };
  }, []);

  const selectWorkspace = (workspaceId) => {
    setSelectedWorkspaceId(workspaceId);
    if (workspaceId) localStorage.setItem("pw_workspace_id", workspaceId);
    else localStorage.removeItem("pw_workspace_id");
  };

  const createWorkspace = async (event) => {
    event.preventDefault();
    const name = workspaceName.trim();
    if (!name || name.length > 80) {
      setWorkspaceError("Workspace name must contain 1-80 characters.");
      return;
    }

    setSavingWorkspace(true);
    setWorkspaceError("");
    try {
      const response = await api.createWorkspace(name);
      const created = response.result;
      if (!created?.id) {
        throw new Error("The server did not return the created workspace.");
      }
      setWorkspaces((current) => [...(current || []), created]);
      selectWorkspace(created.id);
      setWorkspaceName("");
      setCreatingWorkspace(false);
    } catch (requestError) {
      setWorkspaceError(requestError.message);
    } finally {
      setSavingWorkspace(false);
    }
  };

  const workspaceTasks = tasks?.filter((task) =>
    selectedWorkspaceId
      ? String(task.workspaceId || "") === selectedWorkspaceId
      : !task.workspaceId
  );
  const shown = workspaceTasks?.filter((task) => {
    const matchesStatus = filter === "All" || task.status === filter;
    const matchesSearch = !searchQuery || [
      task.title,
      task.description,
      task.status,
      task.priority,
      task.owner,
    ].some((value) => String(value || "").toLowerCase().includes(searchQuery));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="tasks-dashboard">
      <section className="tasks-work-area">
        <div className="tasks-heading">
          <h1>Tasks</h1>
          <Link to="/tasks/new" className="btn-primary">+ New Task</Link>
        </div>
        <div className="workspace-controls">
          <label className="workspace-picker">
            <span>Workspace</span>
            <select
              aria-label="Workspace"
              value={selectedWorkspaceId}
              onChange={(event) => selectWorkspace(event.target.value)}
              disabled={!workspaces?.length}
            >
              {workspaces?.length ? workspaces.map((workspace) => {
                const ownerId = workspace.owner?.id || workspace.owner?._id || workspace.owner;
                const role = String(ownerId) === String(user?.id) ? "owner" : "member";
                return (
                  <option key={workspace.id} value={workspace.id}>
                    {workspace.name} ({role})
                  </option>
                );
              }) : <option value="">No workspaces yet</option>}
            </select>
          </label>
          <button
            type="button"
            className="create-workspace-toggle"
            onClick={() => {
              setCreatingWorkspace((current) => !current);
              setWorkspaceError("");
            }}
          >
            + New workspace
          </button>
        </div>
        {creatingWorkspace && (
          <form className="workspace-create-form" onSubmit={createWorkspace}>
            <label htmlFor="workspace-name">Workspace name</label>
            <div className="workspace-create-fields">
              <input
                id="workspace-name"
                value={workspaceName}
                onChange={(event) => setWorkspaceName(event.target.value)}
                maxLength={80}
                autoFocus
              />
              <button type="submit" className="btn-primary" disabled={savingWorkspace}>
                {savingWorkspace ? "Creating..." : "Create"}
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setCreatingWorkspace(false);
                  setWorkspaceError("");
                }}
              >
                Cancel
              </button>
            </div>
            {workspaceError && <p className="workspace-error" role="alert">{workspaceError}</p>}
          </form>
        )}
        <TaskFilters value={filter} onChange={setFilter} />
        <div className="tasks-results">
          {error ? <p className="text-sm text-burgundy" role="alert">Could not load tasks: {error}</p> : !shown ? <LoadingSkeleton /> : shown.length === 0 ? (
            <p className="tasks-empty">
              {searchQuery
                ? `No tasks match "${searchParams.get("search").trim()}".`
                : "No tasks found. Create a task to get started."}
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((t) => <TaskCard key={t._id} task={t} />)}
            </div>
          )}
        </div>
      </section>
      <ActivityFeed />
    </div>
  );
}