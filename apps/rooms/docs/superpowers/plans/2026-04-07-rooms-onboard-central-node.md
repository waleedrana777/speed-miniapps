# Rooms Onboarding & Central Node — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an onboarding canvas that demonstrates the app flow (ghost cursors, inline search animation, auto-room-creation) and redesign the room graph to radiate from a central topic node.

**Architecture:** New `OnboardView` component with state machine (IDLE→TYPING→SEARCHING→ENTERING) owns the first-screen experience. `RoomView` gets a pinned central node with D3 force links. Shared `CursorOrbit` component reused across both views. App.jsx toggles between views via state.

**Tech Stack:** React 19, D3 7, Supabase (existing), Vite 8. No new dependencies.

---

### Task 1: CSS Keyframes & Shared Styles

**Files:**
- Modify: `src/index.css`

- [ ] **Step 1: Add new keyframes to index.css**

Append these keyframes and classes after the existing styles (do NOT remove any existing CSS):

```css
/* ── Orbit animation (CursorOrbit) ── */
@keyframes orbit{0%{transform:scale(1);opacity:0.3}100%{transform:scale(2);opacity:0}}

/* ── Electric jitter (central node mode A) ── */
@keyframes jitter{0%,100%{transform:translate(0,0)}25%{transform:translate(-0.5px,0.3px)}50%{transform:translate(0.4px,-0.5px)}75%{transform:translate(-0.3px,-0.2px)}}

/* ── Breathing glow (central node mode C — default) ── */
@keyframes glow{0%,100%{text-shadow:0 0 8px rgba(255,138,0,0.2),0 0 20px rgba(255,138,0,0.08)}50%{text-shadow:0 0 16px rgba(255,138,0,0.4),0 0 40px rgba(255,138,0,0.15)}}

/* ── Floaty sway for note nodes ── */
@keyframes floaty{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}

/* ── Typewriter for ghost cursors ── */
@keyframes typewriter{from{width:0}to{width:100%}}

/* ── Fade transitions ── */
@keyframes fadeOut{from{opacity:1}to{opacity:0}}

/* ── Onboard canvas ── */
.onboard-canvas{position:fixed;inset:0;width:100%;height:100%;outline:none;cursor:none}

/* ── Cursor orbit ── */
.cursor-orbit{position:relative;display:inline-block}
.cursor-orbit__dot{border-radius:50%}
.cursor-orbit__ring{position:absolute;border-radius:50%;animation:orbit var(--orbit-speed,1.5s) ease-out infinite}

/* ── Ghost cursors ── */
.ghost-cursors{position:fixed;inset:0;pointer-events:none;z-index:10;transition:opacity 0.3s}
.ghost-cursors.hidden{opacity:0}
.ghost{position:absolute;display:flex;align-items:center;gap:8px;opacity:0;animation:fadeIn 0.8s ease-out forwards}
.ghost__text{font-size:14px;font-weight:700;overflow:hidden;white-space:nowrap;animation:typewriter 2.5s steps(30,end) forwards}

/* ── Onboard hint ── */
.onboard-hint{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);font-size:18px;font-weight:700;color:#ccc;pointer-events:none;z-index:5;transition:opacity 0.3s}
.onboard-hint.hidden{opacity:0}

/* ── Search animation ── */
.search-anim{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:100;animation:fadeIn 0.2s ease-out}
.search-anim__label{font-size:14px;color:#999;margin-top:24px}
.search-anim__query{font-size:18px;font-weight:900;color:#000;letter-spacing:-0.3px;margin-top:4px}
.search-anim__status{font-size:12px;color:#bbb;margin-top:16px}

/* ── Central node ── */
.central-node{position:absolute;pointer-events:none;z-index:10}
.central-node__text{font-size:20px;font-weight:900;letter-spacing:-0.5px;color:#FF8A00;white-space:pre-wrap;max-width:280px;line-height:1.4}
.central-node--glow .central-node__text{animation:glow 2.5s ease-in-out infinite}
.central-node--jitter .central-node__text{animation:jitter 0.15s infinite}
.central-node__orbit{position:absolute;top:-4px;left:-4px}

/* ── Floaty note pins ── */
.note-pin.floaty{animation:pinDrop 0.5s cubic-bezier(0.34,1.56,0.64,1) both,floaty var(--float-dur,4s) ease-in-out infinite 0.5s}
```

