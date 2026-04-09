import { useState } from 'react'
import { sb } from '../lib/supabase'

export default function AuthIcon({ user, onAuth }) {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('signin')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'signup') {
        const { error } = await sb.auth.signUp({ email, password })
        if (error) throw error
        setError('Check your email to confirm')
      } else {
        const { data, error } = await sb.auth.signInWithPassword({ email, password })
        if (error) throw error
        onAuth(data.user)
        setOpen(false)
      }
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  async function handleLogout() {
    await sb.auth.signOut()
    onAuth(null)
    setOpen(false)
  }

  return (
    <>
      <button className="auth-btn" onClick={() => setOpen(!open)}>
        {user ? user.email.charAt(0).toUpperCase() : '?'}
      </button>

      {open && (
        <div className="auth-modal">
          {user ? (
            <div>
              <p className="meta">{user.email}</p>
              <div className="spacer-16" />
              <button className="btn danger" onClick={handleLogout}>Sign out</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <input
                className="input"
                type="email"
                placeholder="Email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
              <input
                className="input"
                type="password"
                placeholder="Password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength={6}
              />
              {error && <p className="error">{error}</p>}
              <button className="btn primary" type="submit" disabled={loading}>
                {loading ? '...' : mode === 'signin' ? 'Sign in' : 'Sign up'}
              </button>
              <button
                className="btn"
                type="button"
                onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
              >
                {mode === 'signin' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
              </button>
            </form>
          )}
        </div>
      )}
    </>
  )
}
