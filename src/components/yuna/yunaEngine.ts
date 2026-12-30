type Spec = {
    ch: string; d: string;
    k: number; c: number; lag: number;           // spring stiffness, damping, input delay
    mx: number; my: number;                      // travel (fraction of letter width)
    rx: number; ry: number; rz: number;          // max tilt, degrees
    bob: number; speed: number; phase: number; magnet: number;
  };
  
  const LETTERS: Spec[] = [
    { ch: "Y", d: "M4 6H29L50 47L71 6H96L61 68V114H39V68Z",
      k: 120, c: 17, lag: 9, mx: .10, my: .07, rx: 12, ry: 26, rz: 7, bob: .025, speed: .8, phase: 0, magnet: 0 },
    { ch: "U", d: "M8 6H31V76C31 88 39 95 50 95S69 88 69 76V6H92V76C92 101 75 116 50 116S8 101 8 76Z",
      k: 55, c: 6, lag: 5, mx: .08, my: .12, rx: 9, ry: 16, rz: 10, bob: .055, speed: 1.1, phase: 1.7, magnet: 0 },
    { ch: "N", d: "M8 114V6H31L70 73V6H92V114H69L30 47V114Z",
      k: 75, c: 15, lag: 3.5, mx: -.09, my: -.05, rx: -14, ry: -36, rz: -3, bob: .02, speed: .65, phase: 3.1, magnet: 0 },
    { ch: "A", d: "M2 114L38 6H62L98 114H74L68 93H32L26 114ZM38 72H62L50 33Z",
      k: 95, c: 13, lag: 6.5, mx: .05, my: .05, rx: 10, ry: 22, rz: -5, bob: .04, speed: .9, phase: 4.6, magnet: .22 },
  ];
  
  const CSS = `
  .yn{display:flex;justify-content:center;gap:3%;width:100%;max-width:440px;margin:0 auto;padding:14px 18px;box-sizing:border-box;pointer-events:none;user-select:none;-webkit-user-select:none}
  .yn-slot{position:relative;flex:1;max-width:88px;aspect-ratio:100/120;perspective:520px}
  .yn-body{position:absolute;inset:0;transform-style:preserve-3d;will-change:transform}
  .yn-body svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
  .yn-shadow{position:absolute;left:8%;right:8%;bottom:-13%;height:10%;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.75),rgba(159,220,255,.10) 60%,transparent)}`;
  
  let uid = 0;
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  
  function face(s: Spec, id: string) {
    const stops = (list: [number, string, number?][]) =>
      list.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("");
    return `<svg viewBox="0 0 100 120"><defs>
      <linearGradient id="m${id}" x1="0" y1="0" x2=".35" y2="1">${stops([[0,"#ffffff"],[.3,"#e8eef5"],[.5,"#8d9aab"],[.53,"#56616f"],[.72,"#c3cedb"],[1,"#6d7888"]])}</linearGradient>
      <linearGradient id="g${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="70" y2="30">${stops([[0,"#9fdcff",0],[.42,"#9fdcff",0],[.5,"#ffffff",.85],[.58,"#9fdcff",0],[1,"#9fdcff",0]])}</linearGradient>
      <linearGradient id="r${id}" x1="0" y1="0" x2="1" y2="1">${stops([[0,"#ffffff"],[.45,"#9fdcff",.7],[.7,"#56616f",.4],[1,"#a99cff"]])}</linearGradient>
    </defs>
    <path d="${s.d}" fill="url(#m${id})" fill-rule="evenodd" stroke="url(#r${id})" stroke-width="1.8" stroke-linejoin="bevel"/>
    <path class="yn-glint" d="${s.d}" fill="url(#g${id})" fill-rule="evenodd"/></svg>`;
  }
  
  /** Builds the wordmark inside `host`. `area` is the region that reacts to the mouse. Returns cleanup. */
  export function mountYuna(host: HTMLElement, area: HTMLElement | null = null): () => void {
    const n = ++uid;
    host.innerHTML = `<style>${CSS}</style><div class="yn" role="img" aria-label="YUNA"></div>`;
    const root = host.querySelector(".yn") as HTMLElement;
  
    const items = LETTERS.map((s, i) => {
      const slot = document.createElement("div");
      slot.className = "yn-slot";
      slot.setAttribute("aria-hidden", "true");
      let sides = "";
      for (let z = 11; z > 0; z--) {
        const color = z > 9 ? "#12151b" : z > 5 ? "#252c36" : z > 1 ? "#465160" : "#a9bacd";
        sides += `<svg viewBox="0 0 100 120" style="transform:translateZ(${-z * 1.3}px)"><path d="${s.d}" fill="${color}" fill-rule="evenodd"/></svg>`;
      }
      slot.innerHTML = `<div class="yn-shadow"></div><div class="yn-body">${sides}${face(s, `${n}-${i}`)}</div>`;
      root.appendChild(slot);
      return {
        s, slot,
        body: slot.querySelector(".yn-body") as HTMLElement,
        shadow: slot.querySelector(".yn-shadow") as HTMLElement,
        glint: slot.querySelector(`#g${n}-${i}`) as SVGElement,
        cx: 0, cy: 0, w: 80,
        ix: 0, iy: 0,                                   // delayed input
        p: [0, 0, 0, 0, 0], v: [0, 0, 0, 0, 0],         // x, y, rotX, rotY, rotZ
      };
    });
  
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = { x: 0, y: 0, active: false };
    let raf = 0, last = 0, visible = true, dirty = true;
  
    const measure = () => {
      // Slots never transform, so these positions are stable.
      for (const it of items) {
        const r = it.slot.getBoundingClientRect();
        it.cx = r.left + r.width / 2; it.cy = r.top + r.height / 2; it.w = r.width;
      }
      dirty = false;
    };
  
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000 || .016, .05);
      last = now;
      if (dirty) measure();
      const t = now / 1000;
  
      for (const it of items) {
        const { s, w, p, v } = it;
        let tx = 0, ty = 0, pull = [0, 0];
        if (pointer.active) {
          const dx = pointer.x - it.cx, dy = pointer.y - it.cy;
          tx = clamp(dx / (innerWidth * .5));
          ty = clamp(dy / (innerHeight * .5));
          if (s.magnet) {
            const near = Math.max(0, 1 - Math.hypot(dx, dy) / (w * 3.2));
            pull = [dx * near * s.magnet, dy * near * s.magnet];
          }
        }
        const follow = 1 - Math.exp(-s.lag * dt);
        it.ix += (tx - it.ix) * follow;
        it.iy += (ty - it.iy) * follow;
  
        const a = t * s.speed + s.phase;
        const goal = [
          it.ix * s.mx * w + pull[0],
          it.iy * s.my * w + pull[1] + Math.sin(a) * s.bob * w,
          -it.iy * s.rx + Math.sin(a * .7) * 3,
          it.ix * s.ry + Math.sin(a * .53) * 6,
          it.ix * s.rz + Math.sin(a * .81) * s.bob * 40,
        ];
        // Damped spring, sub-stepped for stability on slow frames.
        const steps = Math.ceil(dt / .008), h = dt / steps;
        for (let j = 0; j < steps; j++)
          for (let q = 0; q < 5; q++) {
            v[q] += ((goal[q] - p[q]) * s.k - v[q] * s.c) * h;
            p[q] += v[q] * h;
          }
  
        it.body.style.transform =
          `translate3d(${p[0]}px,${p[1]}px,0) rotateX(${p[2]}deg) rotateY(${p[3]}deg) rotateZ(${p[4]}deg)`;
        it.shadow.style.transform = `translateX(${p[0] * .6 - p[3] * .3}px) scale(${1 + p[1] / w})`;
        // Highlight slides with the letter's angle, plus a slow periodic sweep.
        const sweep = (((t * .16 + s.phase * .04) % 1) * 3 - 1) * 110;
        const gx = pointer.active ? p[3] * 3.2 + p[2] * 1.5 + 10 : sweep;
        it.glint.setAttribute("gradientTransform", `translate(${gx.toFixed(1)} 0)`);
      }
      raf = requestAnimationFrame(frame);
    };
  
    const sync = () => {
      cancelAnimationFrame(raf); raf = 0;
      if (reduce.matches) {
        const pose = [8, 4, -5, -8];
        items.forEach((it, i) => {
          it.body.style.transform = `rotateY(${pose[i]}deg)`;
          it.shadow.style.transform = "";
          it.glint.setAttribute("gradientTransform", "translate(10 0)");
        });
      } else if (visible && !document.hidden) {
        last = performance.now(); dirty = true;
        raf = requestAnimationFrame(frame);
      }
    };
  
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = area?.getBoundingClientRect();
      pointer.active = !r || (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom);
      pointer.x = e.clientX; pointer.y = e.clientY;
    };
    const leave = (e: PointerEvent) => { if (!e.relatedTarget) pointer.active = false; };
    const blur = () => { pointer.active = false; };
    const invalidate = () => { dirty = true; };
  
    const off = new AbortController();
    const opt = { passive: true, signal: off.signal };
    addEventListener("pointermove", move, opt);
    document.addEventListener("pointerout", leave, opt);
    addEventListener("blur", blur, opt);
    addEventListener("resize", invalidate, opt);
    addEventListener("scroll", invalidate, { ...opt, capture: true });
    document.addEventListener("visibilitychange", sync, opt);
    reduce.addEventListener("change", sync, opt);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); });
    io.observe(root);
    const ro = new ResizeObserver(invalidate);
    ro.observe(area ?? root);
    sync();
  
    return () => {
      cancelAnimationFrame(raf);
      off.abort(); io.disconnect(); ro.disconnect();
      host.innerHTML = "";
    };
  }
  