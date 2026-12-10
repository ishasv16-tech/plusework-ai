import axios from "axios"
import { useEffect, useState } from "react"

const API_URL = "/api/posts"

const Posts = () => {
    const [posts, setPosts] = useState([])
    const [form, setForm] = useState({ title: "", content: "", author: "" })
    const [editingId, setEditingId] = useState(null)
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let active = true
        axios.get(API_URL)
            .then(response => {
                if (active) setPosts(response.data)
            })
            .catch(() => {
                if (active) setError("Could not load posts. Make sure the backend is running on http://localhost:3000.")
            })
            .finally(() => {
                if (active) setLoading(false)
            })
        return () => {
            active = false
        }
    }, [])

    const handleSubmit = async event => {
        event.preventDefault()
        setError("")
        try {
            const response = editingId
                ? await axios.put(`${API_URL}/${editingId}`, form)
                : await axios.post(API_URL, form)
            setPosts(response.data.posts)
            setForm({ title: "", content: "", author: "" })
            setEditingId(null)
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Could not save this post.")
        }
    }

    const editPost = post => {
        setForm({ title: post.title, content: post.content, author: post.author })
        setEditingId(post.id)
        setError("")
    }

    const deletePost = async id => {
        setError("")
        try {
            const response = await axios.delete(`${API_URL}/${id}`)
            setPosts(response.data.posts)
            if (editingId === id) {
                setEditingId(null)
                setForm({ title: "", content: "", author: "" })
            }
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Could not delete this post.")
        }
    }

    const cancelEdit = () => {
        setEditingId(null)
        setForm({ title: "", content: "", author: "" })
        setError("")
    }

    return (
        <section>
            <div className="page-heading">
                <div>
                    <p className="eyebrow">YOUR TEAM, IN THE LOOP</p>
                    <h1>Posts</h1>
                    <p className="muted">Share updates and keep everyone connected.</p>
                </div>
            </div>

            <form className="panel post-form" onSubmit={handleSubmit}>
                <h2>{editingId ? "Edit post" : "Create a post"}</h2>
                <label>
                    Title
                    <input
                        required
                        maxLength="120"
                        value={form.title}
                        onChange={event => setForm({ ...form, title: event.target.value })}
                        placeholder="What would you like to share?"
                    />
                </label>
                <label>
                    Message
                    <textarea
                        required
                        rows="4"
                        value={form.content}
                        onChange={event => setForm({ ...form, content: event.target.value })}
                        placeholder="Write an update for your team..."
                    />
                </label>
                <label>
                    Author
                    <input
                        value={form.author}
                        onChange={event => setForm({ ...form, author: event.target.value })}
                        placeholder="Your name"
                    />
                </label>
                <div className="form-actions">
                    <button className="button button-primary" type="submit">{editingId ? "Save changes" : "Publish post"}</button>
                    {editingId && <button className="button button-outline" type="button" onClick={cancelEdit}>Cancel</button>}
                </div>
                {error && <p className="error-message" role="alert">{error}</p>}
            </form>

            <div className="section-heading">
                <h2>Recent posts</h2>
                <span className="count-badge">{posts.length}</span>
            </div>
            {loading && <p className="muted">Loading posts...</p>}
            {!loading && posts.length === 0 && <div className="panel empty-state">No posts yet. Create the first one above.</div>}
            <div className="post-list">
                {posts.map(post => (
                    <article className="panel post-card" key={post.id}>
                        <div className="post-card-heading">
                            <div>
                                <p className="post-meta">{post.author} · {new Date(post.createdAt).toLocaleDateString()}</p>
                                <h3>{post.title}</h3>
                            </div>
                            <div className="post-actions">
                                <button className="text-button" onClick={() => editPost(post)}>Edit</button>
                                <button className="text-button danger-text" onClick={() => deletePost(post.id)}>Delete</button>
                            </div>
                        </div>
                        <p className="post-content">{post.content}</p>
                    </article>
                ))}
            </div>
        </section>
    )
}

export default Posts
