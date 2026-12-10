"use client";
import React from 'react';

/** =========================================================
 *  QUERY VAULT — Premium Animated Q Logo
 *  Multi-ring orbits · SVG Q letterform · Holographic glow
 * ========================================================= */
export default function CyberVaultLogo() {
  return (
    <div className="relative group/logo cursor-pointer shrink-0 select-none">
      {/* ── Layer 0: Far ambient nebula bloom ─────────────────── */}
      <div
        className="absolute -inset-3 rounded-2xl opacity-40 group-hover/logo:opacity-70 transition-opacity duration-700 animate-pulse"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(6,182,212,0.5) 0%, rgba(129,140,248,0.3) 40%, transparent 75%)',
          filter: 'blur(10px)',
        }}
      />

      {/* ── Layer 1: Inner chromatic halo ─────────────────────── */}
      <div
        className="absolute -inset-1 rounded-2xl opacity-75 group-hover/logo:opacity-100 transition-opacity duration-300"
        style={{
          background: 'linear-gradient(135deg, #22d3ee44, #818cf866, #c084fc44)',
          filter: 'blur(3px)',
        }}
      />

      {/* ── Main badge shell ──────────────────────────────────── */}
      <div
        className="relative w-12 h-12 rounded-xl overflow-hidden flex items-center justify-center"
        style={{
          background: 'linear-gradient(145deg, #05070f 0%, #0c1028 45%, #13082a 100%)',
          boxShadow:
            '0 0 0 1px rgba(34,211,238,0.6), 0 0 0 2px rgba(129,140,248,0.2), 0 0 24px -2px rgba(6,182,212,0.6), inset 0 0 16px -4px rgba(129,140,248,0.25)',
        }}
      >
        {/* Micro dot-grid overlay */}
        <div
          className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage: 'radial-gradient(circle, #22d3ee 0.8px, transparent 0.8px)',
            backgroundSize: '4px 4px',
          }}
        />

        {/* Diagonal sheen */}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, transparent 30%, rgba(34,211,238,0.06) 50%, rgba(192,132,252,0.08) 70%, transparent 100%)',
          }}
        />

        {/* Sweep scan line on hover */}
        <div
          className="absolute inset-0 -translate-x-full group-hover/logo:translate-x-full transition-transform duration-700 ease-in-out"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent)',
            width: '60%',
            left: '20%',
          }}
        />

        {/* ── SVG: rings + Q letterform ─────────────────────────── */}
        <svg
          viewBox="0 0 64 64"
          width="48"
          height="48"
          className="absolute inset-0"
          style={{ overflow: 'visible' }}
        >
          <defs>
            {/* Outer ring gradient — slow spin */}
            <linearGradient id="qv-ring1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%"   stopColor="#22d3ee" stopOpacity="1" />
              <stop offset="50%"  stopColor="#818cf8" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#c084fc" stopOpacity="1" />
            </linearGradient>
            {/* Inner ring gradient — counter-spin */}
            <linearGradient id="qv-ring2" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%"   stopColor="#c084fc" stopOpacity="0.9" />
              <stop offset="50%"  stopColor="#22d3ee" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0.9" />
            </linearGradient>
            {/* Q letter gradient */}
            <linearGradient id="qv-q" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%"   stopColor="#e0f7ff" />
              <stop offset="35%"  stopColor="#67e8f9" />
              <stop offset="70%"  stopColor="#a5b4fc" />
              <stop offset="100%" stopColor="#d8b4fe" />
            </linearGradient>
            {/* Q glow filter */}
            <filter id="qv-glow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            {/* Outer glow filter for rings */}
            <filter id="qv-ring-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="1.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer orbiting dashed ring — slow clockwise */}
          <g style={{ transformOrigin: '32px 32px', animation: 'spin 9s linear infinite' }}>
            <circle
              cx="32" cy="32" r="28"
              stroke="url(#qv-ring1)"
              strokeWidth="0.9"
              strokeDasharray="5 3.5"
              fill="none"
              filter="url(#qv-ring-glow)"
              opacity="0.8"
            />
          </g>

          {/* Inner orbiting dashed ring — counter-clockwise */}
          <g style={{ transformOrigin: '32px 32px', animation: 'spin 5s linear infinite reverse' }}>
            <circle
              cx="32" cy="32" r="22"
              stroke="url(#qv-ring2)"
              strokeWidth="0.7"
              strokeDasharray="3 4"
              fill="none"
              opacity="0.6"
            />
          </g>

          {/* Orbital dot — clockwise on outer ring */}
          <g style={{ transformOrigin: '32px 32px', animation: 'spin 9s linear infinite' }}>
            <circle cx="32" cy="4" r="2.5" fill="#22d3ee" opacity="0.95">
              <animate attributeName="opacity" values="0.4;1;0.4" dur="2s" repeatCount="indefinite" />
            </circle>
          </g>

          {/* Orbital dot — counter on inner ring */}
          <g style={{ transformOrigin: '32px 32px', animation: 'spin 5s linear infinite reverse' }}>
            <circle cx="32" cy="10" r="1.8" fill="#c084fc" opacity="0.9">
              <animate attributeName="opacity" values="0.3;1;0.3" dur="1.8s" repeatCount="indefinite" begin="0.5s" />
            </circle>
          </g>

          {/* ── The "Q" — bold custom SVG path ── */}
          <g filter="url(#qv-glow)">
            {/* Q ring body */}
            <path
              d="
                M 32 16
                A 16 16 0 1 1 32 48
                A 16 16 0 0 1 32 16 Z
                M 32 22
                A 10 10 0 1 0 32 42
                A 10 10 0 0 0 32 22 Z
              "
              fill="url(#qv-q)"
              opacity="0.97"
            />
            {/* Q tail */}
            <line
              x1="39" y1="39"
              x2="47" y2="47"
              stroke="url(#qv-q)"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.97"
            />
          </g>

          {/* Center pulsing core dot */}
          <circle cx="32" cy="32" r="2.2" fill="#22d3ee" opacity="0.9">
            <animate attributeName="r" values="1.5;2.8;1.5" dur="2.5s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.5;1;0.5" dur="2.5s" repeatCount="indefinite" />
          </circle>
        </svg>
      </div>
    </div>
  );
}
