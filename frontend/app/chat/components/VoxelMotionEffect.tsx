"use client";
import React from 'react';
import { AppTheme } from '../types/chat';

interface VoxelMotionEffectProps {
  theme: AppTheme;
}

/**
 * Enhanced Visual Motion Effect:
 * - Minecraft / Pixel Theme: Renders authentic 8-Bit Pixel Art Sprites (Hearts, Diamond Swords, Creeper, Coins, Emeralds, Potions)
 *   with retro stepped arcade physics.
 * - Roblox Theme: Renders 3D Stud Bricks with iconic circular studs pegs and smooth bouncy physics.
 */
export default function VoxelMotionEffect({ theme }: VoxelMotionEffectProps) {
  if (theme !== 'minecraft') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 select-none">
        {/* Ambient drifting shapes in overall chat background */}
        <div
          className="absolute w-72 h-72 rounded-full bg-indigo-500/[0.06] blur-3xl"
          style={{ top: '8%', left: '8%', animation: 'chatDriftSlow 18s ease-in-out infinite' }}
        />
        <div
          className="absolute w-80 h-80 rounded-full bg-cyan-500/[0.05] blur-3xl"
          style={{ bottom: '12%', right: '10%', animation: 'chatDriftReverse 22s ease-in-out infinite' }}
        />
        <div
          className="absolute w-14 h-14 rounded-2xl border border-indigo-400/15 bg-indigo-500/[0.04]"
          style={{ top: '20%', right: '18%', animation: 'chatDriftSlow 15s ease-in-out infinite 1s' }}
        />
        <div
          className="absolute w-10 h-10 rounded-full border border-cyan-400/15 bg-cyan-500/[0.04]"
          style={{ top: '62%', left: '14%', animation: 'chatDriftReverse 17s ease-in-out infinite 0.5s' }}
        />
        <div
          className="absolute w-8 h-8 rotate-45 rounded-lg border border-sky-400/15 bg-sky-500/[0.03]"
          style={{ top: '42%', left: '48%', animation: 'chatDriftSlow 20s ease-in-out infinite 2s' }}
        />
        <div
          className="absolute w-12 h-12 rounded-xl border border-purple-400/15 bg-purple-500/[0.03]"
          style={{ bottom: '22%', left: '30%', animation: 'chatDriftReverse 19s ease-in-out infinite 1.5s' }}
        />
      </div>
    );
  }

  // Pixel Theme Sprites (Minecraft / 8-Bit Retro)
  if (theme === 'minecraft') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 select-none">
        {/* Retro 8-bit CRT scanline / pixel grid backdrop */}
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.4) 50%), linear-gradient(90deg, rgba(255, 255, 255, 0.05), rgba(0, 0, 0, 0.1) 100%)',
            backgroundSize: '100% 4px, 6px 100%',
          }}
        />

        {/* 1. Pixel 8-Bit Heart (Health) */}
        <div
          className="absolute opacity-30 hover:opacity-75 transition-opacity"
          style={{
            top: '12%',
            left: '6%',
            animation: 'pixelDrift 14s steps(12) infinite',
          }}
        >
          <svg width="40" height="36" viewBox="0 0 10 9" fill="none" style={{ imageRendering: 'pixelated' }}>
            <rect x="1" y="0" width="3" height="1" fill="#000" />
            <rect x="6" y="0" width="3" height="1" fill="#000" />
            <rect x="0" y="1" width="1" height="3" fill="#000" />
            <rect x="4" y="1" width="2" height="1" fill="#000" />
            <rect x="9" y="1" width="1" height="3" fill="#000" />
            <rect x="1" y="1" width="3" height="3" fill="#ff2244" />
            <rect x="6" y="1" width="3" height="3" fill="#ff2244" />
            <rect x="1" y="1" width="1" height="1" fill="#ffffff" />
            <rect x="0" y="4" width="10" height="2" fill="#ff2244" />
            <rect x="1" y="6" width="8" height="1" fill="#ff2244" />
            <rect x="2" y="7" width="6" height="1" fill="#ff2244" />
            <rect x="3" y="8" width="4" height="1" fill="#ff2244" />
            <rect x="4" y="8" width="2" height="1" fill="#000" />
          </svg>
        </div>

        {/* 2. Pixel Diamond Sword / Pickaxe */}
        <div
          className="absolute opacity-30 hover:opacity-75 transition-opacity"
          style={{
            top: '22%',
            right: '10%',
            animation: 'pixelDrift 17s steps(14) infinite reverse 1s',
          }}
        >
          <svg width="44" height="44" viewBox="0 0 16 16" fill="none" style={{ imageRendering: 'pixelated' }}>
            {/* Diamond Blade Tip */}
            <rect x="13" y="1" width="2" height="2" fill="#000" />
            <rect x="12" y="2" width="2" height="2" fill="#55ffff" />
            <rect x="10" y="4" width="2" height="2" fill="#55ffff" />
            <rect x="8" y="6" width="2" height="2" fill="#55ffff" />
            <rect x="6" y="8" width="2" height="2" fill="#2cd6d6" />
            {/* Guard */}
            <rect x="4" y="8" width="2" height="2" fill="#3c2f21" />
            <rect x="8" y="4" width="2" height="2" fill="#3c2f21" />
            <rect x="5" y="9" width="3" height="2" fill="#55ffff" />
            {/* Handle */}
            <rect x="3" y="11" width="2" height="2" fill="#755030" />
            <rect x="2" y="12" width="2" height="2" fill="#553a22" />
            {/* Pommel */}
            <rect x="1" y="13" width="2" height="2" fill="#3c2f21" />
          </svg>
        </div>

        {/* 3. Pixel Creeper Face Block */}
        <div
          className="absolute opacity-25 hover:opacity-70 transition-opacity"
          style={{
            top: '60%',
            left: '12%',
            animation: 'pixelDrift 19s steps(14) infinite 0.5s',
          }}
        >
          <svg width="48" height="48" viewBox="0 0 8 8" fill="none" style={{ imageRendering: 'pixelated' }}>
            <rect width="8" height="8" fill="#4ea93b" stroke="#1f4417" strokeWidth="0.5" />
            <rect x="1" y="1" width="2" height="2" fill="#1b1b1b" />
            <rect x="5" y="1" width="2" height="2" fill="#1b1b1b" />
            <rect x="3" y="3" width="2" height="3" fill="#1b1b1b" />
            <rect x="2" y="4" width="1" height="3" fill="#1b1b1b" />
            <rect x="5" y="4" width="1" height="3" fill="#1b1b1b" />
          </svg>
        </div>

        {/* 4. Pixel Emerald Gem */}
        <div
          className="absolute opacity-30 hover:opacity-80 transition-opacity"
          style={{
            top: '72%',
            right: '15%',
            animation: 'pixelDrift 16s steps(12) infinite reverse 1.5s',
          }}
        >
          <svg width="40" height="40" viewBox="0 0 12 12" fill="none" style={{ imageRendering: 'pixelated' }}>
            <rect x="4" y="1" width="4" height="1" fill="#000" />
            <rect x="2" y="2" width="8" height="1" fill="#55ff55" />
            <rect x="1" y="3" width="10" height="1" fill="#55ff55" />
            <rect x="1" y="4" width="10" height="4" fill="#1bb538" />
            <rect x="2" y="4" width="2" height="2" fill="#aaffaa" />
            <rect x="2" y="8" width="8" height="1" fill="#148328" />
            <rect x="3" y="9" width="6" height="1" fill="#0e5e1d" />
            <rect x="4" y="10" width="4" height="1" fill="#000" />
          </svg>
        </div>

        {/* 5. Pixel Redstone Dust / Ore */}
        <div
          className="absolute opacity-35 hover:opacity-80 transition-opacity"
          style={{
            top: '40%',
            right: '5%',
            animation: 'pixelBob 5.5s steps(5) infinite alternate 2s',
          }}
        >
          <svg width="44" height="44" viewBox="0 0 10 10" fill="none" style={{ imageRendering: 'pixelated' }}>
            <rect width="10" height="10" fill="#423e3b" stroke="#1d1b1a" strokeWidth="0.8" />
            <rect x="2" y="2" width="2" height="2" fill="#ff3333" />
            <rect x="6" y="3" width="2" height="1" fill="#ff4444" />
            <rect x="3" y="6" width="3" height="2" fill="#ff2222" />
            <rect x="7" y="7" width="1" height="1" fill="#ff5555" />
            <rect x="3" y="3" width="1" height="1" fill="#ffffff" opacity="0.8" />
          </svg>
        </div>

        {/* 6. Pixel 8-Bit Gold Coin */}
        <div
          className="absolute opacity-30 hover:opacity-80 transition-opacity"
          style={{
            top: '84%',
            left: '32%',
            animation: 'pixelBob 4.2s steps(4) infinite alternate 0.8s',
          }}
        >
          <svg width="36" height="36" viewBox="0 0 10 10" fill="none" style={{ imageRendering: 'pixelated' }}>
            <rect x="3" y="0" width="4" height="1" fill="#000" />
            <rect x="1" y="1" width="8" height="1" fill="#ffd700" />
            <rect x="0" y="2" width="10" height="6" fill="#ffd700" />
            <rect x="1" y="8" width="8" height="1" fill="#d4af37" />
            <rect x="3" y="9" width="4" height="1" fill="#000" />
            <rect x="4" y="3" width="2" height="4" fill="#fff" opacity="0.7" />
          </svg>
        </div>

        {/* 7. Pixel Magic Potion Flask */}
        <div
          className="absolute opacity-30 hover:opacity-75 transition-opacity"
          style={{
            top: '8%',
            right: '35%',
            animation: 'pixelBob 6s steps(5) infinite alternate 1.2s',
          }}
        >
          <svg width="36" height="42" viewBox="0 0 10 12" fill="none" style={{ imageRendering: 'pixelated' }}>
            {/* Cork */}
            <rect x="4" y="0" width="2" height="1" fill="#755030" />
            <rect x="3" y="1" width="4" height="1" fill="#8f633d" />
            {/* Neck */}
            <rect x="4" y="2" width="2" height="2" fill="#e0f4ff" opacity="0.7" />
            {/* Body */}
            <rect x="2" y="4" width="6" height="2" fill="#e0f4ff" opacity="0.7" />
            <rect x="1" y="6" width="8" height="4" fill="#a855f7" />
            <rect x="2" y="7" width="2" height="2" fill="#d8b4fe" />
            <rect x="2" y="10" width="6" height="1" fill="#7e22ce" />
            <rect x="3" y="11" width="4" height="1" fill="#000" />
          </svg>
        </div>

        <style jsx>{`
          @keyframes pixelBob {
            0% {
              transform: translateY(0px);
            }
            100% {
              transform: translateY(-12px);
            }
          }
        `}</style>
      </div>
    );
  }

  // Roblox Theme: 3D Plastic Studs Bricks (Authentic Stud Circles on Top Face)
  const robloxBricks = [
    { top: '12%', left: '8%', size: 48, color: '#00a2ff', delay: '0s', dur: '5s' },
    { top: '26%', right: '12%', size: 54, color: '#e2231a', delay: '1.2s', dur: '6s' },
    { top: '56%', left: '14%', size: 44, color: '#00b06f', delay: '0.6s', dur: '5.5s' },
    { top: '72%', right: '16%', size: 52, color: '#f39c12', delay: '2s', dur: '7s' },
    { top: '86%', left: '26%', size: 42, color: '#9b59b6', delay: '1s', dur: '5.8s' },
    { top: '38%', right: '6%', size: 46, color: '#1abc9c', delay: '2.5s', dur: '6.2s' },
  ];

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 select-none">
      {/* Playful subtle dotted grid */}
      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* 3D Roblox Toy Bricks with 4 Circular Studs */}
      {robloxBricks.map((b, idx) => {
        const s = b.size;
        return (
          <div
            key={idx}
            className="absolute transition-transform duration-1000 ease-in-out opacity-30 hover:opacity-60"
            style={{
              top: b.top,
              left: b.left,
              right: b.right,
              animation: `robloxBounce ${b.dur} cubic-bezier(0.34, 1.56, 0.64, 1) infinite alternate`,
              animationDelay: b.delay,
            }}
          >
            <svg
              width={s}
              height={s * 1.1}
              viewBox="0 0 100 110"
              fill="none"
              style={{ filter: 'drop-shadow(0 10px 16px rgba(0,0,0,0.45))' }}
            >
              {/* Top Face */}
              <polygon
                points="50,15 95,38 50,60 5,38"
                fill={b.color}
                stroke="#1e293b"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Stud 1 (Left) */}
              <ellipse cx="32" cy="34" rx="8" ry="4.5" fill="#ffffff" fillOpacity="0.35" stroke="#000" strokeWidth="1" />
              <ellipse cx="32" cy="31" rx="8" ry="4.5" fill={b.color} stroke="#000" strokeWidth="1" />
              {/* Stud 2 (Top) */}
              <ellipse cx="50" cy="25" rx="8" ry="4.5" fill="#ffffff" fillOpacity="0.35" stroke="#000" strokeWidth="1" />
              <ellipse cx="50" cy="22" rx="8" ry="4.5" fill={b.color} stroke="#000" strokeWidth="1" />
              {/* Stud 3 (Right) */}
              <ellipse cx="68" cy="34" rx="8" ry="4.5" fill="#ffffff" fillOpacity="0.35" stroke="#000" strokeWidth="1" />
              <ellipse cx="68" cy="31" rx="8" ry="4.5" fill={b.color} stroke="#000" strokeWidth="1" />
              {/* Stud 4 (Bottom) */}
              <ellipse cx="50" cy="43" rx="8" ry="4.5" fill="#ffffff" fillOpacity="0.35" stroke="#000" strokeWidth="1" />
              <ellipse cx="50" cy="40" rx="8" ry="4.5" fill={b.color} stroke="#000" strokeWidth="1" />

              {/* Left Face */}
              <polygon
                points="5,38 50,60 50,102 5,80"
                fill={b.color}
                fillOpacity="0.75"
                stroke="#1e293b"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Right Face */}
              <polygon
                points="50,60 95,38 95,80 50,102"
                fill={b.color}
                fillOpacity="0.55"
                stroke="#1e293b"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        );
      })}

      <style jsx>{`
        @keyframes robloxBounce {
          0% {
            transform: translateY(0px) rotate(0deg);
          }
          100% {
            transform: translateY(-18px) rotate(6deg);
          }
        }
      `}</style>
    </div>
  );
}
