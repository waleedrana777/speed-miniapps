// Reusable slide-in hint. Enters diagonally from the left, lands at top-right.
// Usage:
//   <HintText>add your text thought to share with other people</HintText>
//   <HintText visible={showHint} delay={300}>...</HintText>
export default function HintText({ children, visible = true, delay = 0 }) {
  if (!visible) return null;
  return (
    <div className="hint-text" style={{ animationDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}
