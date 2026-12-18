export function Logo({ size = 32 }) {
  return <img className="logo" width={size} height={size} src="/pilot.svg" alt="" />;
}

export function Brand() {
  return (
    <span className="brand">
      <Logo size={32} />
      DevPilot
    </span>
  );
}
