"use client";
import React, { useState, useEffect, useRef } from 'react';
import { X, RotateCcw, Volume2, VolumeX, Trophy, Skull, Handshake } from 'lucide-react';
import { McSoundPack, playMcSound } from '../utils/minecraftSounds';

interface MinecraftGamesModalProps {
  isOpen: boolean;
  onClose: () => void;
  soundPack: McSoundPack;
  onChangeSoundPack: (pack: McSoundPack) => void;
}

type CellValue = 'X' | 'O' | null;

const WIN_LINES: Array<{ cells: [number, number, number]; coords: [number, number, number, number] }> = [
  { cells: [0, 1, 2], coords: [10, 16.67, 90, 16.67] },
  { cells: [3, 4, 5], coords: [10, 50, 90, 50] },
  { cells: [6, 7, 8], coords: [10, 83.33, 90, 83.33] },
  { cells: [0, 3, 6], coords: [16.67, 10, 16.67, 90] },
  { cells: [1, 4, 7], coords: [50, 10, 50, 90] },
  { cells: [2, 5, 8], coords: [83.33, 10, 83.33, 90] },
  { cells: [0, 4, 8], coords: [12, 12, 88, 88] },
  { cells: [2, 4, 6], coords: [88, 12, 12, 88] },
];

function checkWinner(board: CellValue[]): {
  winner: CellValue;
  line: [number, number, number] | null;
  coords: [number, number, number, number] | null;
} {
  for (const entry of WIN_LINES) {
    const [a, b, c] = entry.cells;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: entry.cells, coords: entry.coords };
    }
  }
  return { winner: null, line: null, coords: null };
}

function PixelPickaxeIcon({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ imageRendering: 'pixelated' }}>
      {/* Diamond Pickaxe Head */}
      <rect x="4" y="1" width="7" height="2" fill="#38bdf8" />
      <rect x="11" y="2" width="2" height="2" fill="#22d3ee" />
      <rect x="12" y="4" width="2" height="7" fill="#38bdf8" />
      <rect x="2" y="2" width="2" height="2" fill="#0284c7" />
      <rect x="11" y="11" width="2" height="2" fill="#0284c7" />
      {/* Handle */}
      <rect x="9" y="5" width="2" height="2" fill="#92400e" />
      <rect x="7" y="7" width="2" height="2" fill="#b45309" />
      <rect x="5" y="9" width="2" height="2" fill="#92400e" />
      <rect x="3" y="11" width="2" height="2" fill="#b45309" />
      <rect x="1" y="13" width="2" height="2" fill="#78350f" />
    </svg>
  );
}

function PixelCreeperIcon({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 8 8" fill="none" style={{ imageRendering: 'pixelated' }}>
      <rect width="8" height="8" fill="#4ade80" />
      <rect x="0" y="0" width="8" height="1" fill="#22c55e" />
      <rect x="1" y="1" width="2" height="2" fill="#141414" />
      <rect x="5" y="1" width="2" height="2" fill="#141414" />
      <rect x="3" y="3" width="2" height="3" fill="#141414" />
      <rect x="2" y="4" width="1" height="3" fill="#141414" />
      <rect x="5" y="4" width="1" height="3" fill="#141414" />
    </svg>
  );
}

