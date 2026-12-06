import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import './animatedLoader.css';
import { ArrowRight } from 'lucide-react';
import { loadLiveData } from '../data/useResumeData';
import { LOAD, STORAGE_KEY_SEEN } from './bootConfig';

/** Seconds until the story reaches its "caught" beat and may release. */
const STORY_S = 7.4;
/** Release (swing-away) length + fade, ms. Mirrors animatedLoader.css. */
const RELEASE_MS = 950;
const FADE_MS = 650;

interface Props {
  onAppNeeded: () => void;
  onDone: () => void;
  appMounted: boolean;
}

/* ------------------------------------------------------------------ */
/* Procedural art (all original vector shapes, generated in code)      */
/* ------------------------------------------------------------------ */

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clockwork gear centred on (0,0): toothed rim, hub hole, and spoke cut-outs (use fill-rule evenodd). */
function gearPath(teeth: number, ro: number, ri: number, hole: number): string {
  const step = (Math.PI * 2) / teeth;
  const p = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    d += `${i ? 'L' : 'M'} ${p(ri, a)} L ${p(ro, a + step * 0.14)} L ${p(ro, a + step * 0.36)} L ${p(ri, a + step * 0.5)} `;
  }
  d += 'Z ';
  const circle = (cx: number, cy: number, r: number) =>
    `M ${(cx + r).toFixed(1)} ${cy.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(cx - r).toFixed(1)} ${cy.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(cx + r).toFixed(1)} ${cy.toFixed(1)} Z `;
  d += circle(0, 0, hole);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    d += circle(Math.cos(a) * ri * 0.58, Math.sin(a) * ri * 0.58, ri * 0.2);
  }
  return d;
}

interface GearSpec { x: number; ro: number; teeth: number; dur: number; delay: number; spin: number; fill: string; opacity: number; }
const GEARS: GearSpec[] = [
  { x: 210,  ro: 150, teeth: 18, dur: 15, delay: -3,  spin: 26,  fill: 'url(#anSteelFar)',  opacity: 0.55 },
  { x: 1380, ro: 190, teeth: 22, dur: 17, delay: -9,  spin: -32, fill: 'url(#anSteelFar)',  opacity: 0.5 },
  { x: 560,  ro: 90,  teeth: 14, dur: 12, delay: -6,  spin: -18, fill: 'url(#anSteelMid)',  opacity: 0.7 },
  { x: 1120, ro: 120, teeth: 16, dur: 11, delay: -1,  spin: 22,  fill: 'url(#anSteelMid)',  opacity: 0.75 },
  { x: 60,   ro: 230, teeth: 24, dur: 9,  delay: -5,  spin: 40,  fill: 'url(#anSteelNear)', opacity: 0.9 },
  { x: 1560, ro: 260, teeth: 26, dur: 8,  delay: -2,  spin: -44, fill: 'url(#anSteelNear)', opacity: 0.9 },
];

const SCENERY = (() => {
  const r = rng(1610);
  const embers = Array.from({ length: 40 }, () => {
    const dur = 6 + r() * 9;
    return {
      x: r() * 1600, r: 1.4 + r() * 3.2, dur, delay: -r() * dur, dx: -70 + r() * 140,
      c: r() > 0.55 ? '#ffd15c' : '#ff8a3d',
    };
  });
  const shards = Array.from({ length: 16 }, () => {
    const s = 8 + r() * 20;
    const dur = 4 + r() * 5;
    return {
      x: 80 + r() * 1440, pts: `0,${-s} ${s * 0.55},${s * 0.4} ${-s * 0.5},${s * 0.6}`,
      dur, delay: -r() * dur, rot: (r() > 0.5 ? 1 : -1) * (240 + r() * 360),
    };
  });
  return { embers, shards };
})();

const GEAR_PATHS = GEARS.map((g) => gearPath(g.teeth, g.ro, g.ro * 0.82, g.ro * 0.16));

const cssVars = (v: Record<string, string | number>) => v as unknown as CSSProperties;

/* ------------------------------------------------------------------ */

function detectEnv() {
  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = sessionStorage.getItem(STORAGE_KEY_SEEN) === '1'; } catch { /* storage blocked */ }
  const forceFull = new URLSearchParams(window.location.search).get('cinematic') === 'full';
  return { skipStory: reducedMotion || (seen && !forceFull) };
}

/**
 * Code-drawn version of the falling-rescue scene (original stylised vector art,
 * not frames from any film). Doubles as the real loading screen: the portfolio
 * mounts and live data loads underneath while the story plays; it holds on the
 * "caught" beat until the site is ready, then swings away and fades out.
 */
