import { useState, useEffect, useCallback, useRef } from 'react'
import { sb } from './lib/supabase'
import { loadNotes, saveNote, deleteNote } from './lib/store'
import AuthIcon from './components/AuthIcon'
import Quadrant from './components/Quadrant'

const QUADRANTS = [
  { id: 1, title: 'The Warrior', color: '#ff453a' },
  { id: 2, title: 'The Strategist', color: '#5856D6' },
  { id: 3, title: 'The Creator', color: '#30d158' },
  { id: 4, title: 'The Stoic', color: '#ff9f0a' },
]

export default function App() {
  const [user, setUser] = useState(null)
  const [notes, setNotes] = useState([])
  const saveTimer = useRef(null)

  useEffect(() => {
    sb.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user || null
      setUser(u)
      loadNotes(u?.id).then(setNotes)
    })
  }, [])

  function handleAuth(u) {
    setUser(u)
    loadNotes(u?.id).then(setNotes)
  }

  const debouncedSave = useCallback((note) => {
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      saveNote(note, user?.id).then(setNotes)
    }, 300)
  }, [user])

  function handleAdd(quadrant, body) {
    const note = { id: crypto.randomUUID(), quadrant, body, updated_at: new Date().toISOString() }
    const updated = [...notes, { ...note, created_at: note.updated_at }]
    setNotes(updated)
    saveNote(note, user?.id).then(setNotes)
  }

  function handleUpdate(id, body) {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, body } : n))
    const note = notes.find(n => n.id === id)
    if (note) debouncedSave({ ...note, body })
  }

  function handleDelete(id) {
    setNotes(prev => prev.filter(n => n.id !== id))
    deleteNote(id, user?.id)
  }

  return (
    <div className="app">
      <header>
        <h1>Mindsets</h1>
        <AuthIcon user={user} onAuth={handleAuth} />
      </header>

      <div className="grid">
        {QUADRANTS.map(q => (
          <Quadrant
            key={q.id}
            title={q.title}
            color={q.color}
            notes={notes.filter(n => n.quadrant === q.id)}
            onAdd={(body) => handleAdd(q.id, body)}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
          />
        ))}
      </div>
    </div>
  )
}
