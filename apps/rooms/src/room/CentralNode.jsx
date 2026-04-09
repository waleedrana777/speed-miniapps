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