export default function MinecraftGamesModal({
  isOpen,
  onClose,
  soundPack,
  onChangeSoundPack,
}: MinecraftGamesModalProps) {
  const [tttBoard, setTttBoard] = useState<CellValue[]>(Array(9).fill(null));
  const [tttTurn, setTttTurn] = useState<'X' | 'O'>('X');
  const [vsBot, setVsBot] = useState(true);
  const [tttScores, setTttScores] = useState({ x: 0, o: 0, draws: 0 });
  const botTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tttResult = checkWinner(tttBoard);
  const isTttDraw = !tttResult.winner && tttBoard.every((c) => c !== null);
  const isGameOver = Boolean(tttResult.winner || isTttDraw);

  const clearBotTimer = () => {
    if (botTimerRef.current) {
      clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
  };

  // Bot move in Tic-Tac-Toe
  useEffect(() => {
    clearBotTimer();
    if (!isOpen || !vsBot || tttTurn !== 'O' || tttResult.winner || isTttDraw) {
      return;
    }
    botTimerRef.current = setTimeout(() => {
      const empty = tttBoard
        .map((v, i) => (v === null ? i : -1))
        .filter((i) => i !== -1);
      if (empty.length === 0) return;

      let move = empty[Math.floor(Math.random() * empty.length)];
      let foundWin = false;
      for (const candidate of empty) {
        const testO = [...tttBoard];
        testO[candidate] = 'O';
        if (checkWinner(testO).winner === 'O') {
          move = candidate;
          foundWin = true;
          break;
        }
      }
      if (!foundWin) {
        let blocked = false;
        for (const candidate of empty) {
          const testX = [...tttBoard];
          testX[candidate] = 'X';
          if (checkWinner(testX).winner === 'X') {
            move = candidate;
            blocked = true;
            break;
          }
        }
        if (!blocked && tttBoard[4] === null && empty.includes(4) && Math.random() > 0.25) {
          move = 4;
        }
      }

      const next = [...tttBoard];
      next[move] = 'O';
      setTttBoard(next);
      const res = checkWinner(next);
      if (res.winner === 'O') {
        playMcSound(soundPack, 'lose');
        setTttScores((s) => ({ ...s, o: s.o + 1 }));
      } else if (next.every((c) => c !== null)) {
        playMcSound(soundPack, 'click');
        setTttScores((s) => ({ ...s, draws: s.draws + 1 }));
      } else {
        playMcSound(soundPack, 'place');
        setTttTurn('X');
      }
    }, 280);
    return clearBotTimer;
  }, [isOpen, vsBot, tttTurn, tttBoard, tttResult.winner, isTttDraw, soundPack]);

  if (!isOpen) return null;

  const handleTttClick = (idx: number) => {
    if (tttBoard[idx] || isGameOver) return;
    if (vsBot && tttTurn === 'O') return;

    const next = [...tttBoard];
    next[idx] = tttTurn;
    setTttBoard(next);

    const res = checkWinner(next);
    if (res.winner) {
      playMcSound(soundPack, 'win');
      setTttScores((s) => ({
        ...s,
        x: res.winner === 'X' ? s.x + 1 : s.x,
        o: res.winner === 'O' ? s.o + 1 : s.o,
      }));
    } else if (next.every((c) => c !== null)) {
      playMcSound(soundPack, 'click');
      setTttScores((s) => ({ ...s, draws: s.draws + 1 }));
    } else {
      playMcSound(soundPack, 'place');
      setTttTurn(tttTurn === 'X' ? 'O' : 'X');
    }
  };

  const resetTtt = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    clearBotTimer();
    playMcSound(soundPack, 'click');
    setTttBoard(Array(9).fill(null));
    setTttTurn('X');
  };

  const playerLostToBot = vsBot && tttResult.winner === 'O';

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#181410] border-4 border-[#5a5347] shadow-2xl text-stone-100 font-mono overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#26201a] border-b-4 border-[#464037] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <PixelPickaxeIcon size={24} />
            <div>
              <h3 className="text-sm font-bold text-emerald-400 tracking-wide uppercase">
                Minecraft Tic-Tac-Toe
              </h3>
              <p className="text-[11px] text-stone-400">Pickaxe vs Creeper</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Sound Pack Selector */}
            <div className="flex items-center gap-1 bg-[#100d0a] border-2 border-[#464037] px-2 py-1">
              {soundPack === 'off' ? (
                <VolumeX size={14} className="text-rose-400" />
              ) : (
                <Volume2 size={14} className="text-emerald-400" />
              )}
              <select
                value={soundPack}
                onChange={(e) => {
                  const next = e.target.value as McSoundPack;
                  onChangeSoundPack(next);
                  if (next !== 'off') playMcSound(next, 'xp');
                }}
                className="bg-transparent text-[11px] text-stone-200 focus:outline-none cursor-pointer"
                title="Minecraft click sound pack"
              >
                <option value="classic" className="bg-[#181410]">Classic Block</option>
                <option value="retro" className="bg-[#181410]">Retro 8-Bit</option>
                <option value="xp" className="bg-[#181410]">XP Orb</option>
                <option value="off" className="bg-[#181410]">Muted</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                playMcSound(soundPack, 'click');
                onClose();
              }}
              className="p-1.5 bg-[#363028] hover:bg-rose-700 border-2 border-[#5a5347] text-stone-200 cursor-pointer"
              title="Close Game"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Game Body */}
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  clearBotTimer();
                  playMcSound(soundPack, 'click');
                  setVsBot(true);
                  setTttBoard(Array(9).fill(null));
                  setTttTurn('X');
                }}
                className={`px-2.5 py-1 border-2 cursor-pointer ${
                  vsBot ? 'bg-emerald-700 border-emerald-400 text-white' : 'bg-[#26201a] border-[#5a5347] text-stone-400'
                }`}
              >
                Vs Creeper Bot
              </button>
              <button
                type="button"
                onClick={() => {
                  clearBotTimer();
                  playMcSound(soundPack, 'click');
                  setVsBot(false);
                  setTttBoard(Array(9).fill(null));
                  setTttTurn('X');
                }}
                className={`px-2.5 py-1 border-2 cursor-pointer ${
                  !vsBot ? 'bg-emerald-700 border-emerald-400 text-white' : 'bg-[#26201a] border-[#5a5347] text-stone-400'
                }`}
              >
                2 Players
              </button>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="text-cyan-300 font-bold inline-flex items-center gap-1">
                <PixelPickaxeIcon size={14} /> {tttScores.x}
              </span>
              <span className="text-stone-400">Draws {tttScores.draws}</span>
              <span className="text-emerald-400 font-bold inline-flex items-center gap-1">
                <PixelCreeperIcon size={14} /> {tttScores.o}
              </span>
            </div>
          </div>

          {/* Board with Winning Strike-Through Cut Line */}
          <div className="relative max-w-[300px] mx-auto">
            <div className="grid grid-cols-3 gap-2.5">
              {tttBoard.map((cell, idx) => {
                const isWinCell = tttResult.line?.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    data-mc-sound="custom"
                    onClick={() => handleTttClick(idx)}
                    className={`h-24 border-4 flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                      isWinCell
                        ? playerLostToBot
                          ? 'bg-rose-900/70 border-rose-400'
                          : 'bg-emerald-700/80 border-emerald-300'
                        : 'bg-[#2a231c] hover:bg-[#362d24] border-[#5a5347]'
                    }`}
                  >
                    {cell === 'X' ? (
                      <PixelPickaxeIcon size={54} />
                    ) : cell === 'O' ? (
                      <PixelCreeperIcon size={52} />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Winning Cut / Strike-Through Line */}
            {tttResult.coords && (
              <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 w-full h-full pointer-events-none z-10"
              >
                <line
                  x1={tttResult.coords[0]}
                  y1={tttResult.coords[1]}
                  x2={tttResult.coords[2]}
                  y2={tttResult.coords[3]}
                  stroke={playerLostToBot ? '#fb7185' : '#55ff55'}
                  strokeWidth="5"
                  strokeLinecap="square"
                />
              </svg>
            )}
          </div>

          {/* Winner / Loser / Turn Banner */}
          {isGameOver ? (
            <div
              className={`p-3 border-2 flex items-center justify-between gap-3 ${
                playerLostToBot
                  ? 'bg-rose-950/60 border-rose-500 text-rose-200'
                  : tttResult.winner
                  ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200'
                  : 'bg-amber-950/50 border-amber-500 text-amber-200'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold">
                {playerLostToBot ? (
                  <>
                    <Skull size={16} className="text-rose-400 shrink-0" />
                    <span>Creeper Bot Wins! Better luck next round.</span>
                  </>
                ) : tttResult.winner ? (
                  <>
                    <Trophy size={16} className="text-emerald-400 shrink-0" />
                    <span>
                      {tttResult.winner === 'X' ? 'Winner: Pickaxe (X)!' : 'Winner: Creeper (O)!'}
                    </span>
                  </>
                ) : (
                  <>
                    <Handshake size={16} className="text-amber-400 shrink-0" />
                    <span>Match Draw!</span>
                  </>
                )}
              </div>
              <button
                type="button"
                data-mc-sound="custom"
                onClick={resetTtt}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#363028] hover:bg-[#494136] border-2 border-[#6e6556] text-xs font-bold text-white cursor-pointer shrink-0"
              >
                <RotateCcw size={13} /> Play Again
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-bold text-stone-300 inline-flex items-center gap-1.5">
                Turn:{' '}
                {tttTurn === 'X' ? (
                  <>
                    <PixelPickaxeIcon size={16} /> Player X
                  </>
                ) : vsBot ? (
                  <>
                    <PixelCreeperIcon size={16} /> Creeper Bot...
                  </>
                ) : (
                  <>
                    <PixelCreeperIcon size={16} /> Player O
                  </>
                )}
              </span>
              <button
                type="button"
                data-mc-sound="custom"
                onClick={resetTtt}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#363028] hover:bg-[#494136] border-2 border-[#6e6556] text-xs font-bold cursor-pointer"
              >
                <RotateCcw size={13} /> Reset
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
