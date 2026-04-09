# Psychological metrics, micro-apps, and miniapps bootstrap

This document records the author’s words **verbatim** where requested, then adds only the minimum structure needed to act on them inside the `miniapps` framework.

---

## Verbatim: words from the author (exact)

> I want to make a screen where the people in that room are shown as an eye. So we have a flexbox flow of eyes. Each eye live looking different directions. Few of them blink. Then be able to show presence of audience in different apps through this visual experience.
>
> Then an energy app. You rate your energy from negative to positive daily for an year. A simple drag bar, each step is a pouch of energy. From orange to green. We detect how grateful you are hence how much superpower you are claiming from life.
>
> A focus calculator. How much stressed you are a drag handle. If high, you distracted yourself. Poor people -> tired -> no focus -> not able to think how they can get rich? Focus = high performance. 90% too tired to focus. If you are ever not thinking, it's because you are not focused. Your existence is tiredness. Your focus presence is rare. Which is like swimming with no arms. I want to measure all these things, the simple way.
>
> I don't want a UI. I want a compact extreme efficiency directed approach to making this plan possible. So many amazing calculating app ideas. Implementing UI consumes tokens leaving me exhasuting. I just want features with most efficient possible approach. Document what I wrote in exact words and this miniapps is the closest I know how I could develop such masterpieces from idea to psycological weapon apps in minutes. Like measuring how many toxic friends you have? Apps that make you question your ego blocked vision and unblurs you to practicality, how your speaking skills are keeping you low value, an app that tells you how you are a coward, not bold enough, bravery is a metric, how dreams are betrayals, how practicality wins because it champions reality and it's impossible to defeat a lesson learnt through practicality, an app that helps me measure all these scales, how curiosity is a weapon to stay poor limbo forever, how you you should learn to assert with voice, how cash is the only metric you should worry about, how your validation device in your brain is seeking energy and appears weakness to others, how dressing bad is a dagger in the stomach, how pleasure, goals, dreams, cope, unearnt pleasure are all distractions stealing from your goals, how studying how capturing human interests can get you to be a capable person? How bravery makes you lucky! How being a coward is a sure way to lose at life. How willingness to lose everything to win at the most important metric is the fastest way to win, how true focus and paying attention means not giving too many fucks to anybody or assigning importance to people or objects other than your desired objective? Understanding the board, leverage and incentives. How being predictable is death and a sure way to get abused. Like a way to measure and question everything, a super app? I can just search a tool. I can probably use Cursor. But I want super fast from words chain to a simple tool in seconds. Traditional tools require massive logic plumbing taking too much time and often UI bloats and reduces efficiency by 75 to 90% which is why I developed this miniapps framework but we must invent a tool bootstrap sequence and maybe a terminal like experience can help but thing is they should work, like words should appear on one screen, I click it. The whole tool opens. Micro-apps. Easy navigation. Made for me to focus when most people are tired overwhelmed by the trivialities of comfort distraction of thing they call life.

---

## Parsed feature intents (minimal UI, maximum leverage)

These map the verbatim block to **implementable units** without prescribing heavy chrome. Prefer: one screen, one interaction, local or `{prefix}_items` rows.

### 1. Room presence as eyes (flexbox)

- **Visual**: Flexbox flow of “eye” glyphs or minimal SVG/CSS eyes; each eye has independent gaze (CSS variables or small random/seeded offsets); subset runs a blink animation on a staggered interval.
- **Data**: Presence per “room” or per linked app — map `userId` / `session` → one eye state (online, idle, away) if you add realtime later.
- **Cross-app**: Same component reads a shared presence source (Supabase channel, or a single `rooms_presence` table) so “audience in different apps” is one feed, many surfaces.

### 2. Energy year (gratitude / “superpower” claim)

- **Input**: Once per day: discrete steps on a drag or keyboard (`1`–`n`), orange → green.
- **Storage**: 365 rows max per year: `{ day_key (YYYY-MM-DD), step_index, ts }` in a prefixed table or `localStorage` for zero-backend mode.
- **Logic**: “Grateful / superpower” is a **label you define on the scale** — no extra UI; optional one-line formula: e.g. rolling 7-day average printed as text.

### 3. Focus / stress calculator

