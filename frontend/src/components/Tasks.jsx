import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge, FormField, statusColor, priorityColor, formatDate } from "./ui";


export function TaskFilters({ value, onChange }) {
  return (
    <div className="task-filters" role="group" aria-label="Filter tasks by status">
      {["All", "To do", "Doing", "Done"].map((f) => (
        <button
          key={f}
          onClick={() => onChange(f)}
          className={`task-filter ${value === f ? "is-selected" : ""}`}
          aria-pressed={value === f}
        >
          {f}
        </button>
      ))}
    </div>
  );
}

export function TaskCard({ task }) {
  return (
    <Link to={`/tasks/${task._id}`} className="block rounded-lg border border-line bg-white p-3 hover:border-navy">
      <h3 className="text-sm font-bold">{task.title}</h3>
      <div className="mt-2 flex gap-2">
        <Badge color={statusColor[task.status]}>{task.status}</Badge>
        <Badge color={priorityColor[task.priority]}>{task.priority}</Badge>
      </div>
      <p className="mt-3 text-xs text-ash">Due {formatDate(task.dueDate)}</p>
    </Link>
  );
}

export function TaskForm({ onSubmit, onCancel, saving }) {
  const [form, setForm] = useState({ title: "", description: "", status: "To do", priority: "Medium", dueDate: "" });
  const [attachments, setAttachments] = useState([]);
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const addAttachments = (e) => {
    const selected = Array.from(e.target.files || []);
    const allowedTypes = ["image/png", "image/jpeg"];
    const invalidFile = selected.find((file) => !allowedTypes.includes(file.type));
    const oversizedFile = selected.find((file) => file.size > 5 * 1024 * 1024);
    const exceedsLimit = attachments.length + selected.length > 5;

    e.target.value = "";
    if (invalidFile) {
      setErrors({ attachments: `${invalidFile.name}: only PNG or JPG files are supported.` });
      return;
    }
    if (oversizedFile) {
      setErrors({ attachments: `${oversizedFile.name}: maximum file size is 5 MB.` });
      return;
    }
    if (exceedsLimit) {
      setErrors({ attachments: "You can attach up to 5 files." });
      return;
    }

    setErrors({});
    setAttachments((current) => [...current, ...selected]);
  };

  const submit = (e) => {
    e.preventDefault();
    const t = form.title.trim();
    if (t.length < 3 || t.length > 120) {
      setErrors({ title: "Title must be 3-120 characters" });
      return;
    }
    setErrors({});
    onSubmit({ ...form, title: t, attachments });
  };

  return (
    <form onSubmit={submit} noValidate>
      <FormField label="Title" htmlFor="title" error={errors.title}>
        <input id="title" className={`input ${errors.title ? "input-error" : ""}`} value={form.title} onChange={set("title")} placeholder="Task title" />
      </FormField>
      <FormField label="Description" htmlFor="desc">
        <textarea id="desc" rows={3} className="input" value={form.description} onChange={set("description")} />
      </FormField>
      <FormField label="Attachments" htmlFor="attachments" error={errors.attachments}>
        <input
          id="attachments"
          type="file"
          accept="image/png,image/jpeg"
          multiple
          className="input"
          onChange={addAttachments}
        />
        {attachments.length > 0 && (
          <ul className="mt-2 space-y-1 text-xs text-ash">
            {attachments.map((file, index) => (
              <li key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center justify-between">
                <span>{file.name} ({(file.size / 1024 / 1024).toFixed(1)} MB)</span>
                <button
                  type="button"
                  className="font-semibold text-burgundy"
                  onClick={() => setAttachments((current) => current.filter((_, i) => i !== index))}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-1 text-xs text-ash">Up to 5 PNG/JPG files, 5 MB each.</p>
      </FormField>
      <div className="grid gap-3 sm:grid-cols-3">
        <FormField label="Status" htmlFor="status">
          <select id="status" className="input" value={form.status} onChange={set("status")}>
            <option>To do</option><option>Doing</option><option>Done</option>
          </select>
        </FormField>
        <FormField label="Priority" htmlFor="priority">
          <select id="priority" className="input" value={form.priority} onChange={set("priority")}>
            <option>Low</option><option>Medium</option><option>High</option>
          </select>
        </FormField>
        <FormField label="Due date" htmlFor="due">
          <input id="due" type="date" className="input" value={form.dueDate} onChange={set("dueDate")} />
        </FormField>
      </div>
      <div className="mt-6 flex items-center justify-between">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving..." : "Save task"}</button>
      </div>
    </form>
  );
}