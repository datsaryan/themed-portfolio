import React, { useRef, useState } from 'react';
import { motion, useScroll, useTransform, useReducedMotion, type MotionValue } from 'motion/react';
import { ProjectItem } from '../../data/resumeData';
import { useResumeData } from '../../data/useResumeData';
import { SpideyWebOverlay } from '../effects/SpideyWebOverlay';
import { ProjectModal } from './ProjectModal';
import { Target, ExternalLink, Github, Sparkles, Terminal } from 'lucide-react';
import { sound } from '../../audio/soundEngine';
import { Reveal } from '../effects/ScrollReveal';

/* ------------------------------------------------------------------ */
/* Mission card (shared by the stacked layout and the reduced-motion   */
/* grid fallback)                                                      */
/* ------------------------------------------------------------------ */

interface MissionCardProps {
  mission: ProjectItem;
  index: number;
  rippleId: string | null;
  onOpen: (mission: ProjectItem, rect: DOMRect) => void;
  className?: string;
  /** Darkens the card as later missions stack on top of it (0 = clear, 1 = black). */
  dim?: MotionValue<number>;
}

const MissionCard: React.FC<MissionCardProps> = ({ mission, index, rippleId, onOpen, className = '', dim }) => (
  <div
    onClick={(e) => {
      // Don't open the dossier when the click was on a GitHub / live link.
      if ((e.target as HTMLElement).closest('a')) return;
      onOpen(mission, e.currentTarget.getBoundingClientRect());
    }}
    className={`group relative bg-surface border comic-border p-6 sm:p-7 cursor-pointer flex flex-col justify-between transition-all duration-200 overflow-hidden ${
      rippleId === mission.id ? 'border-spider shadow-[0_0_24px_4px_rgba(230,36,41,0.55)]' : 'border-borderDark'
    } ${className}`}
    role="button"
    tabIndex={0}
    onKeyDown={(e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onOpen(mission, e.currentTarget.getBoundingClientRect());
      }
    }}
    aria-label={`Open mission dossier for ${mission.title}`}
  >
    {/* Halftone corner texture on hover */}
    <div className="absolute top-0 right-0 w-32 h-32 bg-halftone-red opacity-0 group-hover:opacity-20 transition-opacity pointer-events-none" />

    {/* Spider-red ripple flash on card click */}
    <div
      className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${
        rippleId === mission.id ? 'opacity-100' : 'opacity-0'
      }`}
      style={{ background: 'radial-gradient(circle at center, rgba(230,36,41,0.22) 0%, rgba(230,36,41,0.06) 55%, transparent 80%)' }}
    />

    <div>
      {/* Top Mission Tape */}
      <div className="flex items-center justify-between border-b border-borderDark/80 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 bg-spider text-white font-mono text-xs font-bold uppercase tracking-wider shadow-comic-black">
            {mission.missionNumber}
          </span>
          <span className="text-[11px] font-mono text-graffiti-yellow font-semibold uppercase">{mission.dates}</span>
        </div>
        <span className="text-[10px] font-mono text-subtext bg-ink px-2 py-0.5 border border-borderDark">
          SECTOR: {index + 1}
        </span>
      </div>

      {/* Title & Subtitle */}
      <h3 className="font-display text-2xl sm:text-3xl text-headline uppercase tracking-wide group-hover:text-spider transition-colors">
        {mission.title}
      </h3>
      <p className="text-xs sm:text-sm font-mono text-subtext mt-1">{mission.subtitle}</p>

      {/* Summary */}
      <p className="text-sm font-sans text-paper/80 mt-4 leading-relaxed line-clamp-3">{mission.summary}</p>

      {/* Tech Stack Chips */}
      <div className="flex flex-wrap gap-1.5 mt-5">
        {mission.techStack.slice(0, 6).map((tech) => (
          <span
            key={tech}
            className="px-2 py-0.5 bg-ink text-subtext font-mono text-[11px] border border-borderDark/80 group-hover:border-spider/40 transition-colors"
          >
            {tech}
          </span>
        ))}
        {mission.techStack.length > 6 && (
          <span className="px-2 py-0.5 bg-ink text-spider font-mono text-[11px] border border-borderDark">
            +{mission.techStack.length - 6} MORE
          </span>
        )}
      </div>
    </div>

    {/* Footer: actions + Spidey web cue */}
    <div className="mt-7 pt-4 border-t border-borderDark flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-spider group-hover:underline">
        <Terminal className="w-3.5 h-3.5" />
        <span>SLING WEB &bull; OPEN DOSSIER</span>
      </div>

      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
        {mission.githubUrl && (
          <a
            href={mission.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => sound.playClick()}
            title="View GitHub Repository"
            className="p-2 bg-ink hover:bg-spider text-subtext hover:text-white border border-borderDark transition-colors"
          >
            <Github className="w-4 h-4" />
          </a>
        )}
        {mission.liveUrl && (
          <a
            href={mission.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => sound.playClick()}
            title="View Live Deployment"
            className="p-2 bg-ink hover:bg-venom-purple text-subtext hover:text-white border border-borderDark transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        )}
      </div>
    </div>

    {/* Decorative Corner Web Tick */}
    <div className="absolute -bottom-2 -right-2 w-8 h-8 pointer-events-none opacity-20 group-hover:opacity-100 transition-opacity">
      <svg viewBox="0 0 100 100" fill="none" stroke="#e62429" strokeWidth="6">
        <path d="M 0,100 Q 50,50 100,0" />
        <path d="M 40,100 Q 70,70 100,40" />
      </svg>
    </div>

    {/* Depth shading: earlier missions darken as newer ones stack over them */}
    {dim && <motion.div style={{ opacity: dim }} className="absolute inset-0 bg-void pointer-events-none z-10" />}
  </div>
);

/* ------------------------------------------------------------------ */
/* Scroll-driven stacking                                              */
/* ------------------------------------------------------------------ */

const STICKY_TOP = 96; // px: clears the fixed navbar
const STICKY_STEP = 18; // px: how much of each buried card's top edge stays visible

interface StackItemProps {
  mission: ProjectItem;
  index: number;
  total: number;
  progress: MotionValue<number>;
  rippleId: string | null;
  onOpen: (mission: ProjectItem, rect: DOMRect) => void;
}

/**
 * Every value below is a pure function of scroll position, so it is fully
 * reversible: scrolling down the next mission rises out from behind the
 * current one and the current one shrinks + darkens into the stack; scrolling
 * back up the stack un-compresses and each mission "evolves" back out again.
 */
const StackItem: React.FC<StackItemProps> = ({ mission, index, total, progress, rippleId, onOpen }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const isLast = index === total - 1;

  // 1) Being buried by the missions that follow.
  const depth = total - 1 - index; // how many cards will stack on top of this one
  const buryStart = index / total;
  const scale = useTransform(progress, [buryStart, 1], [1, 1 - depth * 0.045]);
  const dim = useTransform(progress, [buryStart, 1], [0, Math.min(0.55, depth * 0.14)]);

  // 2) This card's own entrance: it rises up and un-tilts as it arrives.
  const { scrollYProgress: entry } = useScroll({ target: wrapRef, offset: ['start 95%', 'start 40%'] });
  const rotateX = useTransform(entry, [0, 1], index === 0 ? [0, 0] : [10, 0]);
  const lift = useTransform(entry, [0, 1], index === 0 ? [0, 0] : [60, 0]);

  return (
    <div
      ref={wrapRef}
      className={`sticky ${isLast ? '' : 'mb-[22vh] md:mb-[26vh]'}`}
      style={{ top: STICKY_TOP + index * STICKY_STEP, perspective: 1400 }}
    >
      <motion.div style={{ scale, transformOrigin: 'top center', willChange: 'transform' }}>
        <motion.div style={{ rotateX, y: lift, transformOrigin: 'top center', willChange: 'transform' }}>
          <MissionCard
            mission={mission}
            index={index}
            rippleId={rippleId}
            onOpen={onOpen}
            dim={dim}
            className="h-[500px] sm:h-[440px] max-w-4xl mx-auto"
          />
        </motion.div>
      </motion.div>
    </div>
  );
};

/* ------------------------------------------------------------------ */

export const ProjectsSection: React.FC = () => {
  const { missions } = useResumeData();
  const reducedMotion = useReducedMotion();
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [webOrigin, setWebOrigin] = useState<{ x: number; y: number } | null>(null);
  const [rippleId, setRippleId] = useState<string | null>(null);

  const stackRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: stackRef, offset: ['start start', 'end end'] });

  const openMission = (project: ProjectItem, rect: DOMRect) => {
    // Ripple flash effect
    setRippleId(project.id);
    setTimeout(() => setRippleId(null), 420);

    // Sound: click + thwip combo on card open
    sound.playClick();
    sound.playThwip();

    setWebOrigin({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    setSelectedProject(project);
  };

  const closeMission = () => {
    setSelectedProject(null);
    setWebOrigin(null);
  };

  return (
    <section id="projects" className="relative py-20 px-4 sm:px-6 max-w-7xl mx-auto">
      {/* Section Header */}
      <Reveal className="mb-12">
        <div className="flex items-center gap-2 mb-2 font-mono text-xs uppercase tracking-widest text-spider font-bold">
          <Target className="w-4 h-4" />
          <span>ACTIVE MISSIONS // {String(missions.length).padStart(2, '0')}</span>
          <span className="text-borderDark">————</span>
          <span className="text-subtext">FIELD OPERATIONS & CASE FILES</span>
        </div>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-4xl sm:text-6xl text-headline uppercase tracking-tight flex items-center gap-3">
              <span>TACTICAL</span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-spider to-graffiti-yellow">
                MISSIONS
              </span>
            </h2>
            <p className="text-sm sm:text-base text-subtext mt-2 font-mono">
              // SCROLL TO EVOLVE EACH MISSION &bull; SELECT ANY TO DEPLOY THE SPIDEY WEB & ACCESS DECLASSIFIED ARCHITECTURE
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-ink border border-spider/60 text-spider font-mono text-xs font-bold uppercase shadow-comic-black">
            <Sparkles className="w-4 h-4" />
            <span>INTERACTIVE SPIDEY WEB ENABLED</span>
          </div>
        </div>
      </Reveal>

      {reducedMotion ? (
        /* Reduced motion: plain static grid, no scroll-linked animation. */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {missions.map((mission, index) => (
            <MissionCard
              key={mission.id}
              mission={mission}
              index={index}
              rippleId={rippleId}
              onOpen={openMission}
              className={missions.length % 2 === 1 && index === missions.length - 1 ? 'md:col-span-2' : ''}
            />
          ))}
        </div>
      ) : (
        /* Scroll-linked stack: cards pile up on scroll down, unpile on scroll up. */
        <div ref={stackRef} className="relative">
          {missions.map((mission, index) => (
            <StackItem
              key={mission.id}
              mission={mission}
              index={index}
              total={missions.length}
              progress={scrollYProgress}
              rippleId={rippleId}
              onOpen={openMission}
            />
          ))}
        </div>
      )}

      {/* Dynamic Procedural Spidey Web Modal Triggered on Click */}
      {selectedProject && (
        <SpideyWebOverlay
          originX={webOrigin?.x}
          originY={webOrigin?.y}
          accentColor={selectedProject.accentColor}
          onClose={closeMission}
        >
          <ProjectModal project={selectedProject} onClose={closeMission} />
        </SpideyWebOverlay>
      )}
    </section>
  );
};
