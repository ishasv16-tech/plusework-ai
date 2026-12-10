import { useState } from "react";
import { api } from "../lib/api";

export function TaskAttachments({ files = [] }) {
  return (
    <section>
      <h2 className="mb-2 text-xs font-bold">Attachments</h2>
      {files.length === 0 ? (
        <p className="rounded-md border border-line bg-paper p-3 text-xs text-ash">No attachments.</p>
      ) : (
        <ul className="space-y-2">
          {files.map((file) => (
            <li key={file.publicId} className="rounded-md border border-line px-3 py-2 text-xs">
              <a href={file.url} target="_blank" rel="noreferrer" className="font-semibold underline">
                {file.name}
              </a>
              <span className="ml-2 text-ash">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AiTaskInsightsPanel({ taskId }) {
  const [analysis, setAnalysis] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const run = async (mode) => {
    setBusy(mode);
    setError("");
    try {
      if (mode === "analysis") {
        const result = await api.analyseTask(taskId);
        setAnalysis(result.analysis);
      } else {
        const result = await api.summariseTask(taskId);
        setSummary(result.summary);
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <section className="rounded-lg border border-line bg-white p-3">
      <h2 className="mb-2 text-xs font-bold">AI task insights</h2>
      <div className="flex flex-wrap gap-2">
        <button
          className="rounded-md bg-violet-fm px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          onClick={() => run("analysis")}
          disabled={Boolean(busy)}
        >
          {busy === "analysis" ? "Analysing..." : "Analyse task"}
        </button>
        <button className="btn-primary" onClick={() => run("summary")} disabled={Boolean(busy)}>
          {busy === "summary" ? "Summarising..." : "Summarise task"}
        </button>
      </div>
      {error && <p role="alert" className="mt-3 text-xs text-burgundy">{error}</p>}
      {analysis && (
        <div className="mt-3">
          <h3 className="text-xs font-semibold">Analysis</h3>
          <p className="mt-1 text-xs leading-relaxed text-ash">{analysis}</p>
        </div>
      )}
      {summary && (
        <div className="mt-3">
          <h3 className="text-xs font-semibold">Summary</h3>
          <p className="mt-1 text-xs leading-relaxed text-ash">{summary}</p>
        </div>
      )}
    </section>
  );
}

export function AskDocumentsPanel({ taskId }) {
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ask = async (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    setBusy(true);
    setError("");
    try {
      setAnswer(await api.askDocuments(taskId, q));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="rounded-lg border border-line bg-white p-3">
      <h2 className="mb-2 text-xs font-bold">Ask your documents</h2>
      <form onSubmit={ask} className="flex gap-2">
        <input className="input" placeholder="Question" maxLength={2000} value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-primary" disabled={busy || !q.trim()}>{busy ? "Asking..." : "Ask"}</button>
      </form>
      {error && <p role="alert" className="mt-3 text-xs text-burgundy">{error}</p>}
      {answer && (
        <div className="mt-3 rounded-md border border-line bg-paper p-3 text-xs">
          <p>{answer.answer}</p>
          {answer.sources && <p className="mt-2 text-ash">Sources: {answer.sources}</p>}
        </div>
      )}
    </section>
  );
}