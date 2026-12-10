import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto mt-24 max-w-md rounded-lg border border-burgundy p-6 text-center">
        <h1 className="text-lg font-bold text-burgundy">Something went wrong</h1>
        <p className="mt-2 text-sm text-ash">Reload the page. If it keeps happening, tell your admin.</p>
        <button className="btn-primary mt-4" onClick={() => window.location.reload()}>Reload</button>
      </div>
    );
  }
}