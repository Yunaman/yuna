'use client';

import { useEffect, useRef } from 'react';

export function FloatingYuna({ enabled }: { enabled: boolean }) {
  const element = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = element.current;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!node || !enabled || !finePointer || reduceMotion) return;

    let targetX = -120, targetY = -120, x = targetX, y = targetY;
    let previousX = x, previousY = y, frame = 0;
    const cancel = () => { if (frame) cancelAnimationFrame(frame); frame = 0; };
    const animate = () => {
      if (document.hidden) { cancel(); return; }
      const dx = targetX - x, dy = targetY - y;
      x += dx * .115; y += dy * .115;
      const vx = x - previousX, vy = y - previousY;
      previousX = x; previousY = y;
      const rx = Math.max(-10, Math.min(10, -vy * .22));
      const ry = Math.max(-13, Math.min(13, vx * .22));
      node.style.transform = `translate3d(${x}px, ${y}px, 0) rotateX(${rx}deg) rotateY(${ry}deg)`;
      if (Math.abs(dx) + Math.abs(dy) > .25) frame = requestAnimationFrame(animate);
      else frame = 0;
    };
    const move = (event: PointerEvent) => {
      targetX = event.clientX + 24; targetY = event.clientY + 17;
      node.style.opacity = '1';
      if (!frame && !document.hidden) frame = requestAnimationFrame(animate);
    };
    const leave = () => { node.style.opacity = '0'; targetX = -120; targetY = -120; if (!frame) frame = requestAnimationFrame(animate); };
    const pointerOut = (event: PointerEvent) => { if (!event.relatedTarget) leave(); };
    const visibility = () => { if (document.hidden) cancel(); };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerout', pointerOut);
    window.addEventListener('blur', leave);
    document.addEventListener('visibilitychange', visibility);
    node.style.visibility = 'visible';
    return () => {
      cancel();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerout', pointerOut);
      window.removeEventListener('blur', leave);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [enabled]);

  return <div ref={element} className="cursor-yuna" aria-hidden="true"><span>YUNA</span></div>;
}
