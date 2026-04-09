# Rooms — Onboarding Flow & Central Node Design

## Overview

Redesign the rooms app entry experience and room canvas. Two major changes:
1. A new onboarding view that demonstrates the app flow without UI chrome
2. A central topic node in rooms with all user notes linking back to it

Stack: React 19, D3 7, Supabase (existing), Vite 8. No new dependencies.

## File Structure

```
src/
  App.jsx                — routes OnboardView ↔ RoomView
  supa.js                — unchanged
  index.css              — global styles + keyframes
  onboard/
    OnboardView.jsx      — first-screen orchestrator, state machine
    CursorOrbit.jsx      — dot + pulsing orbit ring (reused in search spinner)
    GhostCursors.jsx     — 3-4 fake typing cursors (prop animations)
    SearchAnimation.jsx  — orbit spinner + status text
  room/
    RoomView.jsx         — refactored from current, delegates to CentralNode
    CentralNode.jsx      — topic node at graph center, visual identity
```

## Screen 1: OnboardView

### State Machine

```
IDLE → TYPING → SEARCHING → ENTERING
```

**IDLE**
- Blank canvas, no UI elements
- Ghost cursors (3-4) animate at staggered intervals showing example problem text
- User's cursor has a CursorOrbit: 8px black dot + ring that scales 1→2x and fades, loops every 1.5s
- Grey hint text "start typing here" centered, faded (#ccc, 18px, weight 700)

**TYPING**
- First keypress: hint fades out, ghost cursors fade out (300ms transition)
- Text follows cursor position (existing behavior, reused)
- CursorOrbit stays on cursor

**SEARCHING**
- Triggered by clicking canvas while text exists
- SearchAnimation takes center screen
- CursorOrbit reused at 2x scale, faster pulse (1s loop)
- Text: "searching for conversations with" + bold quoted user text
- Status line updates: "checking rooms..." → "found: [title]" or "creating new space..."
- Calls brain API with typed text (separated from RoomView search logic)
- If match found: brief pause, enter room
- If no match: auto-create room, enter room

**ENTERING**
- Quick fade transition (200ms)
- Calls `onEnterRoom(room)` to App.jsx which swaps to RoomView

### Component: CursorOrbit

- Props: `size` (default 8), `color` (default '#000'), `speed` (default 1.5s), `className`
- Renders: filled circle + absolutely positioned ring
- Ring animation: CSS `scale(1) opacity(0.3)` → `scale(2) opacity(0)`, loops at `speed`
- Pure CSS, no JS animation frames
- Reused: on cursor (8px, black, 1.5s), in search (16px, black, 1s), on central node (6px, purple, 1.2s)

### Component: GhostCursors

- Hardcoded array of 3-4 ghosts:
  - `{ text: "feeling stuck at work...", color: "#FF6B6B", x: "15%", y: "25%", delay: 0 }`
  - `{ text: "can't focus on anything...", color: "#4ECDC4", x: "65%", y: "40%", delay: 1.2 }`
  - `{ text: "lonely in a new city", color: "#DDA0DD", x: "30%", y: "70%", delay: 2.5 }`
  - `{ text: "overthinking everything", color: "#45B7D1", x: "70%", y: "65%", delay: 0.8 }`
- Each ghost: colored CursorOrbit + text typed via CSS `steps()` width animation
- Staggered fade-in via `animation-delay`
- Props: `visible` (boolean) — fades all out when false

### Component: SearchAnimation

- Props: `query`, `status` ('searching' | 'found' | 'creating'), `roomTitle`
- Centered on screen, replaces ghost cursors
- CursorOrbit at 2x with 1s speed
- Three text lines:
  1. "searching for conversations with" (14px, #999)
  2. `"${query}"` (18px, #000, weight 900)
  3. Status: "checking rooms..." / "found: ${roomTitle}" / "creating new space..." (12px, #bbb)
- Fade-in entrance (200ms)

### Search Logic (OnboardView-owned, not shared with RoomView)

1. Take user's typed text
2. Fetch all rooms via `rooms.list()`
3. Local filter: score by title/tags/summary match (same algorithm as RoomView but owned separately)
4. If local match: set status 'found', pause 800ms, enter room
5. If no local match: call brain API `POST /room-brain` with `{ action: 'cluster', rooms: [...] }`, match query against cluster names/descriptions
6. If semantic match: set status 'found', pause 800ms, enter room
7. If no match at all: set status 'creating', create room via `rooms.create()`, tag via brain in background, enter room
8. This logic lives entirely in OnboardView — RoomView's search overlay remains independent

## Screen 2: RoomView (Modified)

### Central Node

- When entering a room, a central node is created as the first node in the D3 simulation
- Pinned at viewport center: `fx = window.innerWidth / 2`, `fy = window.innerHeight / 2`
- Visual identity: orange text (#FF8A00), same font/weight as other notes
- Two animation modes (both built, C is default):
  - **Mode A — Electric Jitter**: CSS `transform: translate()` jitter at 0.15s interval, subtle sub-pixel vibration
  - **Mode C — Breathing Glow (default)**: `text-shadow` with orange glow that pulses via CSS animation, 2.5s loop
- Purple CursorOrbit (6px, #5856D6, 1.2s speed) positioned top-left of central node text
- Switching between A and C: single constant `CENTRAL_NODE_MODE = 'glow'` in CentralNode.jsx

### D3 Force Graph Changes

- Central node is added as `nodes[0]` with `fx`/`fy` pinned
- Every user note gets a force link to the central node (not sequential chain)
- Links: `d3.forceLink()` connecting each note → central node
- Force config: charge -60, collision 90, center gravity removed (central node replaces it)

### Floaty Nodes

- All non-central notes get a CSS `float` animation: gentle vertical sway
- `@keyframes float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }`
- Duration: 3-5s randomized per node, `ease-in-out`, infinite
- Applied via inline style with random duration to avoid synchronized bobbing

### Other RoomView Changes

- Remove auto-create-first-room logic from `useEffect` (OnboardView handles entry)
- Keep: real-time cursors, note pinning, broadcast, sidebar, in-room search overlay
- `leaveRoom()` navigates back to OnboardView (via App.jsx callback)

## App.jsx Routing

```
currentRoom === null → <OnboardView onEnterRoom={setCurrentRoom} />
currentRoom !== null → <RoomView room={currentRoom} myId={myId} onLeave={() => setCurrentRoom(null)} />
```

No router library. Simple state toggle.

## CSS Organization

All keyframes in `index.css`:
- `@keyframes orbit` — ring scale+fade for CursorOrbit
- `@keyframes jitter` — sub-pixel vibration for central node mode A
- `@keyframes glow` — text-shadow pulse for central node mode C
- `@keyframes float` — gentle vertical sway for note nodes
- `@keyframes typewriter` — CSS steps() for ghost cursor text
- `@keyframes fadeIn/fadeOut` — standard transitions
- Existing keyframes (`spin`, `pinDrop`, `pulse`, `canvasIn`, `fadeUp`) preserved

## Data Flow

```
App.jsx
  ├── OnboardView (no room)
  │     ├── GhostCursors (prop animations)
  │     ├── CursorOrbit (on mouse)
  │     └── SearchAnimation (on click)
  │           └── calls brain API → finds/creates room → onEnterRoom()
  │
  └── RoomView (has room)
        ├── CentralNode (room.title, pinned center)
        ├── Note nodes (floaty, linked to center)
        ├── D3 force simulation
        ├── Real-time cursors
        └── Sidebar + search overlay (existing)
```

## Error Handling

- Brain API fail during onboard search: fall back to local title match, then auto-create
- Supabase auth fail: existing fallback (crypto.randomUUID)
- No new error states introduced

## What's NOT Changing

- `supa.js` — all CRUD and subscriptions unchanged
- Brain API contract — same endpoints, same actions
- Real-time cursor broadcasting
- Note pinning mechanics (click to place)
- Sidebar and room history
- Search overlay within rooms (separate from onboard search)
