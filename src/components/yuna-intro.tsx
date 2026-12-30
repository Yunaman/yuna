'use client';

import { useEffect, useRef, useState } from 'react';

const SHAPES = [
  'M0 0H54L100 82L146 0H200L125 130V240H75V130Z',
  'M0 0H50V150C50 178 70 195 100 195S150 178 150 150V0H200V150C200 208 158 242 100 242S0 208 0 150Z',
  'M0 0H52L150 148V0H200V240H148L50 92V240H0Z',
  'M70 0H130L200 240H148L136 196H64L52 240H0ZM77 152H123L100 70Z',
];

const START = [
  [-70, -55, -260, 16, 48, -10],
  [-20, 62, 150, -14, -38, 7],
  [35, -48, -120, 18, -52, -6],
  [80, 40, 110, -12, 42, 11],
];
const DEPTH = 26;
const STEP = 2;
const DUST_COUNT = 90;
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => value < 0.5 ? 16 * value ** 5 : 1 - (-2 * value + 2) ** 5 / 2;

type Dust = { x: number; y: number; z: number; size: number; phase: number };

function gradientStops(stops: [number, string, number?][]) {
  return stops.map(([offset, color, opacity = 1]) => (
    <stop key={`${offset}-${color}`} offset={offset} stopColor={color} stopOpacity={opacity}/>
  ));
}

function Letter({ index, d, home, letterRef }: { index: number; d: string; home: number; letterRef: (el: HTMLDivElement | null) => void }) {
  const path = (props: React.SVGProps<SVGPathElement>) => <path d={d} fillRule="evenodd" {...props}/>;
  return <div className="yuna-letter" ref={letterRef} style={{ '--yuna-home': `${home}px` } as React.CSSProperties}>
    {Array.from({ length: DEPTH }, (_, layer) => {
      const k = DEPTH - layer;
      const t = k / DEPTH;
      const color = k === DEPTH ? '#4b4578' : k < 3 ? '#b9d8ee' : `hsl(${214 + t * 30} ${18 + t * 12}% ${36 - Math.sin(t * Math.PI) * 22}%)`;
      return <svg key={k} viewBox="0 0 200 240" aria-hidden="true" style={{ transform: `translateZ(${-k * STEP}px)` }}>{path({ fill: color })}</svg>;
    })}
    <svg viewBox="0 0 200 240" aria-hidden="true">
      <defs>
        <linearGradient id={`yuna-face-${index}`} x1="0" y1="0" x2=".25" y2="1">{gradientStops([[0, '#ffffff'], [.2, '#c5ced9'], [.43, '#77828f'], [.5, '#2f3947'], [.54, '#8fb9d6'], [.72, '#dcecf7'], [.9, '#8994ab'], [1, '#b7aef2']])}</linearGradient>
        <linearGradient id={`yuna-bevel-${index}`} x1="0" y1="0" x2="1" y2="1">{gradientStops([[0, '#ffffff'], [.35, '#cfeaff'], [.55, '#39424f'], [.8, '#8fd3ff'], [1, '#a99cff']])}</linearGradient>
        <linearGradient id={`yuna-sheen-${index}`}>{gradientStops([[0, '#fff', 0], [.4, '#aee2ff', .25], [.5, '#fff', .85], [.6, '#b9a9ff', .25], [1, '#fff', 0]])}</linearGradient>
        <clipPath id={`yuna-clip-${index}`}>{path({ clipRule: 'evenodd' })}</clipPath>
      </defs>
      {path({ fill: `url(#yuna-face-${index})` })}
      <g clipPath={`url(#yuna-clip-${index})`}>
        {path({ fill: 'none', stroke: `url(#yuna-bevel-${index})`, strokeWidth: 15 })}
        {path({ fill: 'none', stroke: '#0d131c', strokeOpacity: '.35', strokeWidth: 17, transform: 'translate(100 120) scale(.90) translate(-100 -120)', opacity: '.35' })}
        <g transform="rotate(18 100 120)"><rect className="yuna-sheen" x="-60" y="-80" width="120" height="400" fill={`url(#yuna-sheen-${index})`}/></g>
      </g>
      {path({ fill: 'none', stroke: '#f4fbff', strokeOpacity: '.75', strokeWidth: 1.4 })}
    </svg>
  </div>;
}

