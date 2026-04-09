export default function CursorOrbit({ size = 8, color = '#000', speed = 1.5, className = '' }) {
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
