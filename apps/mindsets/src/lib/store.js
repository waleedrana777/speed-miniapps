import { sb } from './supabase'

const TABLE = 'mb_notes'
const LS_KEY = 'mb_notes_cache'

// --- localStorage (instant, survives shutdown) ---

function readLocal() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY)) || []
  } catch { return [] }
}

function writeLocal(notes) {
  localStorage.setItem(LS_KEY, JSON.stringify(notes))
}

// --- Supabase sync ---

async function fetchRemote(userId) {
  const { data } = await sb.from(TABLE).select('*').eq('user_id', userId).order('created_at', { ascending: true })
  return data || []
}

async function upsertRemote(note) {
  const { data } = await sb.from(TABLE).upsert(note, { onConflict: 'id' }).select().single()
  return data
}

async function deleteRemote(id) {
  await sb.from(TABLE).delete().eq('id', id)
}

// --- Public API ---

export async function loadNotes(userId) {
  // Show local instantly
  let notes = readLocal()

  // Then sync from cloud
  if (userId) {
    try {
      const remote = await fetchRemote(userId)
      if (remote.length > 0) {
        notes = remote
        writeLocal(notes)
      }
    } catch (e) {
      console.warn('Offline, using local cache')
    }
  }
  return notes
}

export async function saveNote(note, userId) {
  // Always save local first (instant, crash-safe)
  const notes = readLocal()
  const idx = notes.findIndex(n => n.id === note.id)
  const now = new Date().toISOString()
  const full = { ...note, user_id: userId, updated_at: now }

  if (idx >= 0) notes[idx] = full
  else notes.push({ ...full, created_at: now })
  writeLocal(notes)

  // Then push to cloud
  if (userId) {
    try { await upsertRemote(full) } catch (e) { console.warn('Save offline, cached locally') }
  }
  return notes
}

export async function deleteNote(id, userId) {
  const notes = readLocal().filter(n => n.id !== id)
  writeLocal(notes)
  if (userId) {
    try { await deleteRemote(id) } catch (e) { console.warn('Delete offline, cached locally') }
  }
  return notes
}
