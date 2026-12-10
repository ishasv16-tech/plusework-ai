import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { TaskForm } from "../components/Tasks";
import { useToast } from "../components/ui";
import { useAuth } from "../context/AuthProvider";
import { useSocket } from "../context/SocketProvider";

export default function TaskFormPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { addActivity } = useSocket();
  const [saving, setSaving] = useState(false);

  const save = async (task) => {
    setSaving(true);
    try {
      const workspaceId = localStorage.getItem("pw_workspace_id");
      await api.createTask({
        ...task,
        owner: user?.name || user?.email,
        ...(workspaceId && { workspaceId }),
      });
      addActivity(`You created “${task.title}”`);
      toast("Task saved");
      navigate("/tasks");
    } catch (error) {
      const message = error instanceof TypeError
        ? "Could not connect to the backend at http://localhost:3000."
        : `Could not save the task: ${error.message}`;
      toast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl rounded-xl border border-line bg-white p-6">
      <h1 className="mb-5 text-base font-bold">New Task</h1>
      <TaskForm onSubmit={save} onCancel={() => navigate("/tasks")} saving={saving} />
    </div>
  );
}