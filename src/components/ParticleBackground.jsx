import React from 'react';

export default function ParticleBackground({ count = 20 }) {
  const particles = Array.from({ length: count });
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <svg className="absolute inset-0 h-full w-full opacity-30" aria-hidden>
        {particles.map((_, i) => {
          const x = Math.random() * 100;
          const y = Math.random() * 100;
          const r = 1 + Math.random() * 2.5;
          const delay = (Math.random() * 6).toFixed(2);
          return (
            <circle
              key={i}
              cx={`${x}%`}
              cy={`${y}%`}
              r={r}
              className="animate-particle"
              style={{ animationDelay: `${delay}s` }}
              fill={`url(#grad-${i})`}
            />
          );
        })}
        {/* Gradients */}
        {particles.map((_, i) => (
          <linearGradient id={`grad-${i}`} key={`g-${i}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#DC0000" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#FF6B00" stopOpacity="0.6" />
          </linearGradient>
        ))}
      </svg>
    </div>
  );
}
