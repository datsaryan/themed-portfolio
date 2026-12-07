import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Radar, Loader2, CheckCircle2, AlertTriangle, ArrowRight, Eraser, Wand2 } from 'lucide-react';
import { useResumeData } from '../../data/useResumeData';
import { useFitEnabled } from '../../data/useFitEnabled';
import { FIT_MAX_CHARS, FIT_MIN_CHARS, fetchFitEnabled, runFitCheck } from '../../services/api';
import type { FitError, FitResult, FitVerdict } from '../../services/api';
import { sound } from '../../audio/soundEngine';
import { Reveal } from '../effects/ScrollReveal';
import { scrollToTarget } from '../effects/SmoothScroll';

const EXAMPLE_JD = `Junior Full Stack Developer

We are looking for a developer to join our product team. You will build and maintain features across our React frontend and Java Spring Boot backend, design PostgreSQL schemas, and ship REST APIs used by our customers.

Requirements:
- Experience with Java and Spring Boot
- React and modern JavaScript or TypeScript
- Solid SQL / PostgreSQL knowledge
- Understanding of authentication and authorization
- Familiarity with Docker and deploying to the cloud
- Comfortable with Git and writing tests
- Nice to have: experience with multi-tenant systems, Kubernetes, 3+ years of professional experience`;

const VERDICT_UI: Record<FitVerdict, { label: string; color: string }> = {
  STRONG: { label: 'STRONG FIT', color: '#22c55e' },
  PARTIAL: { label: 'PARTIAL FIT', color: '#ffd15c' },
  WEAK: { label: 'WEAK FIT', color: '#ff7a1a' },
  NOT_A_JOB: { label: 'NOT A JOB POST', color: '#9aa4b2' },
};

const ERROR_TEXT: Record<FitError, string> = {
  'rate-limited': "You've used the scanner a few times already. Please try again a bit later, or just message me directly.",
  invalid: `Paste a real job description (${FIT_MIN_CHARS} to ${FIT_MAX_CHARS} characters).`,
  unavailable: 'The scanner is unavailable right now. Please try again later.',
  network: "Couldn't reach the server. Check your connection and try again.",
  timeout: 'The scan took too long. Please try again.',
};

type Phase = { kind: 'idle' } | { kind: 'loading' } | { kind: 'done'; result: FitResult } | { kind: 'error'; error: FitError };

