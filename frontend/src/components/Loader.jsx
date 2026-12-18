import { Logo } from './Logo';

export function Spinner({ size = 20 }) {
  return <span className="spinner" style={{ width: size, height: size }} aria-hidden="true" />;
}

export function FullScreenLoader({ label = 'Loading…' }) {
  return (
    <div className="fullscreen-loader">
      <Logo size={44} />
      <div className="fullscreen-loader__row">
        <Spinner size={18} />
        <span>{label}</span>
      </div>
    </div>
  );
}
