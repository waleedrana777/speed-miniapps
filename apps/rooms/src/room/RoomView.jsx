import { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { supabase, notes, rooms, subscriptions, SUPA_KEY } from '../supa';
import CentralNode from './CentralNode';
import HintText from '../ui/HintText';

const BRAIN_URL = 'https://ayzmbwrzrvjcnkbbzbwm.supabase.co/functions/v1/room-brain';
const MAX_NOTES = 50;
const COLORS = ['#FF6B6B','#4ECDC4','#45B7D1','#96CEB4','#DDA0DD','#F7DC6F','#98D8C8','#FF8A65'];
const colorFor = (id) => { let h = 0; for (let i = 0; i < id.length; i++) h = ((h << 5) - h) + id.charCodeAt(i); return COLORS[Math.abs(h) % COLORS.length]; };

// ── History (recent rooms) ───────────────────────────────
const HISTORY_KEY = 'rooms_history';
const LOVED_KEY = 'rooms_loved';
const HISTORY_CAP = 20;
function readHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch { return []; }
}
function writeHistory(room) {
  const cleaned = readHistory().filter(r => r.id !== room.id);
  cleaned.unshift({ id: room.id, title: room.title, ts: new Date().toISOString() });
  localStorage.setItem(HISTORY_KEY, JSON.stringify(cleaned.slice(0, HISTORY_CAP)));
}
function readLoved() {
  try { return JSON.parse(localStorage.getItem(LOVED_KEY) || '[]'); } catch { return []; }
}
function toggleLoved(room) {
  const current = readLoved();
  const exists = current.find(r => r.id === room.id);
  const next = exists
    ? current.filter(r => r.id !== room.id)
    : [{ id: room.id, title: room.title, ts: new Date().toISOString() }, ...current];
  localStorage.setItem(LOVED_KEY, JSON.stringify(next));
  return next;
}
function timeAgo(ts) {
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + 'm ago';
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + 'h ago';
  return Math.floor(hrs / 24) + 'd ago';
}

