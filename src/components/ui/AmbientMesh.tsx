import { useLiteMode } from '../../hooks/useLiteMode';

export default function AmbientMesh() {
  const isLite = useLiteMode();
  if (isLite) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        className="animate-oikko-float absolute -left-[12vw] -top-[18vw] h-[50vw] w-[50vw] rounded-full opacity-50 blur-[90px]"
        style={{ background: '#0c6b52' }}
      />
      <div
        className="animate-oikko-float absolute -right-[14vw] top-[8vh] h-[44vw] w-[44vw] rounded-full opacity-50 blur-[90px]"
        style={{ background: '#1b3f9a', animationDelay: '-7s' }}
      />
      <div
        className="animate-oikko-float absolute -bottom-[22vw] left-[30vw] h-[36vw] w-[36vw] rounded-full opacity-35 blur-[90px]"
        style={{ background: '#4b2a9a', animationDelay: '-13s' }}
      />
    </div>
  );
}