- [ ] **Step 2: Verify existing styles are untouched**

Open the app in browser, confirm existing loader spinner still works. No visual regressions.

- [ ] **Step 3: Commit**

```bash
git add src/index.css
git commit -m "style: add keyframes for orbit, jitter, glow, floaty, and onboard components"
```

---

### Task 2: CursorOrbit Component

**Files:**
- Create: `src/onboard/CursorOrbit.jsx`

- [ ] **Step 1: Create the component**

```jsx
export default function CursorOrbit({ size = 8, color = '#000', speed = 1.5, className = '' }) {
  const half = size / 2;
  const ringSize = size * 2.5;
  const ringOffset = -(ringSize - size) / 2;

  return (
    <span className={`cursor-orbit ${className}`} style={{ width: size, height: size }}>
      <span
        className="cursor-orbit__dot"
        style={{ width: size, height: size, background: color, display: 'block' }}
      />
      <span
        className="cursor-orbit__ring"
        style={{
          width: ringSize,
          height: ringSize,
          top: ringOffset,
          left: ringOffset,
          border: `1.5px solid ${color}`,
          '--orbit-speed': `${speed}s`,
        }}
      />
    </span>
  );
}
```

- [ ] **Step 2: Verify it renders**

Temporarily import in App.jsx, render `<CursorOrbit />` on screen, confirm dot + pulsing ring appears. Remove the temporary import after confirming.

- [ ] **Step 3: Commit**

```bash
git add src/onboard/CursorOrbit.jsx
git commit -m "feat: CursorOrbit component — dot with pulsing ring animation"
```

---

### Task 3: GhostCursors Component

**Files:**
- Create: `src/onboard/GhostCursors.jsx`

- [ ] **Step 1: Create the component**

```jsx
import CursorOrbit from './CursorOrbit';

const GHOSTS = [
  { text: 'feeling stuck at work...', color: '#FF6B6B', x: '15%', y: '25%', delay: 0 },
  { text: "can't focus on anything...", color: '#4ECDC4', x: '65%', y: '40%', delay: 1.2 },
  { text: 'lonely in a new city', color: '#DDA0DD', x: '30%', y: '70%', delay: 2.5 },
  { text: 'overthinking everything', color: '#45B7D1', x: '70%', y: '65%', delay: 0.8 },
];

export default function GhostCursors({ visible }) {
  return (
    <div className={`ghost-cursors ${visible ? '' : 'hidden'}`}>
      {GHOSTS.map((g, i) => (
        <div
          key={i}
          className="ghost"
          style={{
            left: g.x,
            top: g.y,
            animationDelay: `${g.delay}s`,
          }}
        >
          <CursorOrbit size={8} color={g.color} speed={2} />
          <span
            className="ghost__text"
            style={{
              color: g.color,
              animationDelay: `${g.delay + 0.5}s`,
            }}
          >
            {g.text}
          </span>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Verify ghost cursors animate**

Temporarily import in App.jsx, render `<GhostCursors visible={true} />` on a blank div. Confirm 4 ghosts appear staggered with typing animation and orbit dots. Remove temporary import.

- [ ] **Step 3: Commit**

```bash
git add src/onboard/GhostCursors.jsx
git commit -m "feat: GhostCursors — 4 fake typing cursors with staggered animations"
```

---

### Task 4: SearchAnimation Component

**Files:**
- Create: `src/onboard/SearchAnimation.jsx`

- [ ] **Step 1: Create the component**

```jsx
import CursorOrbit from './CursorOrbit';

