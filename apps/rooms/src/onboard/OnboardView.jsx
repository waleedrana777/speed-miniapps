import { useState, useRef, useEffect } from 'react';
import CursorOrbit from './CursorOrbit';
import GhostCursors from './GhostCursors';
import CreativeHooks from './CreativeHooks';
import SearchAnimation from './SearchAnimation';
import { rooms, supabase, SUPA_KEY } from '../supa';

const BRAIN_URL = 'https://ayzmbwrzrvjcnkbbzbwm.supabase.co/functions/v1/room-brain';
const BRAIN_TIMEOUT_MS = 10_000;

async function callBrain(body) {
  const session = (await supabase.auth.getSession()).data.session;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), BRAIN_TIMEOUT_MS);
  try {
    const res = await fetch(BRAIN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session?.access_token}`,
        'apikey': SUPA_KEY,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`brain ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

export default function OnboardView({ onEnterRoom }) {
  const [phase, setPhase] = useState('idle'); // idle | typing | searching | entering
  const [text, setText] = useState('');
  const [cursorPos, setCursorPos] = useState({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const [searchStatus, setSearchStatus] = useState('searching');
  const [foundTitle, setFoundTitle] = useState('');
  const canvasRef = useRef(null);

  // Keep canvas focused
  useEffect(() => {
    if (phase === 'idle' || phase === 'typing') canvasRef.current?.focus();
  }, [phase]);

  function handleMouseMove(e) {
    setCursorPos({ x: e.clientX, y: e.clientY });
  }

  function handleKeyDown(e) {
    if (phase === 'searching' || phase === 'entering') return;

    if (e.key === 'Escape') { setText(''); setPhase('idle'); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (phase === 'typing' && text.trim()) startSearch(text.trim());
      return;
    }
    if (e.key === 'Backspace') {
      e.preventDefault();
      setText(p => {
        const next = p.slice(0, -1);
        if (!next) setPhase('idle');
        return next;
      });
      return;
    }
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      if (phase === 'idle') setPhase('typing');
      setText(p => p + e.key);
    }
  }

  function handleClick() {
    if (phase !== 'typing' || !text.trim()) return;
    startSearch(text.trim());
  }

  async function startSearch(query) {
    setPhase('searching');
    setSearchStatus('searching');

    try {
      const allRooms = await rooms.list();

      // Instant exact-title shortcut — zero latency for "revisit" flows
      const normalized = query.toLowerCase().trim();
      const exact = allRooms.find(r => (r.title || '').toLowerCase().trim() === normalized);
      if (exact) {
        setSearchStatus('found');
        setFoundTitle(exact.title);
        setTimeout(() => enterRoom(exact), 600);
        return;
      }

      // Semantic match via brain (DeepSeek)
      const brain = await callBrain({
        action: 'match',
        query,
        rooms: allRooms.map(r => ({
          title: r.title,
          tags: r.tags,
          summary: r.summary,
        })),
      });

      if (brain?.match) {
        const matched = allRooms.find(r => r.title === brain.match);
        if (matched) {
          setSearchStatus('found');
          setFoundTitle(matched.title);
          setTimeout(() => enterRoom(matched), 700);
          return;
        }
      }

      // No confident match — create with brain-suggested title (or raw query as fallback)
      const newTitle = (brain?.suggested_title || query).trim();
      await createAndEnter(newTitle);
    } catch (err) {
      console.error('[onboard] search failed:', err);
      // Brain unavailable — create with raw query so the user never gets stuck
      await createAndEnter(query);
    }
  }

  async function createAndEnter(title) {
    setSearchStatus('creating');
    const room = await rooms.create({ title, body: '', ts: new Date().toISOString() });
    setFoundTitle(title);

    // Fire-and-forget tag enrichment
    callBrain({ action: 'tag', title, body: '' })
      .then(result => {
        if (result?.tags) rooms.update(room.id, { tags: result.tags, summary: result.summary || '' });
      })
      .catch(() => {});

    setTimeout(() => enterRoom(room), 800);
  }

  function enterRoom(room) {
    setPhase('entering');
    setTimeout(() => onEnterRoom(room), 200);
  }

  const showGhosts = phase === 'idle';
  const showHint = phase === 'idle';
  const showCursorText = (phase === 'idle' || phase === 'typing') && text;
  const showSearch = phase === 'searching' || phase === 'entering';

  // Hide the orbit when the cursor is within 40px of any edge so the native
  // Figma-style arrow takes over cleanly at the borders
  const EDGE = 40;
  const nearEdge =
    cursorPos.x < EDGE ||
    cursorPos.x > window.innerWidth - EDGE ||
    cursorPos.y < EDGE ||
    cursorPos.y > window.innerHeight - EDGE;

  return (
    <div
      ref={canvasRef}
      className="onboard-canvas"
      onMouseMove={handleMouseMove}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
      tabIndex={0}
      autoFocus
      style={{ opacity: phase === 'entering' ? 0 : 1, transition: 'opacity 0.2s' }}
    >
      <GhostCursors visible={showGhosts} />
      <CreativeHooks visible={showGhosts} />

      <div className={`onboard-hint ${showHint ? '' : 'hidden'}`}>
        <span className="onboard-hint__line-1">without clicking, start typing</span>
        <span className="onboard-hint__line-2">enter or click</span>
        <span className="onboard-hint__line-3">to submit</span>
      </div>

      {/* User cursor orbit — hidden near screen edges so native pointer takes over */}
      {!showSearch && !nearEdge && (
        <div style={{ position: 'fixed', left: cursorPos.x - 4, top: cursorPos.y - 12, pointerEvents: 'none', zIndex: 50 }}>
          <CursorOrbit size={8} color="#000" speed={1.5} />
        </div>
      )}

      {/* Cursor-following text */}
      {showCursorText && (
        <div className="cursor-text" style={{ left: cursorPos.x + 20, top: cursorPos.y + 8 }}>
          {text}
        </div>
      )}

      {/* Search animation */}
      {showSearch && (
        <SearchAnimation query={text.trim()} status={searchStatus} roomTitle={foundTitle} />
      )}
    </div>
  );
}
