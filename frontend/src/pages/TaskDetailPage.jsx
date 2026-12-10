import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../lib/api";
import { TaskAttachments, AiTaskInsightsPanel, AskDocumentsPanel } from "../components/detail";
import { Badge, EmptyState, statusColor, priorityColor, useToast } from "../components/ui";

export default function TaskDetailPage() {
  const { id } = useParams();
  const [result, setResult] = useState({ id: null, task: undefined, error: "" });
  const [attachmentSelection, setAttachmentSelection] = useState({ id: null, files: [] });
  const [attachmentError, setAttachmentError] = useState({ id: null, message: "" });
  const [savingAttachments, setSavingAttachments] = useState(false);
  const toast = useToast();

  useEffect(() => {
    let active = true;
    api.getTask(id)
      .then((task) => { if (active) setResult({ id, task, error: "" }); })
      .catch((requestError) => { if (active) setResult({ id, task: undefined, error: requestError.message }); });
    return () => { active = false; };
  }, [id]);

  const task = result.id === id ? result.task : undefined;
  const error = result.id === id ? result.error : "";
  const selectedAttachments = attachmentSelection.id === id ? attachmentSelection.files : [];
  const currentAttachmentError = attachmentError.id === id ? attachmentError.message : "";

  const selectAttachments = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length === 0) return;

    const invalidFile = files.find((file) => !["image/png", "image/jpeg"].includes(file.type));
    if (invalidFile) {
      setAttachmentError({ id, message: `${invalidFile.name}: only PNG or JPG files are supported.` });
      return;
    }

    const oversizedFile = files.find((file) => file.size > 5 * 1024 * 1024);
    if (oversizedFile) {
      setAttachmentError({ id, message: `${oversizedFile.name}: maximum file size is 5 MB.` });
      return;
    }

    const existingCount = task?.attachments?.length || 0;
    if (existingCount + selectedAttachments.length + files.length > 5) {
      setAttachmentError({ id, message: "A task can have up to 5 attachments." });
      return;
    }

    setAttachmentError({ id, message: "" });
    setAttachmentSelection((current) => ({
      id,
      files: [...(current.id === id ? current.files : []), ...files],
    }));
  };

  const saveAttachments = async (event) => {
    event.preventDefault();
    if (selectedAttachments.length === 0 || savingAttachments) return;

    setSavingAttachments(true);
    setAttachmentError({ id, message: "" });
    try {
      const updatedTask = await api.addTaskAttachments(id, selectedAttachments);
      setResult({ id, task: updatedTask, error: "" });
      setAttachmentSelection({ id, files: [] });
      toast("Attachments saved");
    } catch (requestError) {
      setAttachmentError({ id, message: `Could not save attachments: ${requestError.message}` });
    } finally {
      setSavingAttachments(false);
    }
  };

  if (error) return <EmptyState title="Could not load task" hint={error} />;
  if (task === undefined) return <div className="h-40 animate-pulse rounded-lg bg-paper" />;
  if (task === null) return <EmptyState title="Task not found" />;

  const remainingSlots = Math.max(0, 5 - task.attachments.length - selectedAttachments.length);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold">{task.title}</h1>
          <div className="mt-2 flex gap-2">
            <Badge color={statusColor[task.status]}>{task.status}</Badge>
            <Badge color={priorityColor[task.priority]}>{task.priority}</Badge>
          </div>
        </div>
        <p className="rounded-md border border-line p-3 text-sm text-ash">
          {task.description || "No description added."}
        </p>
        <TaskAttachments files={task.attachments} />
        <form onSubmit={saveAttachments} className="rounded-md border border-line bg-white p-3">
          <label htmlFor="task-attachments" className="mb-1 block text-xs font-medium">
            Add attachments
          </label>
          <input
            id="task-attachments"
            type="file"
            accept="image/png,image/jpeg"
            multiple
            disabled={remainingSlots === 0 || savingAttachments}
            className="input"
            onChange={selectAttachments}
          />
          <p className="mt-1 text-xs text-ash">Up to 5 PNG/JPG files per task, 5 MB each.</p>
          {selectedAttachments.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs text-ash">
              {selectedAttachments.map((file, index) => (
                <li key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center justify-between">
                  <span>{file.name} ({(file.size / 1024 / 1024).toFixed(1)} MB)</span>
                  <button
                    type="button"
                    className="font-semibold text-burgundy"
                    disabled={savingAttachments}
                    onClick={() => setAttachmentSelection((current) => ({
                      id,
                      files: (current.id === id ? current.files : []).filter((_, fileIndex) => fileIndex !== index),
                    }))}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          {currentAttachmentError && <p role="alert" className="mt-2 text-xs text-burgundy">{currentAttachmentError}</p>}
          <button
            type="submit"
            className="btn-primary mt-3"
            disabled={selectedAttachments.length === 0 || savingAttachments}
          >
            {savingAttachments ? "Saving..." : "Save attachments"}
          </button>
        </form>
      </div>
      <div className="space-y-4">
        <AiTaskInsightsPanel taskId={id} />
        <AskDocumentsPanel taskId={id} />
      </div>
    </div>
  );
}