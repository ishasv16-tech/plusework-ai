import api from "../api"
import { useEffect, useState } from "react"

const Admin = ({ onNavigate }) => {
    const [stats, setStats] = useState({ posts: 0, tasks: 0 })
    const [error, setError] = useState("")

    useEffect(() => {
        Promise.all([
            api.get("posts"),
            api.get("tasks"),
        ])
            .then(([postsResponse, tasksResponse]) => {
                setStats({ posts: postsResponse.data.length, tasks: tasksResponse.data.length })
            })
            .catch(() => setError("Could not load admin overview. Check that the backend is running."))
    }, [])

    return (
        <section>
            <div className="page-heading">
                <div>
                    <p className="eyebrow">WORKSPACE OVERVIEW</p>
                    <h1>Admin dashboard</h1>
                    <p className="muted">A quick view of your local workspace.</p>
                </div>
            </div>
            <div className="stats-grid">
                <article className="panel stat-card">
                    <span className="stat-label">Published posts</span>
                    <strong>{stats.posts}</strong>
                    <button className="text-button" onClick={() => onNavigate("posts")}>Manage posts →</button>
                </article>
                <article className="panel stat-card">
                    <span className="stat-label">Workspace tasks</span>
                    <strong>{stats.tasks}</strong>
                    <button className="text-button" onClick={() => onNavigate("tasks")}>View tasks →</button>
                </article>
            </div>
            <p className="demo-notice">Demo admin view only. Login is not connected to real authentication or permissions.</p>
            {error && <p className="error-message" role="alert">{error}</p>}
        </section>
    )
}

export default Admin
