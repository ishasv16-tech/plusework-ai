import { useState } from "react"

const Login = ({ onLogin }) => {
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")

    const handleSubmit = event => {
        event.preventDefault()
        if (email.trim() && password) {
            onLogin(email.trim())
        }
    }

    return (
        <section className="login-wrap">
            <form className="panel login-panel" onSubmit={handleSubmit}>
                <p className="eyebrow">WELCOME BACK</p>
                <h1>Log in</h1>
                <p className="muted">Enter your email and password to preview the demo admin area.</p>
                <label>
                    Email
                    <input
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={event => setEmail(event.target.value)}
                        placeholder="you@example.com"
                    />
                </label>
                <label>
                    Password
                    <input
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={event => setPassword(event.target.value)}
                        placeholder="Enter your password"
                    />
                </label>
                <button className="button button-primary full-width" type="submit">Continue to demo</button>
                <p className="demo-notice">Demo only: these credentials are not verified and do not provide real authentication.</p>
            </form>
        </section>
    )
}

export default Login
