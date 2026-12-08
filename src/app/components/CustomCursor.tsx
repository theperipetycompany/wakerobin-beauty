import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const mainX = useSpring(mouseX, { damping: 30, stiffness: 400, mass: 0.5 });
  const mainY = useSpring(mouseY, { damping: 30, stiffness: 400, mass: 0.5 });
  const trailX = useSpring(mouseX, { damping: 20, stiffness: 200, mass: 0.8 });
  const trailY = useSpring(mouseY, { damping: 20, stiffness: 200, mass: 0.8 });

  useEffect(() => {
    const mediaQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const updateEnabled = () => setEnabled(mediaQuery.matches);
    updateEnabled();
    mediaQuery.addEventListener('change', updateEnabled);
    return () => mediaQuery.removeEventListener('change', updateEnabled);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('a, button, [role="button"], select, .cursor-hover'),
      );
      setIsHovering(interactive);
    };

    const handleMouseLeave = () => {
      setVisible(false);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('mouseover', handleMouseOver, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('mouseover', handleMouseOver);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [enabled, mouseX, mouseY]);

  if (!enabled) return null;

  return (
    <>
      {/* Main cursor */}
      <motion.div
        aria-hidden="true"
        className="fixed top-0 left-0 w-6 h-6 -ml-3 -mt-3 rounded-full pointer-events-none z-[9999] mix-blend-difference"
        style={{
          background: 'white',
          x: mainX,
          y: mainY,
        }}
        animate={{
          scale: isHovering ? 1.5 : 1,
          opacity: visible ? 1 : 0,
        }}
        transition={{ duration: 0.15 }}
      />

      {/* Trailing cursor */}
      <motion.div
        aria-hidden="true"
        className="fixed top-0 left-0 w-12 h-12 -ml-6 -mt-6 rounded-full border-2 border-white pointer-events-none z-[9998] mix-blend-difference"
        style={{
          x: trailX,
          y: trailY,
        }}
        animate={{
          scale: isHovering ? 1.8 : 1,
          opacity: visible ? 1 : 0,
        }}
        transition={{ duration: 0.2 }}
      />
    </>
  );
}
