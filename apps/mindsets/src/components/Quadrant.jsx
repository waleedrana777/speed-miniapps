import { useState } from 'react'

export default function Quadrant({ title, color, notes, onAdd, onUpdate, onDelete }) {
  const [adding, setAdding] = useState(false)
  const [newText, setNewText] = useState('')

  function handleAdd() {
    if (!newText.trim()) return
    onAdd(newText.trim())
    setNewText('')
    setAdding(false)
  }

  return (
    <div className="quadrant">
      <div className="q-header">
        <span className="q-title" style={{ color }}>{title}</span>
        <button className="q-add" onClick={() => setAdding(!adding)}>+</button>
      </div>

      <div className="q-notes">
        {notes.map(note => (
          <div key={note.id} className="note">
            <textarea
              className="note-text"
              value={note.body}
              onChange={e => onUpdate(note.id, e.target.value)}
              rows={Math.max(2, note.body.split('\n').length)}
            />
            <button className="note-del" onClick={() => onDelete(note.id)}>&times;</button>
          </div>
        ))}

        {adding && (
          <div className="note">
            <textarea
              className="note-text"
              value={newText}
              onChange={e => setNewText(e.target.value)}
              placeholder="Write..."
              autoFocus
              rows={2}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAdd() } }}
            />
            <button className="note-del" onClick={handleAdd}>&#10003;</button>
          </div>
        )}
      </div>
    </div>
  )
}
