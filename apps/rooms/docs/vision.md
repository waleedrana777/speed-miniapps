# Rooms — Vision Document

*Captured 2026-04-07. Source: stream-of-consciousness founder notes.*

---

## Design North Star

**The app must feel like a toy — fun, candy-like — for adults. Feelings drive sales.**

Because we can't afford marketing production, the app itself is the presentation. That means **every section must be polished to the point where zooming into just that zone produces a compelling standalone video clip**. If a zone doesn't delight in isolation, it doesn't ship.

Rules:
- Candy-bright color, soft shadows, spring easings, micro-interactions.
- No "good enough" elements — each element earns its place by triggering a feeling.
- Incremental polishing, not sweeping rewrites — token budget is tight.
- Before shipping a feature: *does this trigger a positive feeling?* If no, cut it.

---

## The Core Why

This app exists to help people **not fall into the sympathy trap**. To connect with others and ease their way into life so they never fall into depression again.

Depression happens when you recoil into yourself. You forget that helping others gives you the agency that reminds you that you just need to be positive. You need to give before you attract help. Often, by helping others, you overcome your own depression.

> **Tagline candidate:** *"Boost people's mood through design."*

The product is a collaborative canvas where strangers gather around shared topics ("rooms"), drop short text thoughts as spatial notes, and see each other's cursors in real time. No accounts, no friction — just show up, type, ship a thought, help someone else.

---

## Target Audiences

- **Gaming + fun self-development audience** — people who grew up on games and now want to level up their real lives.
- **Notion-style power users** — people who think in structured thoughts but crave spontaneity.
- **Community builders** — people shaping Discord, Reddit, and similar communities who want better tooling for low-friction idea generation.
- **Creators in a slump** — artists, founders, coders looking for a jolt of creative juice.

The bet: these audiences are underserved by traditional "social" apps because those apps optimize for broadcast, not for mutual help.

---

## The Revolutionary Angle

Community-making is currently a mess of Discord servers and subreddits. The rooms app aims to **revolutionize that space as an idea-generation machine**.

### AI Central Nodes (future)

Rooms can have an AI-backed central node. A community can decide that its central node is *only* allowed to accept a narrow type of content — e.g., names of the latest open-source AI models. This is how the platform **self-moderates** and prevents the inevitable collapse into spam.

Example: an "AI Models" room only accepts notes that are valid model names. Anything else is auto-rejected at the central node. Result: high signal, zero moderation labor from the platform, self-sustaining quality.

### Community Rules Sidebar (future)

A right-side sidebar with **no background** (floating text only) that shows the community's rules. This is purely informational — owners define the rules, members read and follow them.

**Open question:** how do we decide who the owner is? First person to create the room? Vote-based? To be resolved.

### Shareable Rooms (future)

Notion-style shareable links. Two or more people share a common room with unlimited notes between them, edit the central node together, and build a library of rooms → effectively a flow-chart app.

---

## Marketing Video Concept

A **watch-dial style text animation**. Text rotates around a dial like the face of a watch. The dial flips and zooms into different features of the app bundle — modern music, sharp cuts, fast zooms, the app-marketing style that's currently trending.

The hook list cycles through aspirational thought fragments — the kinds of things people say to themselves when they're stuck or dreaming. The video shows: you type → you find a room → you connect → your creative juice comes back → your mood lifts.

### Hook Phrases (cycling on the onboard screen)

These appear on the main landing screen with an ease-in curve, hold a moment, then fade out. They exist to show prospects what kinds of people use the app:

- "I want to create a gaming app"
- "I want to get out of depression"
- "I want to build a billion-dollar company"
- "I want to build a gardening community"
- "I want to build a fashion app"
- "I want to get my creative juices going"
- "coffee is my favorite"
- "F1 Ferrari is my best watching hobby"
- "working on a project"
- "need users for my app"

This list will grow. Every new hook should feel like a plausible sentence someone would type into the landing search.

---

## Product Principles

1. **Mood lift over features.** Every design decision must raise the user's spirits, not just "work."
2. **Give before take.** The UX should push users toward contributing to rooms before consuming.
3. **Zero friction entry.** No signup. No onboarding flow. Type and go.
4. **Self-moderation by constraint.** Let room owners define narrow content rules so the platform never becomes a spam pool.
5. **Ephemeral feel, persistent value.** Cursors move, notes stay. Thoughts feel alive.

