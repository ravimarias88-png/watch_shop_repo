import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Play, Pause, Sparkles, Maximize2, Minimize2, Layers, Gauge } from 'lucide-react';

/**
 * Generates SVG polygon point coordinates for a pointy-top regular hexagon.
 * @param {number} cx - Center X coordinate
 * @param {number} cy - Center Y coordinate
 * @param {number} r - Outer radius
 * @returns {string} Space-separated "x,y" polygon points
 */
function hexPoints(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const angle = ((60 * i - 90) * Math.PI) / 180;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

/**
 * Reusable Animated Hexagonal Network Component matching the attached artwork.
 * Can be embedded at any size inside login panels, hero cards, or SaaS banners.
 */
function HexNetworkCanvas({ isPlaying, speedMultiplier, parallaxEnabled }) {
  const svgRef = useRef(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  // Pause or resume native SVG <animateMotion> / <animate> timelines when toggled
  useEffect(() => {
    try {
      if (!svgRef.current) return;
      if (isPlaying && typeof svgRef.current.unpauseAnimations === 'function') {
        svgRef.current.unpauseAnimations();
      } else if (!isPlaying && typeof svgRef.current.pauseAnimations === 'function') {
        svgRef.current.pauseAnimations();
      }
    } catch {
      // Graceful fallback if browser restricts SMIL animation controls
    }
  }, [isPlaying]);

  // Subtle interactive pointer parallax for layered 3D depth
  const handlePointerMove = (e) => {
    if (!parallaxEnabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: nx * 16, y: ny * 12 });
  };

  const handlePointerLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  // Precomputed geometric elements mirroring the attached background composition
  const leftHexColumn = useMemo(
    () => [
      { cx: 92, cy: 52, r: 21, stroke: '#5d2621', sw: 2.2, delay: '0s', dur: '7s' },
      { cx: 92, cy: 102, r: 16, stroke: '#c53924', sw: 1.8, delay: '-1.5s', dur: '8s' },
      { cx: 96, cy: 185, r: 26, stroke: '#c63b22', sw: 3.2, delay: '-2.2s', dur: '6.5s' },
      { cx: 96, cy: 236, r: 15, stroke: '#3a2220', sw: 2, delay: '-0.8s', dur: '7.5s' },
      { cx: 95, cy: 282, r: 22, stroke: '#6c241b', sw: 2.2, delay: '-3.1s', dur: '8.5s' },
      { cx: 34, cy: 145, r: 18, stroke: '#a13825', sw: 1.8, delay: '-1.1s', dur: '7.2s' },
      { cx: 36, cy: 245, r: 20, stroke: '#8f2e22', sw: 2.1, delay: '-2.8s', dur: '6.8s' },
      { cx: 144, cy: 112, r: 11, stroke: '#a34832', sw: 1.6, delay: '-0.5s', dur: '6s' },
      { cx: 144, cy: 214, r: 13, stroke: '#9f4e2e', sw: 1.5, delay: '-2.4s', dur: '7.8s' },
      { cx: 34, cy: 360, r: 24, stroke: '#ffffff', sw: 2.6, delay: '-1.8s', dur: '7.4s' },
      { cx: 122, cy: 396, r: 22, stroke: '#ffffff', sw: 2.4, delay: '-3.4s', dur: '8.2s' },
      { cx: 182, cy: 462, r: 25, stroke: '#ffffff', sw: 2.8, delay: '-0.9s', dur: '7.6s' }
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
      // Central downward spine below hero cube
      { cx: 266, cy: 420, r: 34, fill: 'rgba(255,255,255,0.22)', stroke: '#ffffff', sw: 3.4 },
      { cx: 266, cy: 498, r: 30, fill: 'rgba(122,196,232,0.25)', stroke: '#ffffff', sw: 3 },
      { cx: 266, cy: 562, r: 22, fill: 'rgba(255,255,255,0.45)', stroke: '#ffffff', sw: 2.5 },
      // Rightward molecular cluster
      { cx: 382, cy: 418, r: 32, fill: 'rgba(255,255,255,0.22)', stroke: '#ffffff', sw: 3.2 },
      { cx: 382, cy: 486, r: 28, fill: 'rgba(255,255,255,0.18)', stroke: '#ffffff', sw: 2.8 },
      { cx: 472, cy: 418, r: 24, fill: 'rgba(255,255,255,0.3)', stroke: '#ffffff', sw: 2.6 },
      { cx: 472, cy: 486, r: 22, fill: 'rgba(255,255,255,0.28)', stroke: '#ffffff', sw: 2.4 },
      // Mid-right honeycomb echo
      { cx: 386, cy: 274, r: 30, fill: 'rgba(255,255,255,0.18)', stroke: 'rgba(255,255,255,0.85)', sw: 2.4 },
      { cx: 438, cy: 312, r: 24, fill: 'rgba(255,255,255,0.16)', stroke: 'rgba(255,255,255,0.8)', sw: 2 },
      { cx: 472, cy: 256, r: 22, fill: 'rgba(255,255,255,0.2)', stroke: 'rgba(255,255,255,0.75)', sw: 1.8 },
      { cx: 472, cy: 344, r: 22, fill: 'rgba(255,255,255,0.2)', stroke: 'rgba(255,255,255,0.82)', sw: 2 },
      // Lower-left connected satellites
      { cx: 196, cy: 420, r: 26, fill: 'rgba(255,255,255,0.24)', stroke: '#ffffff', sw: 2.6 },
      { cx: 196, cy: 486, r: 24, fill: 'rgba(255,255,255,0.2)', stroke: '#ffffff', sw: 2.2 },
      // Crimson accent framing hexes around spine
      { cx: 312, cy: 148, r: 30, fill: 'none', stroke: '#b43522', sw: 3.4 },
      { cx: 314, cy: 502, r: 31, fill: 'none', stroke: '#b93622', sw: 3.6 }
    ],
    []
  );

  const rightFloatingSquares = useMemo(
    () => [
      { x: 586, y: 66, size: 54, filled: false, delay: '0s', dur: '6.5s' },
      { x: 682, y: 40, size: 22, filled: true, delay: '-1.5s', dur: '5.5s' },
      { x: 616, y: 174, size: 25, filled: true, delay: '-2.8s', dur: '7.2s' },
      { x: 726, y: 314, size: 54, filled: false, delay: '-0.9s', dur: '6.8s' },
      { x: 664, y: 348, size: 26, filled: true, delay: '-3.5s', dur: '6s' },
      { x: 774, y: 426, size: 20, filled: true, delay: '-2.1s', dur: '5.8s' }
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

  // Speed-adjusted animation durations
  const d = (sec) => `${(sec / speedMultiplier).toFixed(2)}s`;

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full h-full overflow-hidden select-none rounded-2xl bg-[#d9eef8]"
      style={{
        animationPlayState: isPlaying ? 'running' : 'paused'
      }}
    >
      {/* Inline Keyframes for smooth, GPU-accelerated motion */}
      <style>{`
        @keyframes hexFloatSlow {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-9px); }
        }
        @keyframes hexFloatDeep {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-13px) scale(1.025); }
        }
        @keyframes cubeGlowPulse {
          0%, 100% { opacity: 0.92; filter: drop-shadow(0 0 8px rgba(255,255,255,0.85)); }
          50% { opacity: 1; filter: drop-shadow(0 0 18px rgba(56,189,248,0.95)); }
        }
        @keyframes bokehBreathe {
          0%, 100% { opacity: 0.45; transform: scale(0.92); }
          50% { opacity: 0.95; transform: scale(1.18); }
        }
        @keyframes squareDrift {
          0%, 100% { transform: translate(0px, 0px); opacity: 0.85; }
          50% { transform: translate(-8px, -8px); opacity: 1; }
        }
        @keyframes dataStreamSlide {
          0% { transform: translateX(0px); opacity: 0.25; }
          50% { opacity: 0.6; }
          100% { transform: translateX(-110px); opacity: 0.25; }
        }
        @keyframes spinSubtle {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .anim-paused, .anim-paused * {
          animation-play-state: paused !important;
        }
      `}</style>

      <svg
        ref={svgRef}
        viewBox="0 0 820 560"
        preserveAspectRatio="xMidYMid slice"
        className={`w-full h-full block ${!isPlaying ? 'anim-paused' : ''}`}
        role="img"
        aria-label="Animated geometric hexagonal network and luminous blue data field"
      >
        <defs>
          {/* Base luminous left-silver to right-sky-blue backdrop */}
          <linearGradient id="bgMaster" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#eef2f4" />
            <stop offset="28%" stopColor="#d7e4e8" />
            <stop offset="52%" stopColor="#89cbe9" />
            <stop offset="82%" stopColor="#b9e6f8" />
            <stop offset="100%" stopColor="#e5f6fd" />
          </linearGradient>

          {/* Warm amber-ochre glow on upper-left (from attached artwork) */}
          <radialGradient id="warmOchreGlow" cx="16%" cy="28%" r="28%">
            <stop offset="0%" stopColor="#d8a256" stopOpacity="0.62" />
            <stop offset="55%" stopColor="#d9b882" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#d9b882" stopOpacity="0" />
          </radialGradient>

          {/* Soft sage-green glow on lower-left */}
          <radialGradient id="sageGlow" cx="14%" cy="76%" r="26%">
            <stop offset="0%" stopColor="#72a88a" stopOpacity="0.52" />
            <stop offset="60%" stopColor="#8bbba2" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#8bbba2" stopOpacity="0" />
          </radialGradient>

          {/* Luminous central cyan beam behind the vertical cube spine */}
          <linearGradient id="spineShadowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1b6796" stopOpacity="0.0" />
            <stop offset="35%" stopColor="#176191" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#2689c4" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#5dbce7" stopOpacity="0.0" />
          </linearGradient>

          {/* Bright translucent radial flare on right sky field */}
          <radialGradient id="skyFlare" cx="62%" cy="38%" r="42%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.62" />
            <stop offset="45%" stopColor="#93daf7" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#71c4ea" stopOpacity="0" />
          </radialGradient>

          {/* Glossy blue square fill */}
          <linearGradient id="glossyBlueSq" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6cd2fa" />
            <stop offset="55%" stopColor="#1d9bf0" />
            <stop offset="100%" stopColor="#0b67b2" />
          </linearGradient>

          {/* Soft bokeh orb glow */}
          <radialGradient id="whiteBokehOrb" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="45%" stopColor="#e0f7ff" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0" />
          </radialGradient>

          {/* Layered translucent 3D hex shadow fill */}
          <linearGradient id="hexDepthFill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#3597cc" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0f5382" stopOpacity="0.42" />
          </linearGradient>

          {/* Glow filter for energy pulses and hero cube */}
          <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* LAYER 1: Ambient Multi-Tone Sky, Ochre & Sage Background */}
        <rect width="820" height="560" fill="url(#bgMaster)" />
        <rect width="820" height="560" fill="url(#warmOchreGlow)" />
        <rect width="820" height="560" fill="url(#sageGlow)" />
        <rect width="820" height="560" fill="url(#skyFlare)" />

        {/* Vertical luminous depth band behind the central hexagon spine */}
        <rect x="175" y="0" width="185" height="560" fill="url(#spineShadowGrad)" />

        {/* LAYER 2: Diagonal Technical Grid & Animated Alphanumeric Data Streams */}
        <g
          style={{
            transform: `translate(${tilt.x * 0.25}px, ${tilt.y * 0.25}px)`,
            transition: 'transform 220ms ease-out'
          }}
        >
          {/* Crisp 45-degree blueprint lines */}
          <g stroke="#2977a8" strokeOpacity="0.22" strokeWidth="1">
            <line x1="360" y1="-20" x2="840" y2="460" />
            <line x1="430" y1="-20" x2="840" y2="390" />
            <line x1="510" y1="-20" x2="840" y2="310" />
            <line x1="610" y1="-20" x2="840" y2="210" />
            <line x1="290" y1="60" x2="790" y2="560" />
            {/* Counter-diagonals */}
            <line x1="830" y1="10" x2="290" y2="550" />
            <line x1="830" y1="160" x2="430" y2="560" />
            <line x1="730" y1="-20" x2="180" y2="530" />
          </g>

          {/* Animated Diagonal Alphanumeric Telemetry Text */}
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

          {/* Floating Cyan Outlined & Solid Glossy Squares */}
          {rightFloatingSquares.map((sq, idx) => (
            <g
              key={idx}
              style={{
                animation: `squareDrift ${d(parseFloat(sq.dur))} ease-in-out infinite`,
                animationDelay: sq.delay
              }}
            >
              {sq.filled ? (
                <rect
                  x={sq.x}
                  y={sq.y}
                  width={sq.size}
                  height={sq.size}
                  rx="4"
                  fill="url(#glossyBlueSq)"
                  filter="url(#softGlow)"
                />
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
                  filter="url(#softGlow)"
                />
              )}
            </g>
          ))}
        </g>

        {/* LAYER 3: Left-Side Soft Bokeh Dots & Crimson/White Floating Hexagons */}
        <g
          style={{
            transform: `translate(${tilt.x * 0.45}px, ${tilt.y * 0.45}px)`,
            transition: 'transform 220ms ease-out'
          }}
        >
          {/* Thin vertical guide threads on left */}
          <g stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1">
            <line x1="94" y1="0" x2="94" y2="560" />
            <line x1="144" y1="0" x2="144" y2="560" />
            <line x1="184" y1="0" x2="184" y2="560" />
          </g>

          {/* Breathing colored bokeh circles */}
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

          {/* Floating Crimson, Maroon & White Hexagons */}
          {leftHexColumn.map((hx, idx) => (
            <polygon
              key={idx}
              points={hexPoints(hx.cx, hx.cy, hx.r)}
              fill="rgba(255,255,255,0.12)"
              stroke={hx.stroke}
              strokeWidth={hx.sw}
              style={{
                animation: `hexFloatSlow ${d(parseFloat(hx.dur))} ease-in-out infinite`,
                animationDelay: hx.delay
              }}
            />
          ))}
        </g>

        {/* LAYER 4: Connected Molecular Hexagon Network + Animated Light Pulses */}
        <g
          style={{
            transform: `translate(${tilt.x * 0.7}px, ${tilt.y * 0.7}px)`,
            transition: 'transform 220ms ease-out'
          }}
        >
          {/* White circuit / molecular connecting bonds */}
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

          {/* Molecular Hexagonal Nodes */}
          {molecularNodes.map((node, idx) => (
            <g
              key={idx}
              style={{
                animation: `hexFloatSlow ${d(6.2 + (idx % 4) * 0.7)} ease-in-out infinite`,
                animationDelay: `${-idx * 0.45}s`
              }}
            >
              <polygon
                points={hexPoints(node.cx, node.cy, node.r)}
                fill={node.fill}
                stroke={node.stroke}
                strokeWidth={node.sw}
              />
              {node.stroke === '#ffffff' && (
                <circle cx={node.cx} cy={node.cy} r={node.r * 0.18} fill="#ffffff" fillOpacity="0.9" />
              )}
            </g>
          ))}

          {/* Live Traveling Data Pulses along the Molecular Bonds */}
          <circle r="4.5" fill="#ffffff" filter="url(#softGlow)">
            <animateMotion
              dur={d(3.2)}
              repeatCount="indefinite"
              path="M 266 260 L 266 418 L 382 418 L 472 418 L 472 256"
            />
          </circle>
          <circle r="4" fill="#38bdf8" filter="url(#softGlow)">
            <animateMotion
              dur={d(3.8)}
              repeatCount="indefinite"
              begin="-1.4s"
              path="M 266 260 L 266 486 L 382 486 L 472 486"
            />
          </circle>
          <circle r="3.8" fill="#ffffff" filter="url(#softGlow)">
            <animateMotion
              dur={d(2.8)}
              repeatCount="indefinite"
              begin="-0.7s"
              path="M 266 310 L 266 420 L 196 420 L 196 486"
            />
          </circle>
          <circle r="3.5" fill="#e0f2fe" filter="url(#softGlow)">
            <animateMotion
              dur={d(4.1)}
              repeatCount="indefinite"
              begin="-2.1s"
              path="M 266 562 L 266 418 L 266 260"
            />
          </circle>
        </g>

        {/* LAYER 5: HERO 3D LAYERED ISOMETRIC HEXAGON-CUBE SPINE (CENTERPIECE) */}
        <g
          style={{
            transform: `translate(${tilt.x}px, ${tilt.y}px)`,
            transition: 'transform 180ms ease-out'
          }}
        >
          {/* Stacked Translucent Depth Hexagons Rising Above the Hero Cube */}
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
              <polygon
                points={hexPoints(266, layer.cy, layer.r)}
                fill="url(#hexDepthFill)"
                stroke="#ffffff"
                strokeOpacity={layer.op}
                strokeWidth="4.2"
              />
              {/* Inner translucent cube echo spokes */}
              <g stroke="#ffffff" strokeOpacity={layer.op * 0.55} strokeWidth="2">
                <line x1="266" y1={layer.cy} x2={266 + layer.r * 0.866} y2={layer.cy - layer.r * 0.5} />
                <line x1="266" y1={layer.cy} x2={266 - layer.r * 0.866} y2={layer.cy - layer.r * 0.5} />
                <line x1="266" y1={layer.cy} x2="266" y2={layer.cy + layer.r} />
              </g>
            </g>
          ))}

          {/* Primary Bold White Isometric Cube-Hexagon Centerpiece */}
          <g
            style={{
              animation: `hexFloatDeep ${d(5.2)} ease-in-out infinite, cubeGlowPulse ${d(3.4)} ease-in-out infinite`
            }}
          >
            {/* Outer white beveled hexagon */}
            <polygon
              points={hexPoints(266, 232, 68)}
              fill="url(#hexDepthFill)"
              stroke="#ffffff"
              strokeWidth="6.5"
              strokeLinejoin="miter"
            />
            {/* Inner translucent facet highlight */}
            <polygon
              points={`266,164 ${266 + 68 * 0.866},198 266,232 ${266 - 68 * 0.866},198`}
              fill="rgba(255,255,255,0.22)"
            />
            {/* Three bold isometric Y-spokes */}
            <g stroke="#ffffff" strokeWidth="6" strokeLinecap="round">
              <line x1="266" y1="232" x2={266 + 66 * 0.866} y2={232 - 66 * 0.5} />
              <line x1="266" y1="232" x2={266 - 66 * 0.866} y2={232 - 66 * 0.5} />
              <line x1="266" y1="232" x2="266" y2="300" />
            </g>
            {/* Solid glowing central hexagon core */}
            <polygon points={hexPoints(266, 232, 19)} fill="#ffffff" />
            {/* Secondary glowing lower junction core */}
            <polygon points={hexPoints(266, 304, 17)} fill="#ffffff" />
          </g>
        </g>

        {/* LAYER 6: Radiant White Bokeh Light Flares across Sky-Blue Field */}
        <g
          style={{
            transform: `translate(${tilt.x * 1.15}px, ${tilt.y * 1.15}px)`,
            transition: 'transform 200ms ease-out'
          }}
        >
          {lightBokehOrbs.map((orb, idx) => (
            <circle
              key={idx}
              cx={orb.cx}
              cy={orb.cy}
              r={orb.r}
              fill="url(#whiteBokehOrb)"
              style={{
                transformOrigin: `${orb.cx}px ${orb.cy}px`,
                animation: `bokehBreathe ${d(3.8 + (idx % 3) * 0.9)} ease-in-out infinite`,
                animationDelay: orb.delay
              }}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}

export default function App() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [parallaxEnabled, setParallaxEnabled] = useState(true);
  const [frameSize, setFrameSize] = useState('compact'); // 'compact' | 'medium' | 'wide'

  const sizeClassMap = {
    compact: 'max-w-[520px] aspect-[16/11]',
    medium: 'max-w-[740px] aspect-[16/10.5]',
    wide: 'max-w-[1040px] aspect-[16/9.5]'
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F8FCFF] via-[#F2F8FC] to-[#EEF4F8] text-slate-800 flex flex-col items-center justify-center p-4 sm:p-8 font-sans">
      {/* Compact Header & Controls */}
      <div className="w-full max-w-[1040px] flex flex-col items-center space-y-5">
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-sky-200 text-sky-700 text-[11px] font-bold shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-sky-500" />
            <span>Interactive Vector Background Animation</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
            Hexagonal Cube &amp; Molecular Data Network
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Move your cursor across the frame for subtle 3D parallax depth
          </p>
        </div>

        {/* Animated Artwork Frame */}
        <div
          className={`w-full ${sizeClassMap[frameSize]} transition-all duration-300 rounded-3xl p-2 bg-white border border-sky-200/80 shadow-xl shadow-sky-900/10`}
        >
          <HexNetworkCanvas
            isPlaying={isPlaying}
            speedMultiplier={speedMultiplier}
            parallaxEnabled={parallaxEnabled}
          />
        </div>

        {/* Light-Glass Control Toolbar */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 bg-white/95 backdrop-blur-md border border-slate-200 px-3.5 py-2.5 rounded-2xl shadow-sm text-xs">
          {/* Play / Pause */}
          <button
            onClick={() => setIsPlaying((prev) => !prev)}
            className={`px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition cursor-pointer ${
              isPlaying
                ? 'bg-sky-600 hover:bg-sky-700 text-white'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          {/* Speed Selector */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <Gauge className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-0.5" />
            {[
              { label: 'Slow', val: 0.6 },
              { label: 'Normal', val: 1 },
              { label: 'Fast', val: 1.7 }
            ].map((sp) => (
              <button
                key={sp.label}
                onClick={() => setSpeedMultiplier(sp.val)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  speedMultiplier === sp.val
                    ? 'bg-white text-sky-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>

          {/* 3D Parallax Toggle */}
          <button
            onClick={() => setParallaxEnabled((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl font-bold border flex items-center gap-1.5 transition cursor-pointer ${
              parallaxEnabled
                ? 'bg-sky-50 border-sky-300 text-sky-800'
                : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>3D Parallax: {parallaxEnabled ? 'ON' : 'OFF'}</span>
          </button>

          {/* Frame Size Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            {[
              { id: 'compact', label: 'Small', icon: Minimize2 },
              { id: 'medium', label: 'Card', icon: Sparkles },
              { id: 'wide', label: 'Wide', icon: Maximize2 }
            ].map((sz) => {
              const Icon = sz.icon;
              return (
                <button
                  key={sz.id}
                  onClick={() => setFrameSize(sz.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
                    frameSize === sz.id
                      ? 'bg-white text-sky-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{sz.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}