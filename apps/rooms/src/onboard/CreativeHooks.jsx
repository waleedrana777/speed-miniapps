import { useEffect, useState } from 'react';

// Aspirational hook phrases — list grows over time.
// See docs/vision.md for the narrative behind these.
const HOOKS = [
  { text: 'I want to create a gaming app', color: '#FF6B6B' },
  { text: 'I want to get out of depression', color: '#5856D6' },
  { text: 'I want to build a billion-dollar company', color: '#34C759' },
  { text: 'I want a gardening community', color: '#66BB6A' },
  { text: 'hmm, build a fashion board?', color: '#EC407A' },
  { text: 'I want to get my creative juices going', color: '#F7DC6F' },
  { text: 'coffee is my favorite', color: '#A1887F' },
  { text: 'join for coffee tips', color: '#8D6E63' },
  { text: 'F1 Ferrari is my best watching hobby', color: '#E53935' },
  { text: 'working on a project', color: '#45B7D1' },
  { text: 'new city, vibes?', color: '#FF8A65' },
  { text: 'here is what helps me', color: '#26A69A' },
  { text: 'a live network where every member is alive and talking', color: '#7E57C2' },
  { text: 'here is how I fast-track game dev', color: '#FFA726' },
  { text: 'been thinking this idea', color: '#FFA726' },
  
];

// Safe zones that avoid the center hint, ghost cursors (15/25, 65/40, 30/70, 70/65),
// the top bar, and the top-right donate/settings cluster.
const ZONES = [
  { x: '8%',  y: '12%' },
  { x: '42%', y: '18%' },
  { x: '10%', y: '48%' },
  { x: '82%', y: '22%' },
  { x: '84%', y: '52%' },
  { x: '8%',  y: '84%' },
  { x: '45%', y: '88%' },
  { x: '78%', y: '82%' },
];

const HOLD_MS = 2600;      // how long each hook stays fully visible
const TRANSITION_MS = 700;  // ease-in + ease-out duration
const GAP_MS = 250;         // pause between hooks

export default function CreativeHooks({ visible }) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState('in'); // in | hold | out | gap
  const [zoneIndex, setZoneIndex] = useState(0);

  useEffect(() => {
    if (!visible) return;
    let t;
    if (phase === 'in') {
      t = setTimeout(() => setPhase('hold'), TRANSITION_MS);
    } else if (phase === 'hold') {
      t = setTimeout(() => setPhase('out'), HOLD_MS);
    } else if (phase === 'out') {
      t = setTimeout(() => setPhase('gap'), TRANSITION_MS);
    } else if (phase === 'gap') {
      t = setTimeout(() => {
        setIndex((i) => (i + 1) % HOOKS.length);
        // Advance zone by a non-trivial stride so consecutive hooks don't cluster
        setZoneIndex((z) => (z + 3) % ZONES.length);
        setPhase('in');
      }, GAP_MS);
    }
    return () => clearTimeout(t);
  }, [phase, visible]);

  if (!visible) return null;

  const hook = HOOKS[index];
  const zone = ZONES[zoneIndex];

  // Opacity + translate driven by phase for a smooth ease-in / ease-out
  const isIn = phase === 'in' || phase === 'hold';
  const style = {
    left: zone.x,
    top: zone.y,
    color: hook.color,
    opacity: isIn ? 1 : 0,
    transform: isIn ? 'translateY(0) scale(1)' : 'translateY(12px) scale(0.96)',
    transition: `opacity ${TRANSITION_MS}ms cubic-bezier(0.22, 0.61, 0.36, 1), transform ${TRANSITION_MS}ms cubic-bezier(0.22, 0.61, 0.36, 1)`,
  };

  return (
    <div className="creative-hook" style={style}>
      {hook.text}
    </div>
  );
}
