
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { FormField, useToast } from "../components/ui";

export default function Signup() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await register(formData.username.trim(), formData.email.trim(), formData.password);
      toast("Account created.");
      navigate("/tasks");
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-sm rounded-xl border border-line bg-white p-8">
      <h1 className="mb-6 text-center text-xl font-bold">Create an account</h1>
      <form onSubmit={handleSubmit}>
        <FormField label="Name" htmlFor="signup-name">
          <input
            id="signup-name"
            name="username"
            type="text"
            autoComplete="name"
            className="input"
            maxLength={80}
            required
            value={formData.username}
            onChange={handleChange}
          />
        </FormField>
        <FormField label="Email" htmlFor="signup-email">
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            className="input"
            placeholder="you@example.com"
            required
            value={formData.email}
            onChange={handleChange}
          />
        </FormField>
        <FormField label="Password" htmlFor="signup-password">
          <input
            id="signup-password"
            name="password"
            type="password"
            autoComplete="new-password"
            className="input"
            minLength={8}
            required
            value={formData.password}
            onChange={handleChange}
          />
        </FormField>
        {error && <p className="mb-3 text-xs text-burgundy" role="alert">{error}</p>}
        <button className="btn-primary w-full" type="submit" disabled={submitting}>
          {submitting ? "Creating account..." : "Sign up"}
        </button>
      </form>
      <p className="mt-4 text-center text-xs">
        Already have an account?{" "}
        <Link to="/login" className="text-slate-blue underline">Log in</Link>
      </p>
    </div>
  );
}