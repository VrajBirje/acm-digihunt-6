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
              className="fill-dh-primary animate-particle"
              style={{ animationDelay: `${delay}s` }}
            />
          );
        })}
      </svg>
    </div>
  );
}
