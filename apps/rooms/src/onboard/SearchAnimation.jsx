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
