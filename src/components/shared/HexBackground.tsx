'use client';
// Global animated hexagonal tech artwork background (ported from
// animated_hexagonal_tech_artwork.tsx) rendered fixed behind every page.
import React, { useEffect, useMemo, useRef, useState } from 'react';

function hexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = ((60 * i - 90) * Math.PI) / 180;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

export function HexBackground({
  isPlaying = true,
  speedMultiplier = 1,
  parallaxEnabled = true
}: {
  isPlaying?: boolean;
  speedMultiplier?: number;
  parallaxEnabled?: boolean;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    try {
      const svg = svgRef.current;
      if (!svg) return;
      if (isPlaying && typeof svg.unpauseAnimations === 'function') {
        svg.unpauseAnimations();
      } else if (!isPlaying && typeof svg.pauseAnimations === 'function') {
        svg.pauseAnimations();
      }
    } catch {
      // Graceful fallback if browser restricts SMIL animation controls
    }
  }, [isPlaying]);

  // Subtle window-level pointer parallax that never intercepts UI clicks
  useEffect(() => {
    if (!parallaxEnabled) {
      setTilt({ x: 0, y: 0 });
      return;
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        const nx = e.clientX / (window.innerWidth || 1) - 0.5;
        const ny = e.clientY / (window.innerHeight || 1) - 0.5;
        setTilt({ x: nx * 14, y: ny * 10 });
      });
    };
    const onLeave = () => setTilt({ x: 0, y: 0 });

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, [parallaxEnabled]);

  const leftHexColumn = useMemo(
    () => [
      { cx: 92, cy: 52, r: 21, stroke: '#5d2621', sw: 2.2, delay: '0s', dur: 7 },
      { cx: 92, cy: 102, r: 16, stroke: '#c53924', sw: 1.8, delay: '-1.5s', dur: 8 },
      { cx: 96, cy: 185, r: 26, stroke: '#c63b22', sw: 3.2, delay: '-2.2s', dur: 6.5 },
      { cx: 96, cy: 236, r: 15, stroke: '#3a2220', sw: 2, delay: '-0.8s', dur: 7.5 },
      { cx: 95, cy: 282, r: 22, stroke: '#6c241b', sw: 2.2, delay: '-3.1s', dur: 8.5 },
      { cx: 34, cy: 145, r: 18, stroke: '#a13825', sw: 1.8, delay: '-1.1s', dur: 7.2 },
      { cx: 36, cy: 245, r: 20, stroke: '#8f2e22', sw: 2.1, delay: '-2.8s', dur: 6.8 },
      { cx: 144, cy: 112, r: 11, stroke: '#a34832', sw: 1.6, delay: '-0.5s', dur: 6 },
      { cx: 144, cy: 214, r: 13, stroke: '#9f4e2e', sw: 1.5, delay: '-2.4s', dur: 7.8 },
      { cx: 34, cy: 360, r: 24, stroke: '#ffffff', sw: 2.6, delay: '-1.8s', dur: 7.4 },
      { cx: 122, cy: 396, r: 22, stroke: '#ffffff', sw: 2.4, delay: '-3.4s', dur: 8.2 },
      { cx: 182, cy: 462, r: 25, stroke: '#ffffff', sw: 2.8, delay: '-0.9s', dur: 7.6 }
    ],
    []
  );

  const leftBokehDots = useMemo(
    () => [
      { cx: 68, cy: 492, r: 17, fill: '#6c1f1a', op: 0.85, delay: '0s' },
      { cx: 102, cy: 526, r: 12, fill: '#c8726d', op: 0.55, delay: '-1.2s' },
      { cx: 64, cy: 438, r: 10, fill: '#4f827c', op: 0.45, delay: '-2.5s' },
      { cx: 92, cy: 454, r: 14, fill: '#88b3a8', op: 0.4, delay: '-0.7s' },
      { cx: 118, cy: 492, r: 11, fill: '#6899b5', op: 0.42, delay: '-3.1s' },
      { cx: 68, cy: 356, r: 13, fill: '#9f8754', op: 0.45, delay: '-1.9s' },
      { cx: 128, cy: 330, r: 9, fill: '#b39562', op: 0.38, delay: '-2.8s' },
      { cx: 162, cy: 274, r: 10, fill: '#b28f52', op: 0.32, delay: '-1.4s' },
      { cx: 194, cy: 92, r: 11, fill: '#1e1918', op: 0.65, delay: '-0.4s' },
      { cx: 192, cy: 132, r: 12, fill: '#9b3022', op: 0.72, delay: '-2.1s' }
    ],
    []
  );

  const molecularNodes = useMemo(
    () => [
      { cx: 266, cy: 420, r: 34, fill: 'rgba(255,255,255,0.22)', stroke: '#ffffff', sw: 3.4 },
      { cx: 266, cy: 498, r: 30, fill: 'rgba(122,196,232,0.25)', stroke: '#ffffff', sw: 3 },
      { cx: 266, cy: 562, r: 22, fill: 'rgba(255,255,255,0.45)', stroke: '#ffffff', sw: 2.5 },
      { cx: 382, cy: 418, r: 32, fill: 'rgba(255,255,255,0.22)', stroke: '#ffffff', sw: 3.2 },
      { cx: 382, cy: 486, r: 28, fill: 'rgba(255,255,255,0.18)', stroke: '#ffffff', sw: 2.8 },
      { cx: 472, cy: 418, r: 24, fill: 'rgba(255,255,255,0.3)', stroke: '#ffffff', sw: 2.6 },
      { cx: 472, cy: 486, r: 22, fill: 'rgba(255,255,255,0.28)', stroke: '#ffffff', sw: 2.4 },
      { cx: 386, cy: 274, r: 30, fill: 'rgba(255,255,255,0.18)', stroke: 'rgba(255,255,255,0.85)', sw: 2.4 },
      { cx: 438, cy: 312, r: 24, fill: 'rgba(255,255,255,0.16)', stroke: 'rgba(255,255,255,0.8)', sw: 2 },
      { cx: 472, cy: 256, r: 22, fill: 'rgba(255,255,255,0.2)', stroke: 'rgba(255,255,255,0.75)', sw: 1.8 },
      { cx: 472, cy: 344, r: 22, fill: 'rgba(255,255,255,0.2)', stroke: 'rgba(255,255,255,0.82)', sw: 2 },
      { cx: 196, cy: 420, r: 26, fill: 'rgba(255,255,255,0.24)', stroke: '#ffffff', sw: 2.6 },
      { cx: 196, cy: 486, r: 24, fill: 'rgba(255,255,255,0.2)', stroke: '#ffffff', sw: 2.2 },
      { cx: 312, cy: 148, r: 30, fill: 'none', stroke: '#b43522', sw: 3.4 },
      { cx: 314, cy: 502, r: 31, fill: 'none', stroke: '#b93622', sw: 3.6 }
    ],
    []
  );

  const rightFloatingSquares = useMemo(
    () => [
      { x: 586, y: 66, size: 54, filled: false, delay: '0s', dur: 6.5 },
      { x: 682, y: 40, size: 22, filled: true, delay: '-1.5s', dur: 5.5 },
      { x: 616, y: 174, size: 25, filled: true, delay: '-2.8s', dur: 7.2 },
      { x: 726, y: 314, size: 54, filled: false, delay: '-0.9s', dur: 6.8 },
      { x: 664, y: 348, size: 26, filled: true, delay: '-3.5s', dur: 6 },
      { x: 774, y: 426, size: 20, filled: true, delay: '-2.1s', dur: 5.8 }
    ],
    []
  );

  const lightBokehOrbs = useMemo(
    () => [
      { cx: 432, cy: 86, r: 11, delay: '0s' },
      { cx: 492, cy: 146, r: 16, delay: '-1.4s' },
      { cx: 396, cy: 222, r: 19, delay: '-2.6s' },
      { cx: 562, cy: 198, r: 14, delay: '-0.8s' },
      { cx: 632, cy: 232, r: 22, delay: '-3.2s' },
      { cx: 718, cy: 192, r: 20, delay: '-1.9s' },
      { cx: 604, cy: 338, r: 15, delay: '-2.4s' },
      { cx: 536, cy: 368, r: 18, delay: '-0.6s' },
      { cx: 382, cy: 522, r: 15, delay: '-3.7s' },
      { cx: 560, cy: 486, r: 10, delay: '-1.1s' }
    ],
    []
  );

  const d = (sec: number) => `${(sec / speedMultiplier).toFixed(2)}s`;

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none bg-[#d9eef8] no-print"
      aria-hidden="true"
    >
      <svg
        ref={svgRef}
        viewBox="0 0 820 560"
        preserveAspectRatio="xMidYMid slice"
        className={`w-full h-full block ${!isPlaying ? 'anim-paused' : ''}`}
      >
        <defs>
          <linearGradient id="cwHexBgMaster" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#eef2f4" />
            <stop offset="28%" stopColor="#d7e4e8" />
            <stop offset="52%" stopColor="#89cbe9" />
            <stop offset="82%" stopColor="#b9e6f8" />
            <stop offset="100%" stopColor="#e5f6fd" />
          </linearGradient>

          <radialGradient id="cwHexWarmOchreGlow" cx="16%" cy="28%" r="28%">
            <stop offset="0%" stopColor="#d8a256" stopOpacity="0.62" />
            <stop offset="55%" stopColor="#d9b882" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#d9b882" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="cwHexSageGlow" cx="14%" cy="76%" r="26%">
            <stop offset="0%" stopColor="#72a88a" stopOpacity="0.52" />
            <stop offset="60%" stopColor="#8bbba2" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#8bbba2" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="cwHexSpineShadowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1b6796" stopOpacity="0.0" />
            <stop offset="35%" stopColor="#176191" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#2689c4" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#5dbce7" stopOpacity="0.0" />
          </linearGradient>

          <radialGradient id="cwHexSkyFlare" cx="62%" cy="38%" r="42%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.62" />
            <stop offset="45%" stopColor="#93daf7" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#71c4ea" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="cwHexGlossyBlueSq" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6cd2fa" />
            <stop offset="55%" stopColor="#1d9bf0" />
            <stop offset="100%" stopColor="#0b67b2" />
          </linearGradient>

          <radialGradient id="cwHexWhiteBokehOrb" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="45%" stopColor="#e0f7ff" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="cwHexDepthFill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#3597cc" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0f5382" stopOpacity="0.42" />
          </linearGradient>

          <filter id="cwHexSoftGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* LAYER 1: Ambient Multi-Tone Sky, Ochre & Sage Background */}
        <rect width="820" height="560" fill="url(#cwHexBgMaster)" />
        <rect width="820" height="560" fill="url(#cwHexWarmOchreGlow)" />
        <rect width="820" height="560" fill="url(#cwHexSageGlow)" />
        <rect width="820" height="560" fill="url(#cwHexSkyFlare)" />
        <rect x="175" y="0" width="185" height="560" fill="url(#cwHexSpineShadowGrad)" />

        {/* LAYER 2: Diagonal Technical Grid & Animated Alphanumeric Data Streams */}
        <g style={{ transform: `translate(${tilt.x * 0.25}px, ${tilt.y * 0.25}px)`, transition: 'transform 220ms ease-out' }}>
          <g stroke="#2977a8" strokeOpacity="0.22" strokeWidth="1">
            <line x1="360" y1="-20" x2="840" y2="460" />
            <line x1="430" y1="-20" x2="840" y2="390" />
            <line x1="510" y1="-20" x2="840" y2="310" />
            <line x1="610" y1="-20" x2="840" y2="210" />
            <line x1="290" y1="60" x2="790" y2="560" />
            <line x1="830" y1="10" x2="290" y2="550" />
            <line x1="830" y1="160" x2="430" y2="560" />
            <line x1="730" y1="-20" x2="180" y2="530" />
          </g>

          <g transform="rotate(45 430 60)">
            <text
              x="360"
              y="52"
              fill="#1f76a8"
              fillOpacity="0.32"
              fontFamily="monospace"
              fontSize="13"
              letterSpacing="1.8"
              style={{ animation: `dataStreamSlide ${d(11)} ease-in-out infinite` }}
            >
              316GDSWE#14289%2156G4576544DFTG5545   8901101CW
            </text>
          </g>

          <g transform="rotate(-44 680 120)">
            <text
              x="560"
              y="120"
              fill="#1a76ad"
              fillOpacity="0.35"
              fontFamily="monospace"
              fontSize="13"
              letterSpacing="1.5"
              style={{ animation: `dataStreamSlide ${d(13)} ease-in-out infinite reverse` }}
            >
              1234567890D48E1563Q   1234567890D48E1563Q
            </text>
          </g>

          <g transform="rotate(45 680 420)">
            <text
              x="590"
              y="420"
              fill="#1a76ad"
              fillOpacity="0.38"
              fontFamily="monospace"
              fontSize="13"
              letterSpacing="1.6"
              style={{ animation: `dataStreamSlide ${d(9.5)} ease-in-out infinite` }}
            >
              1234567890D48E1563Q   SYNC-NODE-94
            </text>
          </g>

          {rightFloatingSquares.map((sq, idx) => (
            <g
              key={idx}
              style={{
                animation: `squareDrift ${d(sq.dur)} ease-in-out infinite`,
                animationDelay: sq.delay
              }}
            >
              {sq.filled ? (
                <rect x={sq.x} y={sq.y} width={sq.size} height={sq.size} rx="4" fill="url(#cwHexGlossyBlueSq)" filter="url(#cwHexSoftGlow)" />
              ) : (
                <rect
                  x={sq.x}
                  y={sq.y}
                  width={sq.size}
                  height={sq.size}
                  rx="8"
                  fill="rgba(255,255,255,0.22)"
                  stroke="#38bdf8"
                  strokeWidth="3"
                  filter="url(#cwHexSoftGlow)"
                />
              )}
            </g>
          ))}
        </g>

        {/* LAYER 3: Left-Side Soft Bokeh Dots & Crimson/White Floating Hexagons */}
        <g style={{ transform: `translate(${tilt.x * 0.45}px, ${tilt.y * 0.45}px)`, transition: 'transform 220ms ease-out' }}>
          <g stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1">
            <line x1="94" y1="0" x2="94" y2="560" />
            <line x1="144" y1="0" x2="144" y2="560" />
            <line x1="184" y1="0" x2="184" y2="560" />
          </g>

          {leftBokehDots.map((dot, idx) => (
            <circle
              key={idx}
              cx={dot.cx}
              cy={dot.cy}
              r={dot.r}
              fill={dot.fill}
              fillOpacity={dot.op}
              style={{
                transformOrigin: `${dot.cx}px ${dot.cy}px`,
                animation: `bokehBreathe ${d(5.2 + (idx % 3))} ease-in-out infinite`,
                animationDelay: dot.delay
              }}
            />
          ))}

          {leftHexColumn.map((hx, idx) => (
            <polygon
              key={idx}
              points={hexPoints(hx.cx, hx.cy, hx.r)}
              fill="rgba(255,255,255,0.12)"
              stroke={hx.stroke}
              strokeWidth={hx.sw}
              style={{
                animation: `hexFloatSlow ${d(hx.dur)} ease-in-out infinite`,
                animationDelay: hx.delay
              }}
            />
          ))}
        </g>

        {/* LAYER 4: Connected Molecular Hexagon Network + Animated Light Pulses */}
        <g style={{ transform: `translate(${tilt.x * 0.7}px, ${tilt.y * 0.7}px)`, transition: 'transform 220ms ease-out' }}>
          <g stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeOpacity="0.9">
            <line x1="266" y1="316" x2="266" y2="562" />
            <line x1="266" y1="418" x2="472" y2="418" />
            <line x1="266" y1="486" x2="472" y2="486" />
            <line x1="382" y1="418" x2="382" y2="486" />
            <line x1="472" y1="256" x2="472" y2="486" />
            <line x1="266" y1="420" x2="196" y2="420" />
            <line x1="196" y1="420" x2="196" y2="486" />
            <line x1="386" y1="274" x2="438" y2="312" />
            <line x1="438" y1="312" x2="472" y2="256" />
          </g>

          {molecularNodes.map((node, idx) => (
            <g
              key={idx}
              style={{
                animation: `hexFloatSlow ${d(6.2 + (idx % 4) * 0.7)} ease-in-out infinite`,
                animationDelay: `${-idx * 0.45}s`
              }}
            >
              <polygon points={hexPoints(node.cx, node.cy, node.r)} fill={node.fill} stroke={node.stroke} strokeWidth={node.sw} />
              {node.stroke === '#ffffff' && <circle cx={node.cx} cy={node.cy} r={node.r * 0.18} fill="#ffffff" fillOpacity="0.9" />}
            </g>
          ))}

          <circle r="4.5" fill="#ffffff" filter="url(#cwHexSoftGlow)">
            <animateMotion dur={d(3.2)} repeatCount="indefinite" path="M 266 260 L 266 418 L 382 418 L 472 418 L 472 256" />
          </circle>
          <circle r="4" fill="#38bdf8" filter="url(#cwHexSoftGlow)">
            <animateMotion dur={d(3.8)} repeatCount="indefinite" begin="-1.4s" path="M 266 260 L 266 486 L 382 486 L 472 486" />
          </circle>
          <circle r="3.8" fill="#ffffff" filter="url(#cwHexSoftGlow)">
            <animateMotion dur={d(2.8)} repeatCount="indefinite" begin="-0.7s" path="M 266 310 L 266 420 L 196 420 L 196 486" />
          </circle>
          <circle r="3.5" fill="#e0f2fe" filter="url(#cwHexSoftGlow)">
            <animateMotion dur={d(4.1)} repeatCount="indefinite" begin="-2.1s" path="M 266 562 L 266 418 L 266 260" />
          </circle>
        </g>

        {/* LAYER 5: Hero 3D Layered Isometric Hexagon-Cube Spine */}
        <g style={{ transform: `translate(${tilt.x}px, ${tilt.y}px)`, transition: 'transform 180ms ease-out' }}>
          {[
            { cy: 48, r: 62, op: 0.48, delay: '-2.4s' },
            { cy: 100, r: 64, op: 0.65, delay: '-1.6s' },
            { cy: 158, r: 66, op: 0.85, delay: '-0.8s' },
            { cy: 334, r: 54, op: 0.72, delay: '-1.2s' }
          ].map((layer, idx) => (
            <g
              key={idx}
              style={{
                animation: `hexFloatDeep ${d(5.2)} ease-in-out infinite`,
                animationDelay: layer.delay
              }}
            >
              <polygon points={hexPoints(266, layer.cy, layer.r)} fill="url(#cwHexDepthFill)" stroke="#ffffff" strokeOpacity={layer.op} strokeWidth="4.2" />
              <g stroke="#ffffff" strokeOpacity={layer.op * 0.55} strokeWidth="2">
                <line x1="266" y1={layer.cy} x2={266 + layer.r * 0.866} y2={layer.cy - layer.r * 0.5} />
                <line x1="266" y1={layer.cy} x2={266 - layer.r * 0.866} y2={layer.cy - layer.r * 0.5} />
                <line x1="266" y1={layer.cy} x2="266" y2={layer.cy + layer.r} />
              </g>
            </g>
          ))}

          <g
            style={{
              animation: `hexFloatDeep ${d(5.2)} ease-in-out infinite, cubeGlowPulse ${d(3.4)} ease-in-out infinite`
            }}
          >
            <polygon points={hexPoints(266, 232, 68)} fill="url(#cwHexDepthFill)" stroke="#ffffff" strokeWidth="6.5" strokeLinejoin="miter" />
            <polygon points={`266,164 ${266 + 68 * 0.866},198 266,232 ${266 - 68 * 0.866},198`} fill="rgba(255,255,255,0.22)" />
            <g stroke="#ffffff" strokeWidth="6" strokeLinecap="round">
              <line x1="266" y1="232" x2={266 + 66 * 0.866} y2={232 - 66 * 0.5} />
              <line x1="266" y1="232" x2={266 - 66 * 0.866} y2={232 - 66 * 0.5} />
              <line x1="266" y1="232" x2="266" y2="300" />
            </g>
            <polygon points={hexPoints(266, 232, 19)} fill="#ffffff" />
            <polygon points={hexPoints(266, 304, 17)} fill="#ffffff" />
          </g>
        </g>

        {/* LAYER 6: Radiant White Bokeh Light Flares */}
        <g style={{ transform: `translate(${tilt.x * 1.15}px, ${tilt.y * 1.15}px)`, transition: 'transform 200ms ease-out' }}>
          {lightBokehOrbs.map((orb, idx) => (
            <circle
              key={idx}
              cx={orb.cx}
              cy={orb.cy}
              r={orb.r}
              fill="url(#cwHexWhiteBokehOrb)"
              style={{
                transformOrigin: `${orb.cx}px ${orb.cy}px`,
                animation: `bokehBreathe ${d(3.8 + (idx % 3) * 0.9)} ease-in-out infinite`,
                animationDelay: orb.delay
              }}
            />
          ))}
        </g>
      </svg>

      {/* Soft sunlit light-veil so white cards & dark-slate typography stay crisp */}
      <div className="absolute inset-0 bg-white/30" />
    </div>
  );
}