export default function RoomView({ myId, room, onSwitchRoom }) {
  const [myPos, setMyPos] = useState({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const [myText, setMyText] = useState('');
  const [roomNotes, setRoomNotes] = useState([]);
  const [noteCount, setNoteCount] = useState(0);
  const [remotes, setRemotes] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [history, setHistory] = useState(readHistory());
  const [loved, setLoved] = useState(readLoved());
  const [tab, setTab] = useState('new'); // 'new' | 'loved'

  const svgRef = useRef(null);
  const simRef = useRef(null);
  const channelRef = useRef(null);
  const noteSubRef = useRef(null);
  const canvasRef = useRef(null);
  const broadcastTimer = useRef(null);

  // ── Focus canvas (skip when sidebar open) ──
  useEffect(() => {
    if (sidebarOpen) return;
    const keepFocus = () => { if (canvasRef.current) canvasRef.current.focus(); };
    keepFocus();
    window.addEventListener('mouseup', keepFocus);
    return () => window.removeEventListener('mouseup', keepFocus);
  }, [sidebarOpen]);

  // ── Room subscription + join fan-out ──
  useEffect(() => {
    loadNotes();
    noteSubRef.current = notes.subscribe(room.id, () => loadNotes());
    joinRealtime();
    writeHistory(room);
    setHistory(readHistory());
    // Fan out 'user_joined' to every other subscriber of this room
    subscriptions.notifyJoin(room.id);
    return () => {
      if (noteSubRef.current) supabase.removeChannel(noteSubRef.current);
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [room.id]);

  async function loadNotes() {
    const all = await notes.list(room.id);
    const positioned = all.map((n, i) => ({
      ...n,
      x: n.x || 120 + (i % 5) * 240 + Math.random() * 40,
      y: n.y || 100 + Math.floor(i / 5) * 160 + Math.random() * 30,
    }));
    setRoomNotes(positioned);
    setNoteCount(all.length);
    runSimulation(positioned);
  }

  function runSimulation(noteNodes) {
    if (simRef.current) simRef.current.stop();

    // Central node pinned at center
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const central = { id: '__central__', fx: cx, fy: cy };
    const nodes = [central, ...noteNodes];

    // Links: every note → central
    const links = noteNodes.map(n => ({ source: central, target: n }));

    const sim = d3.forceSimulation(nodes)
      .force('charge', d3.forceManyBody().strength(-60))
      .force('collision', d3.forceCollide(90))
      .force('link', d3.forceLink(links).distance(180).strength(0.3))
      .alphaDecay(0.06)
      .on('tick', () => {
        setRoomNotes(prev => prev.map((n, i) => ({
          ...n,
          x: noteNodes[i]?.x || n.x,
          y: noteNodes[i]?.y || n.y,
        })));
        drawLinks(central, noteNodes);
      });
    simRef.current = sim;
  }

  function drawLinks(central, noteNodes) {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    noteNodes.forEach(n => {
      svg.append('line').attr('class', 'link-line')
        .attr('x1', central.fx).attr('y1', central.fy)
        .attr('x2', n.x).attr('y2', n.y);
    });
  }

  function joinRealtime() {
    const ch = supabase.channel(`room:${room.id}`, { config: { broadcast: { self: false } } });
    ch.on('broadcast', { event: 'cursor' }, ({ payload }) => {
      if (payload.user_id === myId) return;
      setRemotes(prev => ({ ...prev, [payload.user_id]: payload }));
    });
    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') await ch.track({ user_id: myId });
    });
    channelRef.current = ch;
  }

  // ── Mouse ──
  function handleMouseMove(e) {
    setMyPos({ x: e.clientX, y: e.clientY });
    // Open sidebar when cursor enters the left 15% of the screen
    if (!sidebarOpen && e.clientX < window.innerWidth * 0.15) {
      setSidebarOpen(true);
    }
    if (!broadcastTimer.current) {
      broadcastTimer.current = setTimeout(() => {
        channelRef.current?.send({
          type: 'broadcast', event: 'cursor',
          payload: { user_id: myId, x: e.clientX, y: e.clientY, text: myText, color: colorFor(myId) }
        });
        broadcastTimer.current = null;
      }, 50);
    }
  }

  // ── Keyboard ──
  function handleKeyDown(e) {
    if (sidebarOpen) return;
    if (e.key === 'Escape') {
      if (myText) { setMyText(''); return; }
      leaveRoom();
      return;
    }
    if (e.key === 'Enter') { e.preventDefault(); setMyText(prev => prev + '\n'); return; }
    if (e.key === 'Backspace') { e.preventDefault(); setMyText(prev => prev.slice(0, -1)); return; }
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) { e.preventDefault(); setMyText(prev => prev + e.key); }
  }

  // ── Click ──
  function handleClick() {
    if (sidebarOpen) return;
    if (myText.trim()) {
      if (noteCount >= MAX_NOTES) return;
      placeNote();
      return;
    }
  }

  function leaveRoom() {
    onSwitchRoom(null);
  }

  async function switchToHistoryRoom(historyItem) {
    setSidebarOpen(false);
    if (historyItem.id === room.id) return;
    const all = await rooms.list();
    const target = all.find(r => r.id === historyItem.id);
    if (target) onSwitchRoom(target);
  }

  // ── Place note ──
  async function placeNote() {
    const text = myText.trim();
    if (!text) return;
    setMyText('');

    await notes.create({ room_id: room.id, body: text, x: myPos.x, y: myPos.y, ts: new Date().toISOString() });
    loadNotes();

    // Brain re-tag room
    setTimeout(async () => {
      const allNotes = await notes.list(room.id);
      const combined = allNotes.map(n => n.body).join('\n');
      const session = (await supabase.auth.getSession()).data.session;
      try {
        const res = await fetch(BRAIN_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}`, 'apikey': SUPA_KEY },
          body: JSON.stringify({ action: 'tag', title: room.title, body: combined })
        });
        const result = await res.json();
        if (result.tags || result.summary) await rooms.update(room.id, { tags: result.tags || [], summary: result.summary || '' });
      } catch {}
    }, 1000);
  }

  const others = Object.values(remotes);

  return (
    <div ref={canvasRef} className="canvas" onMouseMove={handleMouseMove} onKeyDown={handleKeyDown} onClick={handleClick} tabIndex={0} autoFocus>
      <svg ref={svgRef} style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }} />

      <CentralNode title={room.title} x={window.innerWidth / 2} y={window.innerHeight / 2} />

      {/* Room bar */}
      <div className="room-bar">
        <button className="back" onClick={leaveRoom}>← back</button>
        <span className="title">{room.title}</span>
        <span className="people">
          {others.map(r => <span key={r.user_id} className="presence-dot" style={{ background: r.color }} />)}
          {others.length > 0 && ` ${others.length + 1}`}
        </span>
      </div>

      {/* Pinned notes */}
      {roomNotes.map((n, i) => (
        <div
          key={n.id}
          className="note-pin floaty"
          style={{ left: n.x, top: n.y, '--float-dur': `${3 + (i % 5) * 0.5}s` }}
        >
          <div className="note-text">{n.body}</div>
        </div>
      ))}

      {/* Cursor text */}
      {myText && <div className="cursor-text" style={{ left: myPos.x + 20, top: myPos.y + 8 }}>{myText}</div>}

      {/* Remote cursors */}
      {others.map(r => (
        <div key={r.user_id} className="remote-cursor" style={{ left: r.x, top: r.y }}>
          <div className="remote-cursor-line" style={{ background: r.color }} />
          <div className="remote-cursor-name" style={{ background: r.color, color: '#fff' }}>{r.user_id.slice(0, 4)}</div>
          {r.text && <div className="remote-cursor-text" style={{ color: r.color }}>{r.text}</div>}
        </div>
      ))}

      {/* Note limit */}
      <div className="note-limit">{noteCount}/{MAX_NOTES}</div>

      {/* Sidebar — two tabs: new groups (history) + loved groups.
          Opens automatically when the cursor enters the left 15% (handled in handleMouseMove). */}
      <div className={`sidebar ${sidebarOpen ? 'open' : ''}`} onMouseLeave={() => setSidebarOpen(false)}>
        <div className="seg-control" role="tablist">
          <button
            type="button"
            className={`seg-btn ${tab === 'new' ? 'active' : ''}`}
            onClick={(e) => { e.stopPropagation(); setTab('new'); }}
            role="tab"
            aria-selected={tab === 'new'}
          >
            {/* Scroll icon — old-school note */}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 3h11a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H8" />
              <path d="M8 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2H8" />
              <path d="M3 7a2 2 0 0 1 2-2" />
              <path d="M3 17a2 2 0 0 0 2 2" />
            </svg>
            new groups
          </button>
          <button
            type="button"
            className={`seg-btn ${tab === 'loved' ? 'active' : ''}`}
            onClick={(e) => { e.stopPropagation(); setTab('loved'); }}
            role="tab"
            aria-selected={tab === 'loved'}
          >
            {/* Book/bookmark icon — Safari style */}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
            loved groups
          </button>
        </div>

        {tab === 'new' && (
          <>
            {history.length === 0 && <div className="no-results">no history yet</div>}
            {history.map(h => {
              const isLoved = loved.some(l => l.id === h.id);
              return (
                <div key={h.id} className="sidebar-item">
                  <div className="sidebar-item-main" onClick={() => switchToHistoryRoom(h)}>
                    <div className="sidebar-item-title">{h.title}</div>
                    <div className="sidebar-item-meta">{timeAgo(h.ts)}</div>
                  </div>
                  <button
                    className={`love-btn ${isLoved ? 'on' : ''}`}
                    onClick={(e) => { e.stopPropagation(); setLoved(toggleLoved(h)); }}
                    title={isLoved ? 'Unlove' : 'Love'}
                  >
                    <svg viewBox="0 0 24 24" fill={isLoved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                  </button>
                </div>
              );
            })}
          </>
        )}

        {tab === 'loved' && (
          <>
            {loved.length === 0 && <div className="no-results">no loved groups yet</div>}
            {loved.map(h => (
              <div key={h.id} className="sidebar-item">
                <div className="sidebar-item-main" onClick={() => switchToHistoryRoom(h)}>
                  <div className="sidebar-item-title">{h.title}</div>
                  <div className="sidebar-item-meta">{timeAgo(h.ts)}</div>
                </div>
                <button
                  className="love-btn on"
                  onClick={(e) => { e.stopPropagation(); setLoved(toggleLoved(h)); }}
                  title="Unlove"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                </button>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Hint — slides in from the left, lands at top-right */}
      <HintText delay={400}>
        easy peasy 🐓 . create nodes by typing and clicking! 
      </HintText>
    </div>
  );
}