export default function AnimatedLoader({ onAppNeeded, onDone, appMounted }: Props) {
  const env = useMemo(detectEnv, []);
  const rootRef = useRef<HTMLDivElement>(null);

  const [dataSettled, setDataSettled] = useState(false);
  const [painted, setPainted] = useState(false);
  const [storyDone, setStoryDone] = useState(env.skipStory);
  const [skipRequested, setSkipRequested] = useState(false);
  const [released, setReleased] = useState(false);
  const [exiting, setExiting] = useState(false);
  // Phones in portrait: frame just the action (meet) instead of cropping the wide scene (slice).
  const [portrait, setPortrait] = useState(() => typeof matchMedia === 'function' && matchMedia('(orientation: portrait)').matches);
  useEffect(() => {
    const mq = matchMedia('(orientation: portrait)');
    const on = () => setPortrait(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const ready = appMounted && painted && dataSettled;

  useEffect(() => {
    onAppNeeded();
    const id = requestAnimationFrame(() => window.dispatchEvent(new Event('portfolio:boot-handoff')));
    return () => cancelAnimationFrame(id);
  }, [onAppNeeded]);

  useEffect(() => {
    let alive = true;
    const settle = () => { if (alive) setDataSettled(true); };
    void loadLiveData().then(settle, settle);
    const t = setTimeout(settle, LOAD.TIMEOUT_S * 1000);
    return () => { alive = false; clearTimeout(t); };
  }, []);

  useEffect(() => {
    if (!appMounted) return;
    let id = requestAnimationFrame(() => { id = requestAnimationFrame(() => setPainted(true)); });
    return () => cancelAnimationFrame(id);
  }, [appMounted]);

  // The story clock.
  useEffect(() => {
    if (env.skipStory) return;
    try { sessionStorage.setItem(STORAGE_KEY_SEEN, '1'); } catch { /* ignore */ }
    const t = setTimeout(() => setStoryDone(true), STORY_S * 1000);
    return () => clearTimeout(t);
  }, [env.skipStory]);

  // Release (swing away), then fade out, once the site is ready and the story reached its catch.
  useEffect(() => {
    if (ready && (storyDone || skipRequested) && !released) setReleased(true);
  }, [ready, storyDone, skipRequested, released]);

  useEffect(() => {
    if (!released) return;
    const t = setTimeout(() => setExiting(true), env.skipStory ? 0 : RELEASE_MS - 250);
    return () => clearTimeout(t);
  }, [released, env.skipStory]);

  useEffect(() => {
    if (!exiting) return;
    const t = setTimeout(onDone, FADE_MS);
    return () => clearTimeout(t);
  }, [exiting, onDone]);

  // The page behind must not scroll while the intro owns the screen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener('wheel', stop, { passive: false });
    el.addEventListener('touchmove', stop, { passive: false });
    return () => { el.removeEventListener('wheel', stop); el.removeEventListener('touchmove', stop); };
  }, []);

  const waiting = (storyDone || skipRequested) && !ready;

  return (
    <div
      ref={rootRef}
      className={`an-root${released ? ' an-release' : ''}${exiting ? ' an-exiting' : ''}`}
      style={cssVars({ '--an-fade': `${FADE_MS}ms` })}
      role="status"
      aria-live="polite"
      aria-label="Loading Aryan Singh's portfolio"
      data-lenis-prevent
    >
      <svg className="an-svg" viewBox={portrait ? '330 120 720 760' : '0 0 1600 900'} preserveAspectRatio={portrait ? 'xMidYMid meet' : 'xMidYMid slice'} aria-hidden="true">
        <defs>
          <linearGradient id="anSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#101826" />
            <stop offset="0.55" stopColor="#0a0f18" />
            <stop offset="1" stopColor="#05070b" />
          </linearGradient>
          <linearGradient id="anBeam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#9fc4ff" stopOpacity="0.28" />
            <stop offset="1" stopColor="#9fc4ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="anSteelFar" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2a3544" /><stop offset="1" stopColor="#141b25" />
          </linearGradient>
          <linearGradient id="anSteelMid" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3b4a5e" /><stop offset="1" stopColor="#18212d" />
          </linearGradient>
          <linearGradient id="anSteelNear" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1b2330" /><stop offset="1" stopColor="#090c12" />
          </linearGradient>
          <linearGradient id="anSuit" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e62429" /><stop offset="1" stopColor="#5d0c12" />
          </linearGradient>
          <linearGradient id="anCowl" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b41a20" /><stop offset="1" stopColor="#3a070c" />
          </linearGradient>
          <linearGradient id="anHair" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#c9a869" /><stop offset="1" stopColor="#f0dcab" />
          </linearGradient>
          <radialGradient id="anGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#ffe9b8" stopOpacity="0.5" />
            <stop offset="1" stopColor="#ffe9b8" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g className="an-push">
          <g className="an-punch">
            <rect x="-2000" y="-1500" width="5600" height="4000" fill="url(#anSky)" />

            {/* light shafts from the broken dome overhead */}
            <polygon points="330,-700 510,-700 760,900 520,900" fill="url(#anBeam)" opacity="0.5" />
            <polygon points="860,-700 970,-700 1180,900 1010,900" fill="url(#anBeam)" opacity="0.38" />
            <polygon points="1200,-700 1280,-700 1500,900 1390,900" fill="url(#anBeam)" opacity="0.3" />

            {/* gears rising past = the fall */}
            {GEARS.map((g, i) => (
              <g key={`g${i}`} transform={`translate(${g.x} 0)`} opacity={g.opacity}>
                <g className="an-rise" style={cssVars({ '--from': `${1300 + g.ro}px`, '--to': `${-(g.ro + 350)}px`, '--dur': `${g.dur}s`, '--delay': `${g.delay}s` })}>
                  <g className="an-spin" style={cssVars({ '--spin': `${g.spin}s` })}>
                    <path d={GEAR_PATHS[i]} fill={g.fill} fillRule="evenodd" stroke="rgba(150,180,210,0.28)" strokeWidth="2" />
                  </g>
                </g>
              </g>
            ))}

            {/* glass shards */}
            {SCENERY.shards.map((s, i) => (
              <g key={`s${i}`} transform={`translate(${s.x.toFixed(0)} 0)`}>
                <g className="an-shard" style={cssVars({ '--from': '1300px', '--to': '-300px', '--dur': `${s.dur.toFixed(1)}s`, '--delay': `${s.delay.toFixed(1)}s`, '--rot': `${s.rot.toFixed(0)}deg` })}>
                  <polygon points={s.pts} fill="rgba(190,220,255,0.16)" stroke="rgba(220,238,255,0.55)" strokeWidth="1.2" />
                </g>
              </g>
            ))}

            {/* embers */}
            {SCENERY.embers.map((e, i) => (
              <circle key={`e${i}`} className="an-ember" cx={e.x.toFixed(0)} cy="0" r={e.r.toFixed(1)} fill={e.c}
                style={cssVars({ '--dx': `${e.dx.toFixed(0)}px`, '--dur': `${e.dur.toFixed(1)}s`, '--delay': `${e.delay.toFixed(1)}s` })} />
            ))}

            {/* the pair: falling figure + diving hero + web line */}
            <g className="an-pair">
              {/* faller */}
              <g transform="translate(820 540) scale(2.2)">
                <g className="an-sway">
                  <ellipse cx="0" cy="-10" rx="64" ry="82" fill="url(#anGlow)" />
                  {/* legs trailing below */}
                  <path d="M -8 38 C -14 66 -6 90 -16 116" stroke="#1b2330" strokeWidth="12" strokeLinecap="round" fill="none" />
                  <path d="M 8 38 C 16 64 10 90 20 112" stroke="#1b2330" strokeWidth="12" strokeLinecap="round" fill="none" />
                  {/* coat wings fluttering upward */}
                  <path d="M -12 -2 C -52 -26 -78 -20 -94 -54 C -62 -56 -36 -44 -8 20 Z" fill="#53667a" />
                  <path d="M 12 -2 C 52 -26 78 -20 94 -54 C 62 -56 36 -44 8 20 Z" fill="#60758a" />
                  {/* torso */}
                  <path d="M -15 -8 C -18 18 -12 40 0 46 C 12 40 18 18 15 -8 C 8 -16 -8 -16 -15 -8 Z" fill="#e7ecf1" />
                  <path d="M 0 -10 L 0 44" stroke="#9aa7b4" strokeWidth="1.5" opacity="0.6" />
                  {/* arms reaching up */}
                  <path d="M -12 -6 C -34 -22 -44 -46 -40 -74" stroke="#dbe2e9" strokeWidth="9" strokeLinecap="round" fill="none" />
                  <path d="M 12 -6 C 30 -24 40 -50 36 -80" stroke="#dbe2e9" strokeWidth="9" strokeLinecap="round" fill="none" />
                  <circle cx="-40" cy="-76" r="5.5" fill="#ead6bb" />
                  <circle cx="36" cy="-82" r="5.5" fill="#ead6bb" />
                  {/* head */}
                  <circle cx="0" cy="-30" r="13" fill="#ead6bb" />
                  {/* hair streaming up */}
                  <g transform="translate(0 -40)">
                    <path className="an-hair" d="M -6 2 C -24 -26 -20 -56 -38 -78 C -14 -62 -2 -32 4 2 Z" fill="url(#anHair)" />
                    <path className="an-hair an-hair-b" d="M -3 2 C -6 -34 6 -62 2 -94 C 15 -62 13 -30 9 2 Z" fill="url(#anHair)" />
                    <path className="an-hair an-hair-c" d="M 6 2 C 24 -24 22 -54 40 -76 C 16 -60 4 -30 -2 2 Z" fill="url(#anHair)" />
                  </g>
                </g>
              </g>

              {/* web line: hero's hand -> faller's hand */}
              <path className="an-web" pathLength={1} d="M 573 367 C 620 338 690 342 732 377" fill="none"
                stroke="#f4f8ff" strokeWidth="3" strokeLinecap="round" />

              {/* hero (stylised silhouette, head-first dive) */}
              <g className="an-hero">
                <path d="M 0 -22 C 4 -80 -4 -130 0 -190" stroke="url(#anSuit)" strokeWidth="9" strokeLinecap="round" fill="none" opacity="0.28" />
                <path d="M -6 -10 C -18 -40 -10 -70 -20 -96" stroke="#8a1319" strokeWidth="13" strokeLinecap="round" fill="none" />
                <path d="M 6 -10 C 18 -38 12 -66 22 -90" stroke="#a3171d" strokeWidth="13" strokeLinecap="round" fill="none" />
                <path d="M 10 20 C 26 36 34 56 34 78" stroke="#9c161c" strokeWidth="11" strokeLinecap="round" fill="none" />
                <path d="M -16 -14 C -18 14 -12 34 0 42 C 12 34 18 14 16 -14 C 8 -22 -8 -22 -16 -14 Z" fill="url(#anSuit)" />
                <g stroke="#14050a" strokeWidth="1.3" opacity="0.55">
                  <line x1="0" y1="-8" x2="0" y2="34" /><line x1="0" y1="2" x2="-9" y2="14" /><line x1="0" y1="2" x2="9" y2="14" />
                </g>
                <path d="M -10 20 C -14 50 -6 80 -2 112" stroke="#c71d23" strokeWidth="11" strokeLinecap="round" fill="none" />
                <circle cx="-2" cy="116" r="6.5" fill="#a3171d" />
                <path d="M -15 58 C -18 44 -10 38 0 38 C 10 38 18 44 15 58 C 13 70 7 76 0 76 C -7 76 -13 70 -15 58 Z" fill="url(#anCowl)" />
                <g stroke="#1a0406" strokeWidth="1" opacity="0.45" fill="none">
                  <path d="M -12 56 Q 0 60 12 56" /><path d="M -7 42 L -5 70" /><path d="M 7 42 L 5 70" />
                </g>
                <path d="M -12 60 Q -4 54 -2 62 Q -8 68 -12 60 Z" fill="#f4fbff" />
                <path d="M 12 60 Q 4 54 2 62 Q 8 68 12 60 Z" fill="#f4fbff" />
              </g>
            </g>
          </g>
        </g>

        <rect className="an-flash" x="-2000" y="-1500" width="5600" height="4000" fill="#fff" />
        <g transform="translate(765 420)">
          <circle className="an-ring" r="60" fill="none" stroke="#ffd15c" strokeWidth="4" />
        </g>
      </svg>

      <div className="an-vignette" />

      <div className="an-hud">
        <div className="an-cap" style={{ animationDelay: '2.2s' }}>Closing the distance</div>
        <div className="an-cap" style={{ animationDelay: '4.6s', animationDuration: '1.7s' }}>Web-line holding</div>
        <div className="an-cap" style={{ animationDelay: '6.4s', animationDuration: '3s' }}>Got you</div>
        <div className={`an-sub${waiting ? ' an-status' : ''}`}>
          {waiting ? '// loading portfolio…' : '// aryan singh — full stack engineer'}
        </div>
      </div>

      <button type="button" className="an-btn" onClick={() => setSkipRequested(true)} disabled={skipRequested && !ready}>
        <span>{skipRequested && !ready ? 'Loading…' : ready ? 'Enter portfolio' : 'Skip'}</span>
        <ArrowRight size={14} />
      </button>
    </div>
  );
}
