import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { FormField, useToast } from "../components/ui";

function strength(p) {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p) || /[^A-Za-z0-9]/.test(p)) s++;
  return s;
}

function PasswordStrength({ value }) {
  const s = strength(value);
  const colors = ["bg-line", "bg-burgundy", "bg-gold", "bg-moss"];
  return (
    <div className="mt-1 flex gap-1" aria-label={`Password strength ${s} of 3`}>
      {[1, 2, 3].map((i) => <span key={i} className={`h-1 flex-1 rounded ${i <= s ? colors[s] : "bg-paper"}`} />)}
    </div>
  );
}

function AuthCard({ title, children }) {
  return (
    <div className="w-full max-w-sm rounded-xl border border-line bg-white p-8">
      <h1 className="mb-6 text-center text-xl font-bold">{title}</h1>
      {children}
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    try { await login(f.email, f.password); navigate("/tasks"); }
    catch (err) { setError(err.message); }
  };

  return (
    <AuthCard title="PulseWorks AI">
      <form onSubmit={submit}>
        <FormField label="Email" htmlFor="email">
          <input id="email" name="email" type="email" autoComplete="email" className="input" placeholder="name@college.edu" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </FormField>
        <FormField label="Password" htmlFor="pw" error={error}>
          <input id="pw" type="password" className="input" minLength={8} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        </FormField>
        <button className="btn-primary w-full">Log in</button>
      </form>
      <p className="mt-4 text-center text-xs">
        New here? <Link to="/register" className="text-slate-blue underline">Create a workspace</Link>
      </p>
    </AuthCard>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!f.name.trim()) {
      setError("Enter your name.");
      return;
    }
    if (f.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    try {
      await register(f.name.trim(), f.email.trim(), f.password);
      toast("Account created and saved to MongoDB.");
      navigate("/tasks");
    }
    catch (err) { setError(err.message); }
  };

  return (
    <AuthCard title="Create a workspace">
      <form onSubmit={submit}>
        <FormField label="Name" htmlFor="rname">
          <input id="rname" name="name" type="text" autoComplete="name" className="input" maxLength={80} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </FormField>
        <FormField label="Email" htmlFor="remail">
          <input id="remail" name="email" type="email" autoComplete="email" className="input" placeholder="you@example.com" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </FormField>
        <FormField label="Password" htmlFor="rpw">
          <input id="rpw" name="new-password" type="password" autoComplete="new-password" className="input" minLength={8} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          <PasswordStrength value={f.password} />
        </FormField>
        <button className="btn-primary w-full">Create workspace</button>
        {error && <p className="mt-3 text-xs text-burgundy" role="alert">{error}</p>}
      </form>
      <p className="mt-4 text-center text-xs">
        Have an account? <Link to="/login" className="text-slate-blue underline">Log in</Link>
      </p>
    </AuthCard>
  );
}