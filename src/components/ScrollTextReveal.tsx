import React, { useEffect, useRef, useState } from 'react';

interface ScrollTextProps {
  text: string;
  className?: string;
  wordClassName?: string;
  highlightColor?: string;
  baseColor?: string;
}

// Word-by-word scroll text reveal component that glows as user scrolls
export function ScrollText({
  text,
  className = '',
  wordClassName = '',
  highlightColor = 'text-emerald-300 drop-shadow-[0_0_12px_rgba(16,185,129,0.5)]',
  baseColor = 'text-zinc-600',
}: ScrollTextProps) {
  const containerRef = useRef<HTMLParagraphElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      // Calculate progress from 0 (when top enters lower screen) to 1 (when reached middle screen)
      const start = windowHeight * 0.88;
      const end = windowHeight * 0.35;
      const current = rect.top;

      let progress = (start - current) / (start - end);
      progress = Math.max(0, Math.min(1, progress));
      setScrollProgress(progress);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const words = text.split(' ');

  return (
    <p ref={containerRef} className={`flex flex-wrap gap-x-[0.3em] gap-y-1.5 ${className}`}>
      {words.map((word, idx) => {
        const wordThreshold = idx / words.length;
        const isRevealed = scrollProgress >= wordThreshold;
        const wordOpacity = Math.max(0.2, Math.min(1, (scrollProgress - wordThreshold) * 4 + 0.2));

        return (
          <span
            key={idx}
            className={`transition-all duration-300 transform-gpu inline-block ${wordClassName} ${
              isRevealed ? highlightColor : baseColor
            }`}
            style={{
              opacity: wordOpacity,
              transform: `translateY(${(1 - Math.min(1, wordOpacity)) * 10}px)`,
            }}
          >
            {word}
          </span>
        );
      })}
    </p>
  );
}

interface ScrollRevealBoxProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

// Scroll reveal card/box wrapper with 3D tilt, slide-up and scale transition
export function ScrollRevealBox({
  children,
  className = '',
  delayMs = 0,
}: ScrollRevealBoxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out transform-gpu ${className} ${
        isVisible
          ? 'opacity-100 translate-y-0 scale-100 filter-none'
          : 'opacity-0 translate-y-12 scale-95 blur-xs'
      }`}
      style={{ transitionDelay: `${delayMs}ms` }}
    >
      {children}
    </div>
  );
}
