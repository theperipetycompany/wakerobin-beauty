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
    if (!enabled) {
      document.documentElement.classList.remove('has-custom-cursor');
      return;
    }

    document.documentElement.classList.add('has-custom-cursor');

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
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('mouseover', handleMouseOver);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [enabled, mouseX, mouseY]);

  if (!enabled) return null;

  return (
    <>
      {/* Main dot: fades out over interactive labels so it never obscures text */}
      <motion.div
        aria-hidden="true"
        className="fixed top-0 left-0 w-3.5 h-3.5 -ml-[7px] -mt-[7px] rounded-full pointer-events-none z-[9999] mix-blend-difference bg-white"
        style={{
          x: mainX,
          y: mainY,
        }}
        animate={{
          scale: isHovering ? 0.4 : 1,
          opacity: visible ? (isHovering ? 0 : 0.9) : 0,
        }}
        transition={{ duration: 0.15 }}
      />

      {/* Trailing ring */}
      <motion.div
        aria-hidden="true"
        className="fixed top-0 left-0 w-10 h-10 -ml-5 -mt-5 rounded-full border-[1.5px] border-white/85 pointer-events-none z-[9998] mix-blend-difference"
        style={{
          x: trailX,
          y: trailY,
        }}
        animate={{
          scale: isHovering ? 1.45 : 1,
          opacity: visible ? (isHovering ? 0.65 : 0.85) : 0,
        }}
        transition={{ duration: 0.2 }}
      />
    </>
  );
}