---

## What This Doc Is For

This captures the founder's intent so future iterations of the app — and future AI collaborators working on it — can reference the *why* without re-deriving it. When scope questions arise, check here first. When tempted to add a feature, ask: "does this serve the core why?"

---

## Backlog — Parked Ideas (do NOT build without explicit request)

These were raised in stream-of-consciousness brainstorming sessions. They're here so they're not lost, **not** so they're built next. Each one is scope-contained — pick one, scope it tight, then build.

### Conversations on nodes (Apr 2026)
Every note (node) can be clicked to open an inline thread. Multiple people reply with their own notes. The **owner of the node** can delete replies. The replies surface only after a node is already made (no inline comments during initial creation). The UI must stay a white sheet with no chrome — the conversation renders inline, not in a modal. Preserves the ephemeral canvas feel while enabling actual back-and-forth help.

### Abuse reporting (Apr 2026)
On hover over a node, show a small "report" button. Clicking captures: reporter IP, the reported note body, the room, and a timestamp. Entries flow into an admin dashboard only the owner can see. This is the self-moderation safety net for when constraint-based moderation (see "AI Central Nodes" above) isn't enough.

### Live typing indicators (Apr 2026)
On the home / onboard screen, show a handful of *other* people currently typing via a public connection pool — animated "..." WhatsApp-style dots that fade. Hovering reveals their partial text with a green "+" icon on the left that lets you jump into that community. Purpose: show that the network is alive without cluttering the main canvas. **Must be toggleable in Settings** (the founder wants to A/B the feature). Potential placement: a central discovery tab that only appears on hover or via an explicit button.

### Link autoformat in notes
When a user types a URL in a note, auto-detect it and render:
- A chain icon before the link (Figma style)
- The URL in blue
- The URL in a light-weight monospace font

Applies to all notes in rooms. No special parsing — just regex for http(s)://.

### Sponsor / ads slot
A small, tasteful ad/sponsor strip at the bottom of the app. **Release gradually** to cover LLM API costs. Must never interrupt or overlap the canvas. Hidden until donation revenue is clearly insufficient.

### Staggered watch-dial hooks
Evolution of `CreativeHooks`: each primary hook gets a secondary "follow-up" that rotates in like a watch dial (slide-up + fade). Example: "coffee is my favorite" → followed by "join for coffee tips". Communicates the power of rooms without walls of text. Visual > textual.

### Fast-track hooks
Short "here is how I do X" hook variants to demonstrate the value prop via aspirational personas. Examples: "here is how I fast-track game dev", "here is what helps me", "a live network where every member is alive and talking". A few are already shipped in `CreativeHooks.jsx`.

### Presentation mode
Optional toggle that scales root font-size (e.g., 1.4× or 1.6×) and slows hook cycling, so the app records well in small video frames (Reddit/TikTok vertical). Read the Presentation Problem section below before building this.

---

## The Presentation Problem (open question, Apr 2026)

> *"If I screen-recorded, the text is too small to read from a Reddit video small frame, making it hard for me to sell. How can we make the app present itself?"*

The founder wants the app to be its own presentation — no separate marketing video. The constraint: a minimal aesthetic means the text feels tiny in a 720×1280 cropped video frame.

**Options considered:**

1. **Zero-dev fix** — record at browser zoom 150–175%, crop to 9:16, done in 5 minutes. This is the ship-mode answer. Try this first before writing code.
2. **Presentation-mode toggle** — CSS variable that scales `font-size`, `cursor-text`, `note-text`, `central-node__text`, and `creative-hook` by ~1.5×. Slows `CreativeHooks` cycle (`HOLD_MS` 2600 → 4000). Opt-in via Settings. ~30 lines. Minimal drift.
3. **Dedicated marketing landing page** — separate route (e.g. `/pitch`) with a hero reel, big typography, hook auto-play, and a "Try the app" button. Doesn't pollute the product. Scope: a half-day build.
4. **Do nothing to the app** — the minimalism IS the product. Use external video software to zoom/highlight during edit. But the founder said the software aesthetic "lacks."

**Honest recommendation:** Try (1) first. If unsatisfied, build (2). Avoid (3) until there's real sign-up traffic, because it doubles the surface area to maintain. Avoid building new components purely for marketing — that's the trap.