export default function SearchAnimation({ query, status, roomTitle }) {
  const statusText =
    status === 'found' ? `found: ${roomTitle}` :
    status === 'creating' ? 'creating new space...' :
    'checking rooms...';

  return (
    <div className="search-anim">
      <CursorOrbit size={16} color="#000" speed={1} />
      <div className="search-anim__label">searching for conversations with</div>
      <div className="search-anim__query">"{query}"</div>
      <div className="search-anim__status">{statusText}</div>
    </div>
  );
}
```

- [ ] **Step 2: Verify search animation renders**

Temporarily render `<SearchAnimation query="feeling stuck" status="searching" roomTitle="" />` in App.jsx. Confirm centered layout with orbit spinner, label, query, and status. Remove temporary import.

- [ ] **Step 3: Commit**

```bash
git add src/onboard/SearchAnimation.jsx
git commit -m "feat: SearchAnimation — orbit spinner with search status text"
```

---

### Task 5: OnboardView — State Machine & Full Flow

**Files:**
- Create: `src/onboard/OnboardView.jsx`

- [ ] **Step 1: Create the OnboardView component**

```jsx
import { useState, useRef, useEffect } from 'react';
import CursorOrbit from './CursorOrbit';
import GhostCursors from './GhostCursors';
import SearchAnimation from './SearchAnimation';
import { rooms, supabase, SUPA_KEY } from '../supa';

