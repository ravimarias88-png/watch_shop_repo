'use client';
// Unified sunlit ivory & champagne-gold canvas shared by all auth screens.
import React from 'react';

export function SunlitCanvas({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full relative flex flex-col lg:flex-row bg-transparent text-slate-800 overflow-x-hidden">
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 25% 35%, rgba(253, 230, 138, 0.25) 0%, transparent 65%), radial-gradient(circle at 80% 70%, rgba(224, 242, 254, 0.25) 0%, transparent 65%)'
        }}
      />
      <svg viewBox="0 0 1200 800" className="fixed inset-0 w-full h-full pointer-events-none opacity-45" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <g className="animate-gear-cw">
          <circle cx="600" cy="400" r="340" fill="none" stroke="#FDE68A" strokeWidth="2" strokeDasharray="16 12" />
          <circle cx="600" cy="400" r="470" fill="none" stroke="#F59E0B" strokeOpacity="0.16" strokeWidth="1.5" strokeDasharray="8 16" />
        </g>
        <g className="animate-gear-ccw">
          <circle cx="600" cy="400" r="250" fill="none" stroke="#FCD34D" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 10" />
        </g>
      </svg>
      {children}
    </div>
  );
}