export const FitSection: React.FC = () => {
  const enabled = useFitEnabled();
  const { missions } = useResumeData();
  const reduced = useReducedMotion();
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const inFlight = useRef(false);
  const warmed = useRef(false);
  const [slow, setSlow] = useState(false);

  // After a few seconds of waiting, explain why (free hosting wakes up slowly).
  const isLoading = phase.kind === 'loading';
  useEffect(() => {
    if (!isLoading) { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(t);
  }, [isLoading]);

  // Wake the backend while the visitor is still typing or pasting, so the scan itself starts fast.
  const warmUp = () => {
    if (warmed.current) return;
    warmed.current = true;
    void fetchFitEnabled();
  };

  // Hidden until the backend says the feature is on (see useFitEnabled).
  if (!enabled) return null;

  const length = text.trim().length;
  const tooShort = length < FIT_MIN_CHARS;
  const loading = phase.kind === 'loading';

  const run = async () => {
    if (inFlight.current || tooShort) return;
    inFlight.current = true;
    sound.playThwip();
    setPhase({ kind: 'loading' });
    const outcome = await runFitCheck(text.trim());
    inFlight.current = false;
    setPhase(outcome.ok ? { kind: 'done', result: outcome.data } : { kind: 'error', error: outcome.error });
  };

  const missionById = (id: string | null) => (id ? missions.find((m) => m.id === id) : undefined);

  return (
    <section id="fit" className="relative py-20 px-4 sm:px-6 max-w-5xl mx-auto">
      <Reveal className="mb-10">
        <div className="flex items-center gap-2 mb-2 font-mono text-xs uppercase tracking-widest text-spider font-bold">
          <Radar className="w-4 h-4" />
          <span>FIT SCAN</span>
          <span className="text-borderDark">————</span>
          <span className="text-subtext">JOB MATCH ANALYSIS</span>
        </div>
        <h2 className="font-display text-4xl sm:text-6xl text-headline uppercase tracking-tight flex flex-wrap items-center gap-x-3">
          <span>RUN A</span>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-spider to-graffiti-yellow">FIT SCAN</span>
        </h2>
        <p className="text-sm sm:text-base text-subtext mt-3 font-mono max-w-2xl">
          // Paste a job description. The scan compares it with my real missions, skills and credentials and tells you
          honestly where I fit and where I don&apos;t.
        </p>
      </Reveal>

      <div className="bg-surface border border-borderDark comic-border p-5 sm:p-7">
        <label htmlFor="fit-jd" className="block font-mono text-xs font-bold uppercase tracking-wider text-subtext mb-2">
          Job description
        </label>
        <textarea
          id="fit-jd"
          value={text}
          maxLength={FIT_MAX_CHARS}
          onChange={(e) => setText(e.target.value)}
          onFocus={warmUp}
          disabled={loading}
          rows={9}
          placeholder="Paste the role's description or requirements here…"
          className="w-full bg-ink border border-borderDark focus:border-spider outline-none p-3 text-sm font-sans text-paper placeholder:text-subtext/60 resize-y disabled:opacity-60"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <span className={`font-mono text-[11px] ${tooShort && length > 0 ? 'text-graffiti-yellow' : 'text-subtext'}`}>
            {length}/{FIT_MAX_CHARS}
            {tooShort && length > 0 ? ` · at least ${FIT_MIN_CHARS} characters` : ''}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => { sound.playClick(); setText(EXAMPLE_JD); setPhase({ kind: 'idle' }); }}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-ink border border-borderDark hover:border-spider text-subtext hover:text-white font-mono text-xs font-bold uppercase transition-colors disabled:opacity-50"
            >
              <Wand2 className="w-3.5 h-3.5" /> Try an example
            </button>
            <button
              type="button"
              onClick={() => { sound.playClick(); setText(''); setPhase({ kind: 'idle' }); }}
              disabled={loading || text.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-ink border border-borderDark hover:border-spider text-subtext hover:text-white font-mono text-xs font-bold uppercase transition-colors disabled:opacity-50"
            >
              <Eraser className="w-3.5 h-3.5" /> Clear
            </button>
            <button
              type="button"
              onClick={run}
              disabled={loading || tooShort}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-spider text-white font-mono text-sm font-bold uppercase tracking-wider shadow-comic-black hover:brightness-110 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radar className="w-4 h-4" />}
              {loading ? 'Scanning…' : 'Run fit scan'}
            </button>
          </div>
        </div>
      </div>

      <div aria-live="polite" className="mt-6">
        {loading && (
          <div className="relative overflow-hidden bg-surface border border-borderDark p-6 font-mono text-sm text-subtext">
            <span>
              // comparing against missions, skills and credentials…
              {slow && <span className="block mt-1 text-[11px] text-subtext/80">// the free server may be waking up. This can take up to a minute the first time.</span>}
            </span>
            {!reduced && (
              <motion.div
                className="absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-spider/25 to-transparent"
                initial={{ x: '-100%' }}
                animate={{ x: '600%' }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
              />
            )}
          </div>
        )}

        {phase.kind === 'error' && (
          <div className="flex items-start gap-3 bg-surface border border-spider/60 p-5 text-sm text-paper" role="alert">
            <AlertTriangle className="w-5 h-5 text-spider shrink-0 mt-0.5" />
            <span>{ERROR_TEXT[phase.error]}</span>
          </div>
        )}

        {phase.kind === 'done' && (
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="bg-surface border border-borderDark comic-border p-5 sm:p-7"
          >
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <span
                className="px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-black"
                style={{ backgroundColor: VERDICT_UI[phase.result.verdict].color }}
              >
                {VERDICT_UI[phase.result.verdict].label}
              </span>
            </div>
            <p className="text-base text-paper leading-relaxed">{phase.result.summary}</p>

            {phase.result.verdict !== 'NOT_A_JOB' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <div>
                  <h3 className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#22c55e] mb-3">
                    <CheckCircle2 className="w-4 h-4" /> Where I match
                  </h3>
                  {phase.result.matches.length === 0 && <p className="text-sm text-subtext">Nothing clearly matched.</p>}
                  <ul className="space-y-3">
                    {phase.result.matches.map((m, i) => {
                      const mission = missionById(m.missionId);
                      return (
                        <li key={i} className="border-l-2 border-[#22c55e]/70 pl-3">
                          <div className="text-sm font-semibold text-headline">{m.requirement}</div>
                          <div className="text-sm text-paper/80 mt-0.5">{m.evidence}</div>
                          {mission && (
                            <button
                              type="button"
                              onClick={() => { sound.playClick(); scrollToTarget('#projects'); }}
                              className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 bg-ink border border-borderDark hover:border-spider font-mono text-[11px] text-subtext hover:text-white transition-colors"
                            >
                              {mission.missionNumber} · {mission.title} <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div>
                  <h3 className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-graffiti-yellow mb-3">
                    <AlertTriangle className="w-4 h-4" /> Gaps (honest)
                  </h3>
                  {phase.result.gaps.length === 0 && <p className="text-sm text-subtext">No clear gaps found.</p>}
                  <ul className="space-y-3">
                    {phase.result.gaps.map((g, i) => (
                      <li key={i} className="border-l-2 border-graffiti-yellow/70 pl-3">
                        <div className="text-sm font-semibold text-headline">{g.requirement}</div>
                        {g.note && <div className="text-sm text-paper/80 mt-0.5">{g.note}</div>}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <div className="mt-6 pt-4 border-t border-borderDark flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[11px] text-subtext max-w-xl">
                // Generated by AI from the data on this site. Double-check anything important, or just ask me.
              </p>
              {phase.result.verdict !== 'NOT_A_JOB' && (
                <button
                  type="button"
                  onClick={() => { sound.playThwip(); scrollToTarget('#contact'); }}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-spider text-white font-mono text-xs font-bold uppercase tracking-wider shadow-comic-black hover:brightness-110 transition"
                >
                  Let&apos;s talk <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
};
