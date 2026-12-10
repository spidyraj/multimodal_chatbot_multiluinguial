"use client";
import React, { useState } from 'react';
import { Copy, Share2, MessageCircle, Mail, Sparkles, Code2 } from 'lucide-react';

import { Message, AppTheme } from '../types/chat';
import VoxelMotionEffect from './VoxelMotionEffect';
import { CanvasArtifact } from './CanvasPanel';

function BubbleShareMenu({ content }: { content: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    // Strip canvas tokens if copying directly
    const cleanContent = content.replace(/<<<CANVAS:[\s\S]*?<<<END_CANVAS>>>/g, '').trim();
    navigator.clipboard.writeText(cleanContent || content);

    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex items-center gap-1">
      <button
        onClick={handleCopy}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all text-[11px] font-semibold cursor-pointer ${
          copied
            ? 'bg-emerald-950/40 border-emerald-700 text-emerald-400'
            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600'
        }`}
      >
        {copied ? (
          <><span>✓</span> Copied!</>
        ) : (
          <><Copy size={11} /> Copy</>
        )}
      </button>

      <div className="relative">
        <button
          onClick={() => setOpen(p => !p)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-blue-400 hover:text-blue-200 hover:border-blue-700 transition-all text-[11px] font-semibold cursor-pointer"
        >
          <Share2 size={11} /> Share
        </button>
        {open && (
          <div className="absolute bottom-9 left-0 bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl py-1.5 z-50 min-w-[150px]">
            <button
              onClick={() => {
                window.open(`https://wa.me/?text=${encodeURIComponent(content.slice(0, 1500))}`, '_blank');
                setOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 text-[11px] text-emerald-400 hover:bg-zinc-800 flex items-center gap-2 font-semibold transition-all cursor-pointer"
            >
              <MessageCircle size={12} /> WhatsApp
            </button>
            <button
              onClick={() => {
                window.open(`https://mail.google.com/mail/?view=cm&su=${encodeURIComponent('AI Response')}&body=${encodeURIComponent(content.slice(0, 3000))}`, '_blank');
                setOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 text-[11px] text-rose-400 hover:bg-zinc-800 flex items-center gap-2 font-semibold transition-all cursor-pointer"
            >
              <Mail size={12} /> Gmail
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function parseCanvasArtifact(content: string): CanvasArtifact | null {
  const match = content.match(/<<<CANVAS:type="([^"]+)"(?:\s+title="([^"]+)")?(?:\s+language="([^"]+)")?>>>([\s\S]*?)<<<END_CANVAS>>>/);
  if (!match) return null;
  return {
    type: (match[1] as CanvasArtifact['type']) || 'code',
    title: match[2] || 'Canvas Artifact',
    language: match[3] || 'python',
    content: match[4]?.trim() || '',
  };
}

function renderFormattedText(text: string) {
  // Hide the raw canvas container from the chat bubble since it is displayed in the Canvas Card
  const cleanedText = text.replace(/<<<CANVAS:[\s\S]*?<<<END_CANVAS>>>/g, '').trim();


  return cleanedText.split('\n').map((line, lineIdx, arr) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/);
    return (
      <span key={lineIdx}>
        {parts.map((part, i) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={i} className="font-bold text-white">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
        {lineIdx < arr.length - 1 && <br />}
      </span>
    );
  });
}

interface MessageListProps {
  messages: Message[];
  cleanApiUrl: () => string;
  chatAreaRef: React.RefObject<HTMLDivElement>;
  scrollRef: React.RefObject<HTMLDivElement>;
  appTheme?: AppTheme;
  onOpenCanvas?: (artifact: CanvasArtifact) => void;
  children?: React.ReactNode;
}

export default function MessageList({
  messages,
  cleanApiUrl,
  chatAreaRef,
  scrollRef,
  appTheme = 'neon',
  onOpenCanvas,
  children,
}: MessageListProps) {
  return (
    <div
      ref={chatAreaRef}
      className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 md:space-y-8 scroll-smooth pb-36 relative custom-scrollbar"
    >
      {/* Dynamic Animated Minecraft/Roblox Voxel Motion Effect */}
      <VoxelMotionEffect theme={appTheme} />

      {/* Floating scroll to top / bottom buttons */}
      <div className="fixed right-6 md:right-8 bottom-32 md:bottom-36 flex flex-col gap-2 z-30">
        <button
          onClick={() => chatAreaRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
          title="Scroll to top"
          className="w-9 h-9 rounded-full bg-zinc-900/90 border border-zinc-700 text-zinc-400 hover:text-white hover:border-indigo-500 transition-all flex items-center justify-center shadow-xl text-base cursor-pointer active:scale-95"
        >
          ↑
        </button>
        <button
          onClick={() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' })}
          title="Scroll to bottom"
          className="w-9 h-9 rounded-full bg-zinc-900/90 border border-zinc-700 text-zinc-400 hover:text-white hover:border-cyan-500 transition-all flex items-center justify-center shadow-xl text-base cursor-pointer active:scale-95"
        >
          ↓
        </button>
      </div>

      {/* Upload Zone / Header Content */}
      {children}

      {/* Chat Messages */}
      {messages.map((msg, idx) => {
        const artifact = msg.role === 'bot' ? parseCanvasArtifact(msg.content) : null;

        return (
          <div
            key={idx}
            className={`group flex flex-col max-w-4xl mx-auto w-full gap-1 ${
              msg.role === 'user'
                ? 'items-start'
                : 'items-end animate-in fade-in slide-in-from-bottom-2 duration-300'
            }`}
          >
            <div
              className={`neon-orbit-wrap max-w-[85%] md:max-w-[80%] shadow-2xl ${
                msg.role === 'user'
                  ? 'neon-orbit-user rounded-bl-none'
                  : 'neon-orbit-bot rounded-br-none'
              }`}
            >
              <div className="neon-spinner" />
              <div
                className={`p-4 md:p-6 leading-relaxed ${
                  msg.role === 'user'
                    ? 'neon-orbit-inner-user text-indigo-50 rounded-bl-none'
                    : 'neon-orbit-inner-bot text-zinc-200 rounded-br-none'
                }`}
              >
                <div className="text-base md:text-lg font-normal tracking-wide leading-relaxed">
                  {renderFormattedText(msg.content)}
                </div>

                {/* Canvas Artifact Card inside bot message */}
                {artifact && (
                  <div className="mt-4 pt-3.5 border-t border-cyan-500/30 flex items-center justify-between gap-3 bg-cyan-950/20 p-3 rounded-2xl border border-cyan-800/30">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0">
                        <Sparkles size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{artifact.title}</div>
                        <div className="text-[10px] text-cyan-400 font-mono uppercase tracking-wider font-semibold">
                          {artifact.type} • Interactive Canvas
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => onOpenCanvas?.(artifact)}
                      className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white text-xs font-extrabold transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-1.5 shrink-0"
                    >
                      <Code2 size={13} />
                      <span>Open Canvas</span>
                    </button>
                  </div>
                )}

                {msg.audioUrl && (
                  <div className="mt-4 pt-3 border-t border-cyan-500/20">
                    <audio
                      controls
                      className="w-full h-8"
                      src={`${cleanApiUrl()}${msg.audioUrl}`}
                    />
                  </div>
                )}
              </div>
            </div>

            {msg.role === 'bot' && (
              <div className="flex items-center gap-1 text-xs text-zinc-500 opacity-0 group-hover:opacity-100 transition-opacity pr-2 mt-1">
                <BubbleShareMenu content={msg.content} />
              </div>
            )}
          </div>
        );
      })}

      <div ref={scrollRef} />
    </div>
  );
}

