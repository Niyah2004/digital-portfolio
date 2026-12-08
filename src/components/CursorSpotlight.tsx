import React, { useEffect, useRef, useState } from 'react';

// How quickly the large ambient glow catches up to the mouse each frame.
// 1 = locked to the cursor, lower = more trailing. 0.35 feels smooth without lag.
const GLOW_EASE = 0.35;

export const CursorSpotlight: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const darkGlowRef = useRef<HTMLDivElement | null>(null);
  const coreRef = useRef<HTMLDivElement | null>(null);
  const coreInnerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Only enable on devices that have a precise pointer (mouse)
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const mouse = { x: -1000, y: -1000 };
    const glow = { x: -1000, y: -1000 };
    let hasMoved = false;
    let rafId = 0;

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!hasMoved) {
        // Start the glow at the cursor instead of sliding in from off-screen
        glow.x = mouse.x;
        glow.y = mouse.y;
        hasMoved = true;
        setIsVisible(true);
      }
    };

    const handleMouseLeave = () => setIsVisible(false);
    const handleMouseEnter = () => setIsVisible(true);

    // Grow the core highlight over interactive elements (no React re-render)
    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const interactive = !!target?.closest('button, a, input, textarea, [role="button"]');
      if (coreInnerRef.current) {
        coreInnerRef.current.style.transform = interactive ? 'scale(1.25)' : 'scale(1)';
      }
    };

    const animate = () => {
      glow.x += (mouse.x - glow.x) * GLOW_EASE;
      glow.y += (mouse.y - glow.y) * GLOW_EASE;

      const glowTransform = `translate3d(${glow.x}px, ${glow.y}px, 0)`;
      if (glowRef.current) glowRef.current.style.transform = glowTransform;
      if (darkGlowRef.current) darkGlowRef.current.style.transform = glowTransform;
      if (coreRef.current) {
        coreRef.current.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0)`;
      }

      // Update global CSS variables once per frame for card/section spotlights
      const root = document.documentElement.style;
      root.setProperty('--cursor-x', `${mouse.x}px`);
      root.setProperty('--cursor-y', `${mouse.y}px`);

      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseover', handleMouseOver, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);
    rafId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-30 overflow-hidden transition-opacity duration-500 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden="true"
    >
      {/* Large ambient spotlight, trails the cursor slightly */}
      <div
        ref={glowRef}
        className="absolute -top-[300px] -left-[300px] w-[600px] h-[600px] rounded-full will-change-transform"
        style={{
          background: 'radial-gradient(circle, rgba(244, 114, 182, 0.14) 0%, rgba(251, 113, 133, 0.08) 30%, rgba(244, 114, 182, 0.02) 60%, transparent 75%)',
        }}
      />

      {/* Dark mode intense ambient glow */}
      <div
        ref={darkGlowRef}
        className="hidden dark:block absolute -top-[300px] -left-[300px] w-[600px] h-[600px] rounded-full will-change-transform"
        style={{
          background: 'radial-gradient(circle, rgba(244, 114, 182, 0.18) 0%, rgba(236, 72, 153, 0.09) 35%, rgba(219, 39, 119, 0.03) 65%, transparent 75%)',
        }}
      />

      {/* Core highlight, locked to the cursor. Outer div moves, inner div scales. */}
      <div
        ref={coreRef}
        className="absolute -top-[100px] -left-[100px] w-[200px] h-[200px] will-change-transform"
      >
        <div
          ref={coreInnerRef}
          className="w-full h-full rounded-full blur-xl transition-transform duration-150"
          style={{
            background: 'radial-gradient(circle, rgba(244, 114, 182, 0.25) 0%, rgba(251, 207, 232, 0.1) 40%, transparent 70%)',
          }}
        />
      </div>
    </div>
  );
};
