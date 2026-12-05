import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring, useTransform, useReducedMotion } from 'motion/react';
import { useResumeData } from '../../data/useResumeData';
import { Cpu, Server, Layout, Database, Wrench, ShieldCheck, Terminal, CheckCircle2 } from 'lucide-react';
import { sound } from '../../audio/soundEngine';
import { Reveal } from '../effects/ScrollReveal';


/** How many columns the skills grid currently has (matches md:grid-cols-2 / lg:grid-cols-3). */
const useGridColumns = (): number => {
  const read = () => (window.innerWidth >= 1024 ? 3 : window.innerWidth >= 768 ? 2 : 1);
  const [cols, setCols] = useState(read);
  useEffect(() => {
    const onResize = () => setCols(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return cols;
};

interface SlideInProps {
  index: number;
  cols: number;
  children: React.ReactNode;
}

/**
 * Scroll-linked slide: the card glides in from the side as it enters the
 * viewport and glides back out when you scroll up again (fully reversible).
 * Left column slides in from the left, right column from the right, the
 * middle column rises from below.
 */
const SlideIn: React.FC<SlideInProps> = ({ index, cols, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const col = index % cols;
  const dist = cols === 1 ? 70 : 140;
  let fromX = 0;
  let fromY = 0;
  if (cols === 1) fromX = index % 2 === 0 ? -dist : dist;
  else if (cols === 2) fromX = col === 0 ? -dist : dist;
  else if (col === 0) fromX = -dist;
  else if (col === 2) fromX = dist;
  else fromY = 90;

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 100%', 'start 62%'] });
  const progress = useSpring(scrollYProgress, { stiffness: 110, damping: 24, mass: 0.6 });
  const x = useTransform(progress, [0, 1], [fromX, 0]);
  const y = useTransform(progress, [0, 1], [fromY, 0]);
  const opacity = useTransform(progress, [0, 0.7], [0, 1]);
  const scale = useTransform(progress, [0, 1], [0.94, 1]);

  if (reduced) return <div>{children}</div>;

  return (
    <motion.div ref={ref} style={{ x, y, opacity, scale, willChange: 'transform' }}>
      {children}
    </motion.div>
  );
};

export const SkillsSection: React.FC = () => {
  const { skillCategories } = useResumeData();
  const cols = useGridColumns();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [rippleCategory, setRippleCategory] = useState<string | null>(null);

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Terminal':
        return <Terminal className="w-5 h-5 text-spider" />;
      case 'Server':
        return <Server className="w-5 h-5 text-venom-purple" />;
      case 'Layout':
        return <Layout className="w-5 h-5 text-graffiti-yellow" />;
      case 'Database':
        return <Database className="w-5 h-5 text-graffiti-cyan" />;
      case 'Wrench':
        return <Wrench className="w-5 h-5 text-spider-bright" />;
      case 'ShieldCheck':
        return <ShieldCheck className="w-5 h-5 text-green-400" />;
      default:
        return <Cpu className="w-5 h-5 text-paper" />;
    }
  };

  const handleCategoryClick = (category: string) => {
    const isSelected = selectedCategory === category;
    // Ripple flash
    setRippleCategory(category);
    setTimeout(() => setRippleCategory(null), 420);
    // Sound: click + thwip combo
    sound.playClick();
    sound.playThwip();
    setSelectedCategory(isSelected ? null : category);
  };

  return (
    <section id="skills" className="relative py-20 px-4 sm:px-6 max-w-7xl mx-auto">
      {/* Section Header */}
      <Reveal className="mb-12">
        <div className="flex items-center gap-2 mb-2 font-mono text-xs uppercase tracking-widest text-spider font-bold">
          <Cpu className="w-4 h-4" />
          <span>SUIT MODULES // 02</span>
          <span className="text-borderDark">————</span>
          <span className="text-subtext">TECHNICAL CAPABILITIES</span>
        </div>
        <h2 className="font-display text-4xl sm:text-6xl text-headline uppercase tracking-tight flex items-center gap-3">
          <span>THE SUIT</span>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-spider via-venom-purple to-graffiti-yellow">
            SYSTEMS
          </span>
        </h2>
        <p className="text-sm sm:text-base text-subtext mt-2 font-mono">
          // ZERO ARBITRARY PERCENTAGES. RIGOROUS SKILLS EXTRACTED DIRECTLY FROM VERIFIED PRODUCTION WORK.
        </p>
      </Reveal>

      {/* Skills Matrix Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {skillCategories.map((cat, index) => {
          const isSelected = selectedCategory === cat.category;
          const isRippling = rippleCategory === cat.category;
          return (
            <SlideIn key={cat.category} index={index} cols={cols}>
            <div
              onClick={() => handleCategoryClick(cat.category)}
              className={`relative h-full bg-surface border p-6 comic-border cursor-pointer transition-all overflow-hidden ${
                isSelected
                  ? 'border-spider shadow-comic-hard bg-surface'
                  : isRippling
                  ? 'border-spider shadow-[0_0_20px_3px_rgba(230,36,41,0.5)]'
                  : 'border-borderDark hover:border-spider/60'
              }`}
            >
              {/* Radial spider-red ripple flash on click */}
              <div
                className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${
                  isRippling ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  background:
                    'radial-gradient(circle at center, rgba(230,36,41,0.22) 0%, rgba(230,36,41,0.06) 55%, transparent 80%)',
                }}
              />

              {/* Top Module Tape */}
              <div className="flex items-center justify-between border-b border-borderDark/80 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  {getIcon(cat.icon)}
                  <span className="font-mono text-xs font-bold text-headline uppercase tracking-wider">
                    {cat.category}
                  </span>
                </div>
                <span className="text-[10px] font-mono text-subtext bg-ink px-2 py-0.5 border border-borderDark">
                  {cat.suitModule}
                </span>
              </div>

              {/* Description */}
              <p className="text-xs font-sans text-subtext mb-5 leading-relaxed">
                {cat.description}
              </p>

              {/* Skills Tags / Suit Nodes */}
              <div className="flex flex-wrap gap-2">
                {cat.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-ink text-paper font-mono text-xs font-medium border border-borderDark/80 hover:border-spider hover:text-headline transition-colors"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-spider" />
                    <span>{skill}</span>
                  </span>
                ))}
              </div>

              {/* Bottom Telemetry Status */}
              <div className="mt-5 pt-3 border-t border-borderDark/40 flex items-center justify-between text-[10px] font-mono text-subtext">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-spider" />
                  VERIFIED IN RESUME
                </span>
                <span className="text-spider font-bold">STATUS: DEPLOYABLE</span>
              </div>
            </div>
            </SlideIn>
          );
        })}
      </div>
    </section>
  );
};