- **Input**: Single dimension: stress or inverse focus (drag or number).
- **Output**: Derived copy or score — “high stress → self-distracted” as a rule you encode in one function, not a dashboard.
- **Philosophy**: The long-form narrative in the verbatim block stays in this doc or a string table; the **tool** only stores the number and timestamp.

---

## Super-app catalog (topics named in the verbatim block)

Each row is a candidate **micro-app**: one metric, one input, one persistence strategy.

| Topic | One-line metric idea |
|-------|----------------------|
| Toxic friends | Count or list + toxicity score 1–5 |
| Ego / practicality | Daily “ego vs practical action” tick |
| Speaking / value | Self-rate speech clarity or avoidance |
| Cowardice / bravery | Single bravery slider + optional note |
| Dreams vs practicality | Binary or scale: “dream hours” vs “execution hours” |
| Curiosity trap | Curiosity hours vs revenue/cash actions |
| Voice / assertion | Count of assertive conversations logged |
| Cash | Daily cash in — single number |
| Validation seeking | Urge-to-post or approval-seeking incidents |
| Dressing / presentation | Self-score or binary “effort today” |
| Distractions | Pleasure / cope / unearned pleasure — quick tallies |
| Human interest / capability | Study minutes on “what people want” |
| Predictability | Self-rate “how predictable was I today” |
| Board / leverage / incentives | Free text or 0–3 checklist |

None of these require bespoke UI libraries — only a **scale + storage + optional one string**.

---

## Why miniapps fits (author’s framing)

- **Traditional apps**: Large logic plumbing + UI → high token and time cost; author estimates **75–90% efficiency loss** to UI bloat.
- **Goal**: **Words → working tool in seconds**: a chain of intent becomes a minimal surface, not a product design exercise.
- **miniapps** (this repo): Shared Supabase, shared aesthetic, tiny component set — see `MATRIX.md` — so new tools stay small and composable.

---

## Tool bootstrap sequence (invent — proposed)

A repeatable sequence so each new idea does not reinvent structure:

1. **Name** — 4-letter prefix for tables (`ener`, `focs`, `room`, etc.).
2. **One sentence spec** — metric name, input type, output type.
3. **Scaffold** — `gen.sh` or copy `_base/` app; single route, one view file.
4. **Data** — `localStorage` first; promote to `{prefix}_items` when you need sync.
5. **Entry** — Add one line to the **launcher index** (see below).
6. **Ship** — `npm run build`; static deploy.

No extra screens unless the spec demands it.

---

## Launcher pattern: “words on one screen, click opens tool”

**Intent**: One parent screen lists **labels** (the “words chain”). Clicking a row loads that micro-app’s bundle or route — **terminal-like** in spirit: sparse, fast, no decoration.

Implementation options (pick one per repo state):

- **Static index.html** — `<ul>` of links to `/apps/energy/index.html`, etc.
- **Vite multi-page** — Multiple entries in `vite.config.js`, each app a small chunk.
- **Single SPA shell** — Hash routes: `#/energy`, `#/focus`; list screen is default `#/`.

The “terminal” variant: monospace list + keyboard shortcuts (`j`/`k`/`Enter`) — still minimal HTML/CSS.

---

## Efficiency rules (aligned with MATRIX)

- Default: **no borders, no shadows, no gradients** — white space carries structure.
- **Five components max** — `btn`, `input`, `card`, `list`, `modal` — reuse only these until a feature truly needs more.
- Prefer **vanilla or one React file** per micro-app to keep read/edit token cost flat.
- **Document strings** (philosophy, copy) live in markdown or a `.json` — not scattered in JSX.

---

## Built tools (implemented)

Under `apps/practical_toy_weapons/`: **eyes**, **energy**, **focus** (stress manager), **conversation**, **boundaries**, **present**, **listening**, **scales** (15 sliders), **arsenal** (counts + cash note). Launcher: `index.html`. Hub lists **only** that launcher (not each page); the card grid is `index.html`. Supabase prefixes optional later (`ener_`, `focs_`, etc.).

---

## Related

- `MATRIX.md` — table prefixes, aesthetic, scaffolding rules.
- `apps/rooms/docs/vision.md` — rooms product vision (if presence ties to rooms).