const BRAIN_URL = 'https://ayzmbwrzrvjcnkbbzbwm.supabase.co/functions/v1/room-brain';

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
    if (e.key === 'Enter') { e.preventDefault(); setText(p => p + '\n'); return; }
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
      // Layer 1: local filter
      const allRooms = await rooms.list();
      const lower = query.toLowerCase();
      const words = lower.split(/\s+/);

      const scored = allRooms.map(r => {
        let score = 0;
        const title = (r.title || '').toLowerCase();
        const tags = (r.tags || []).map(t => t.toLowerCase());
        const summary = (r.summary || '').toLowerCase();
        if (title === lower) score += 100;
        else if (title.includes(lower)) score += 50;
        words.forEach(w => { if (tags.some(t => t.includes(w))) score += 30; });
        if (summary.includes(lower)) score += 20;
        words.forEach(w => { if (summary.includes(w)) score += 10; });
        return { ...r, score };
      }).filter(r => r.score > 0).sort((a, b) => b.score - a.score);

      if (scored.length > 0) {
        setSearchStatus('found');
        setFoundTitle(scored[0].title);
        setTimeout(() => enterRoom(scored[0]), 800);
        return;
      }

      // Layer 2: brain semantic search
      const session = (await supabase.auth.getSession()).data.session;
      const res = await fetch(BRAIN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
          'apikey': SUPA_KEY,
        },
        body: JSON.stringify({
          action: 'cluster',
          rooms: allRooms.map(r => ({
            title: r.title, tags: r.tags, summary: r.summary, body: r.body?.slice(0, 60),
          })),
        }),
      });
      const clusters = await res.json();
      const matching = (clusters || []).filter(c =>
        c.name?.toLowerCase().includes(lower) ||
        c.description?.toLowerCase().includes(lower) ||
        words.some(w => c.name?.toLowerCase().includes(w))
      );
      const matchedTitles = matching.flatMap(c => c.room_titles || []);
      const semanticMatch = allRooms.find(r => matchedTitles.includes(r.title));

      if (semanticMatch) {
        setSearchStatus('found');
        setFoundTitle(semanticMatch.title);
        setTimeout(() => enterRoom(semanticMatch), 800);
        return;
      }

      // No match — auto-create
      await createAndEnter(query);
    } catch {
      // Brain fail — auto-create
      await createAndEnter(query);
    }
  }

  async function createAndEnter(title) {
    setSearchStatus('creating');
    const room = await rooms.create({ title, body: '', ts: new Date().toISOString() });
    setFoundTitle(title);

    // Brain tag in background
    supabase.auth.getSession().then(({ data: { session } }) => {
      fetch(BRAIN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
          'apikey': SUPA_KEY,
        },
        body: JSON.stringify({ action: 'tag', title, body: '' }),
      }).then(r => r.json()).then(result => {
        if (result.tags) rooms.update(room.id, { tags: result.tags, summary: result.summary || '' });
      }).catch(() => {});
    });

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

      <div className={`onboard-hint ${showHint ? '' : 'hidden'}`}>start typing here</div>

      {/* User cursor with orbit */}
      {!showSearch && (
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
```

- [ ] **Step 2: Verify the full onboard flow**

Open in browser. Confirm:
1. Ghost cursors appear with staggered typing
2. Hint text visible, grey, centered
3. Cursor has orbit dot following mouse
4. Typing shows text at cursor, ghosts and hint fade
5. Click triggers search animation centered on screen
6. Search finds or creates a room (check Supabase dashboard)

- [ ] **Step 3: Commit**

```bash
git add src/onboard/OnboardView.jsx
git commit -m "feat: OnboardView — state machine with ghost cursors, inline search, auto-create"
```

---

### Task 6: CentralNode Component

**Files:**
- Create: `src/room/CentralNode.jsx`

- [ ] **Step 1: Create the component**

```jsx
import CursorOrbit from '../onboard/CursorOrbit';

const CENTRAL_NODE_MODE = 'glow'; // 'glow' (breathing) or 'jitter' (electric)

export default function CentralNode({ title, x, y }) {
  const modeClass = CENTRAL_NODE_MODE === 'glow' ? 'central-node--glow' : 'central-node--jitter';

  return (
    <div className={`central-node ${modeClass}`} style={{ left: x, top: y, transform: 'translate(-50%, -50%)' }}>
      <div className="central-node__orbit">
        <CursorOrbit size={6} color="#5856D6" speed={1.2} />
      </div>
      <div className="central-node__text">{title}</div>
    </div>
  );
}
```

- [ ] **Step 2: Verify both modes**

Temporarily change `CENTRAL_NODE_MODE` to `'jitter'`, confirm electric vibration. Change back to `'glow'`, confirm breathing orange glow. Purple orbit dot visible top-left.

- [ ] **Step 3: Commit**

```bash
git add src/room/CentralNode.jsx
git commit -m "feat: CentralNode — orange topic node with glow/jitter modes and purple orbit"
```

---

### Task 7: Refactor RoomView — Central Node & Floaty Notes

**Files:**
- Move: `src/RoomView.jsx` → `src/room/RoomView.jsx`
- Modify: `src/room/RoomView.jsx`

- [ ] **Step 1: Move RoomView to room/ directory**

```bash
mv src/RoomView.jsx src/room/RoomView.jsx
```

- [ ] **Step 2: Update imports in RoomView.jsx**

Change the supa import path since the file moved one level deeper:

```jsx
// Old:
import { supabase, notes, rooms, SUPA_KEY } from './supa';
// New:
import { supabase, notes, rooms, SUPA_KEY } from '../supa';
```

- [ ] **Step 3: Add CentralNode import and room prop**

At the top of RoomView.jsx, add the import:

```jsx
import CentralNode from './CentralNode';
```

Change the component signature to receive room as a prop instead of managing it internally. Replace:

```jsx
export default function RoomView({ myId }) {
```

With:

```jsx
export default function RoomView({ myId, room, onLeave }) {
```

- [ ] **Step 4: Remove internal room state and replace with props**

Remove these state declarations:

```jsx
const [currentRoom, setCurrentRoom] = useState(null);
```

And the search-related state:

```jsx
const [searchOpen, setSearchOpen] = useState(false);
const [searchQuery, setSearchQuery] = useState('');
const [searchResults, setSearchResults] = useState([]);
const [searchLoading, setSearchLoading] = useState(false);
```

And sidebar state:

```jsx
const [sidebarOpen, setSidebarOpen] = useState(false);
const [history, setHistory] = useState(getHistory());
```

Replace all references to `currentRoom` with `room` throughout the file. Replace `leaveRoom()` function body with:

```jsx
function leaveRoom() {
  onLeave();
}
```

- [ ] **Step 5: Remove auto-create-first-room useEffect**

Delete entirely:

```jsx
useEffect(() => {
  (async () => {
    const all = await rooms.list();
    if (all.length === 0) {
      const room = await rooms.create({ title: 'general', body: '', ts: new Date().toISOString() });
      enterRoom(room);
    }
  })();
}, []);
```

- [ ] **Step 6: Remove search overlay, search logic, sidebar, and related functions**

Delete these functions entirely:
- `openSearch()`
- `closeSearch()`
- `handleSearchInput()`
- `searchBrain()`
- `handleSearchKeyDown()`
- `createAndShowRoom()`
- `enterRoom()`

Delete `allRoomsRef`, `searchRef`, `searchTimer` refs.

Delete the `getHistory`, `addHistory` functions and `HISTORY_KEY` constant at the top of the file.

Remove from JSX:
- The entire `{searchLoading && ...}` spinner overlay block
- The entire `{searchOpen && ...}` search overlay block
- The entire `{/* Sidebar trigger */}` and `{/* Sidebar */}` blocks

- [ ] **Step 7: Update room subscription useEffect to use room prop**

Replace:

```jsx
useEffect(() => {
  if (!currentRoom) { setRoomNotes([]); setNoteCount(0); return; }
  loadNotes();
  noteSubRef.current = notes.subscribe(currentRoom.id, () => loadNotes());
  joinRealtime();
  addHistory(currentRoom);
  setHistory(getHistory());
  return () => {
    if (noteSubRef.current) supabase.removeChannel(noteSubRef.current);
    if (channelRef.current) supabase.removeChannel(channelRef.current);
  };
}, [currentRoom?.id]);
```

With:

```jsx
useEffect(() => {
  loadNotes();
  noteSubRef.current = notes.subscribe(room.id, () => loadNotes());
  joinRealtime();
  return () => {
    if (noteSubRef.current) supabase.removeChannel(noteSubRef.current);
    if (channelRef.current) supabase.removeChannel(channelRef.current);
  };
}, [room.id]);
```

- [ ] **Step 8: Update handleClick — remove search/sidebar guards**

Replace:

```jsx
function handleClick() {
  if (searchOpen || sidebarOpen) return;
  if (currentRoom && myText.trim()) {
    if (noteCount >= MAX_NOTES) return;
    placeNote();
    return;
  }
  if (!currentRoom) {
    openSearch();
    return;
  }
}
```

With:

```jsx
function handleClick() {
  if (myText.trim()) {
    if (noteCount >= MAX_NOTES) return;
    placeNote();
    return;
  }
}
```

- [ ] **Step 9: Update focus useEffect — remove search/sidebar conditions**

Replace:

```jsx
useEffect(() => {
  if (searchOpen || sidebarOpen) return;
  const keepFocus = () => { if (canvasRef.current) canvasRef.current.focus(); };
  keepFocus();
  window.addEventListener('mouseup', keepFocus);
  return () => window.removeEventListener('mouseup', keepFocus);
}, [searchOpen, sidebarOpen]);
```

With:

```jsx
useEffect(() => {
  const keepFocus = () => { if (canvasRef.current) canvasRef.current.focus(); };
  keepFocus();
  window.addEventListener('mouseup', keepFocus);
  return () => window.removeEventListener('mouseup', keepFocus);
}, []);
```

- [ ] **Step 10: Update handleKeyDown — remove searchOpen guard**

Replace:

```jsx
function handleKeyDown(e) {
  if (searchOpen) return;
  if (e.key === 'Escape') {
    if (myText) { setMyText(''); return; }
    if (currentRoom) { leaveRoom(); return; }
    return;
  }
```

With:

```jsx
function handleKeyDown(e) {
  if (e.key === 'Escape') {
    if (myText) { setMyText(''); return; }
    leaveRoom();
    return;
  }
```

- [ ] **Step 11: Modify D3 simulation to use central node with radial links**

Replace the `runSimulation` function:

```jsx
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
```

- [ ] **Step 12: Update drawLinks to draw radial links from central node**

Replace the `drawLinks` function:

```jsx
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
```

- [ ] **Step 13: Add CentralNode and floaty class to JSX**

In the return JSX, add CentralNode right after the SVG element:

```jsx
<CentralNode title={room.title} x={window.innerWidth / 2} y={window.innerHeight / 2} />
```

Update the note-pin rendering to add floaty animation with random duration:

Replace:

```jsx
{roomNotes.map(n => (
  <div key={n.id} className="note-pin" style={{ left: n.x, top: n.y }}>
    <div className="note-text">{n.body}</div>
  </div>
))}
```

With:

```jsx
{roomNotes.map((n, i) => (
  <div
    key={n.id}
    className="note-pin floaty"
    style={{ left: n.x, top: n.y, '--float-dur': `${3 + (i % 5) * 0.5}s` }}
  >
    <div className="note-text">{n.body}</div>
  </div>
))}
```

- [ ] **Step 14: Update hint text for room view**

Replace:

```jsx
<div ref={hintRef} className="hint">
  {currentRoom ? 'type · click to pin · esc to leave' : 'type · click to find a room'}
</div>
```

With:

```jsx
<div ref={hintRef} className="hint">type · click to pin · esc to leave</div>
```

- [ ] **Step 15: Verify RoomView renders with central node**

Open browser, enter a room. Confirm:
1. Central orange node at center with purple orbit and breathing glow
2. Notes link radially to central node
3. Notes have gentle floaty sway
4. Typing + click to pin still works
5. Esc returns to onboard view
6. No sidebar, no search overlay

- [ ] **Step 16: Commit**

```bash
git add src/room/RoomView.jsx src/room/CentralNode.jsx
git commit -m "feat: RoomView — central topic node, radial D3 links, floaty notes, remove search/sidebar"
```

---

### Task 8: Update App.jsx — Route Between Views

**Files:**
- Modify: `src/App.jsx`

- [ ] **Step 1: Update App.jsx to route between OnboardView and RoomView**

Replace the entire file content:

```jsx
import { useState, useEffect } from 'react';
import { anonAuth } from './supa';
import OnboardView from './onboard/OnboardView';
import RoomView from './room/RoomView';

export default function App() {
  const [myId, setMyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentRoom, setCurrentRoom] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const user = await anonAuth();
        setMyId(user?.id || crypto.randomUUID());
      } catch {
        setMyId(crypto.randomUUID());
      }
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="loader"><div className="spinner" /></div>;

  if (!currentRoom) {
    return <OnboardView onEnterRoom={setCurrentRoom} />;
  }

  return <RoomView myId={myId} room={currentRoom} onLeave={() => setCurrentRoom(null)} />;
}
```

- [ ] **Step 2: Delete old RoomView.jsx from src root (if not already moved)**

```bash
# Only if the old file still exists at the root
rm -f src/RoomView.jsx
```

- [ ] **Step 3: Verify full app flow end-to-end**

Open browser. Confirm:
1. Onboard view loads → ghost cursors, hint, orbit cursor
2. Type text → ghosts fade, text follows cursor
3. Click → search animation → finds/creates room → enters room
4. Room shows central node, can pin notes, notes link to center
5. Esc → back to onboard view
6. Repeat flow works

- [ ] **Step 4: Commit**

```bash
git add src/App.jsx
git commit -m "feat: App.jsx routes OnboardView ↔ RoomView via room state"
```

---

### Task 9: Final Polish & Cleanup

**Files:**
- Modify: `src/index.css` (if any tweaks needed)
- Delete: `src/RoomView.jsx` (if still exists)

- [ ] **Step 1: Remove any dead references**

Search for any remaining imports of the old `RoomView` path or removed functions. Fix if found.

- [ ] **Step 2: Test edge cases**

1. Empty text + click → should not trigger search (only typing phase)
2. Escape during typing → clears text, returns to idle
3. Brain API timeout → should auto-create room (error fallback)
4. Multiple rapid clicks during search → should not duplicate room creation
5. Window resize → central node stays centered

- [ ] **Step 3: Commit any fixes**

```bash
git add -A
git commit -m "chore: cleanup dead references and polish edge cases"
```

- [ ] **Step 4: Push**

```bash
git push
```
