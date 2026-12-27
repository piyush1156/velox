type Theme = 'gold' | 'red' | 'purple' | 'black';

/**
 * Section backdrop. This used to mount a WebGL MeshGradient canvas in every
 * section (5–6 live GPU shaders per page, all animating at once). The themes
 * actually used are near-black, so layered CSS radial gradients give the same
 * look for zero JS, zero GPU programs and no extra bundle weight.
 */
const themeGlows: Record<Theme, string> = {
  black:
    'radial-gradient(60% 50% at 20% 30%, rgba(255,255,255,0.055), transparent 70%),' +
    'radial-gradient(50% 45% at 80% 70%, rgba(255,255,255,0.04), transparent 70%),' +
    'radial-gradient(70% 60% at 55% 110%, rgba(255,255,255,0.03), transparent 70%)',
  gold:
    'radial-gradient(60% 50% at 20% 30%, rgba(201,168,76,0.10), transparent 70%),' +
    'radial-gradient(50% 45% at 80% 70%, rgba(42,30,0,0.55), transparent 70%),' +
    'radial-gradient(70% 60% at 55% 110%, rgba(201,168,76,0.05), transparent 70%)',
  red:
    'radial-gradient(60% 50% at 20% 30%, rgba(232,0,61,0.09), transparent 70%),' +
    'radial-gradient(50% 45% at 80% 70%, rgba(45,0,0,0.55), transparent 70%),' +
    'radial-gradient(70% 60% at 55% 110%, rgba(232,0,61,0.045), transparent 70%)',
  purple:
    'radial-gradient(60% 50% at 20% 30%, rgba(168,85,247,0.10), transparent 70%),' +
    'radial-gradient(50% 45% at 80% 70%, rgba(42,0,80,0.5), transparent 70%),' +
    'radial-gradient(70% 60% at 55% 110%, rgba(168,85,247,0.05), transparent 70%)',
};

export default function SectionBackground({
  theme = 'gold',
  speed = 0.4,
}: {
  theme?: Theme;
  speed?: number;
}) {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 0 }} aria-hidden="true">
      <div
        className="section-bg-drift absolute -inset-[12%]"
        style={{
          backgroundImage: themeGlows[theme],
          // Same relative pace the shader used: higher speed, shorter cycle.
          animationDuration: `${Math.round(28 / Math.max(speed, 0.05))}s`,
        }}
      />
    </div>
  );
}