export function YunaIntro({ reduced, onComplete, onSkip }: { reduced: boolean; onComplete: () => void; onSkip: () => void }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const letterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const completeRef = useRef(onComplete);
  const startRef = useRef(0);
  const leavingRef = useRef(false);
  const restartRef = useRef<() => void>(() => {});
  const [leaving, setLeaving] = useState(false);
  completeRef.current = onComplete;

  useEffect(() => {
    const scene = sceneRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const veil = veilRef.current;
    if (!scene || !stage || !canvas || !ctx || !veil) return;

    const oldBodyOverflow = document.body.style.overflow;
    const oldRootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    let width = 0;
    let height = 0;
    let fit = 1;
    let raf = 0;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      fit = Math.min(width / 1100, height / 520);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const dust: Dust[] = Array.from({ length: DUST_COUNT }, (_, index) => ({
      x: Math.random(), y: Math.random(), z: Math.random(),
      size: index < 8 ? 7 + Math.random() * 14 : 0.5 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
    }));
    const drawDust = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const particle of dust) {
        const y = ((particle.y - time * (0.004 + particle.z * 0.008)) % 1 + 1) % 1;
        const x = particle.x * width + Math.sin(time * 0.25 + particle.phase) * 18 * particle.z;
        const soft = particle.size > 5;
        const alpha = soft ? 0.07 : 0.15 + 0.35 * particle.z;
        const radius = particle.size * (soft ? 1 : 2);
        const glow = ctx.createRadialGradient(x, y * height, 0, x, y * height, radius);
        glow.addColorStop(0, `rgba(185,225,255,${alpha})`);
        glow.addColorStop(soft ? 0.7 : 0.4, `rgba(165,185,255,${alpha * 0.6})`);
        glow.addColorStop(1, 'rgba(165,185,255,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y * height, particle.size * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    startRef.current = performance.now();
    leavingRef.current = false;
    setLeaving(false);
    const beginExit = () => {
      if (leavingRef.current) return;
      leavingRef.current = true;
      setLeaving(true);
      window.setTimeout(() => completeRef.current(), 520);
    };
    let finishTimer = 0;
    const scheduleExit = () => {
      window.clearTimeout(finishTimer);
      finishTimer = window.setTimeout(beginExit, reduced ? 650 : 7400);
    };
    restartRef.current = () => {
      if (leavingRef.current) return;
      startRef.current = performance.now();
      scheduleExit();
    };
    scheduleExit();
    const animate = (now: number) => {
      const real = (now - startRef.current) / 1000;
      const time = reduced ? 20 : real;
      const settle = ease(clamp((time - 3.8) / 3));
      const floating = 1 - settle;

      letterRefs.current.forEach((letter, index) => {
        if (!letter) return;
        const [x, y, z, rx, ry, rz] = START[index];
        const drift = Math.sin(time * 0.9 + index * 1.7);
        const turn = Math.cos(time * 0.7 + index * 2.3);
        const home = (index - 1.5) * 232;
        const px = home + (x + turn * 16) * floating;
        const py = (y + drift * 26) * floating + Math.sin(time * 0.8 + index * 0.9) * 4 * settle;
        const pz = (z + turn * 70) * floating + Math.sin(time * 0.6 + index) * 5 * settle;
        const ay = (ry + drift * 14) * floating + Math.sin(time * 0.55 + index * 0.6) * 3 * settle;
        letter.style.transform = `translate3d(${px}px,${py}px,${pz}px) rotateX(${(rx + turn * 7) * floating}deg) rotateY(${ay}deg) rotateZ(${(rz + drift * 4) * floating}deg)`;
        const sweep = ((time - 6 - index * 0.18) % 7 + 7) % 7;
        const sheenX = time > 6 && sweep < 1.8 ? -90 + sweep / 1.8 * 380 : ay * 5 + 30 - settle * 130;
        letter.querySelector<SVGRectElement>('.yuna-sheen')?.setAttribute('transform', `translate(${sheenX} 0)`);
      });

      const yaw = -20 * floating + (-9 + Math.sin(time * 0.28) * 5) * settle;
      const pitch = 7 * floating + (3 + Math.sin(time * 0.21) * 1.5) * settle;
      const dolly = 0.9 + 0.1 * ease(clamp(time / 7));
      stage.style.transform = `scale3d(${fit * dolly},${fit * dolly},${fit * dolly}) rotateX(${pitch}deg) rotateY(${yaw}deg)`;
      veil.style.opacity = reduced ? '0' : String(1 - clamp(real / 1.6));
      drawDust(reduced ? 0 : real);
      if (!leavingRef.current && !reduced) raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') beginExit();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(finishTimer);
      restartRef.current = () => {};
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = oldBodyOverflow;
      document.documentElement.style.overflow = oldRootOverflow;
    };
  }, [reduced]);

  const replay = () => {
    restartRef.current();
  };
  const skip = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onSkip();
  };

  return <div className={`yuna-intro${leaving ? ' is-leaving' : ''}`} role="dialog" aria-modal="true" aria-label="YUNA introduction" onClick={replay}>
    <canvas ref={canvasRef} className="yuna-dust" aria-hidden="true"/>
    <div className="yuna-scene" ref={sceneRef} role="img" aria-label="YUNA">
      <div className="yuna-stage" ref={stageRef}>
        <div className="yuna-glow"/>
        <div className="yuna-word">{SHAPES.map((d, index) => <Letter key={index} index={index} d={d} home={(index - 1.5) * 232} letterRef={el => { letterRefs.current[index] = el; }}/>)}</div>
      </div>
    </div>
    <div className="yuna-vignette" aria-hidden="true"/>
    <div className="yuna-veil" ref={veilRef} aria-hidden="true"/>
    <button className="yuna-skip" onClick={skip}>SKIP INTRO <span aria-hidden="true">↗</span></button>
  </div>;
}
