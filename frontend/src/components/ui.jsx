import { createContext, useContext, useState, useCallback } from "react";

/* Toast */
const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const toast = useCallback((message, tone = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`rounded-md px-4 py-2 text-sm text-white shadow ${t.tone === "error" ? "bg-burgundy" : "bg-navy"}`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function Badge({ children, color = "bg-ash" }) {
  return <span className={`rounded-full px-3 py-1 text-xs font-medium text-white ${color}`}>{children}</span>;
}

export function EmptyState({ title, hint, action }) {
  return (
    <div className="rounded-lg border border-dashed border-line p-10 text-center">
      <p className="font-semibold">{title}</p>
      {hint && <p className="mt-1 text-sm text-ash">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ count = 6 }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-lg bg-paper" />
      ))}
    </div>
  );
}

export function FormField({ label, error, children, htmlFor }) {
  return (
    <div className="mb-4">
      <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-burgundy">{error}</p>}
    </div>
  );
}

export const statusColor = { "To do": "bg-ash", Doing: "bg-slate-blue", Done: "bg-moss" };
export const priorityColor = { Low: "bg-gold", Medium: "bg-gold", High: "bg-burgundy" };

export const formatDate = (iso) => {
  if (!iso) return "No date";
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }).replace(" ", "-");
};