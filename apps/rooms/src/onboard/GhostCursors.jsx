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
