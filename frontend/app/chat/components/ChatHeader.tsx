"use client";
import React, { useState, useEffect } from 'react';
import {
  MessageSquare, Headphones, Gamepad2, Sparkles,
  Download, Share2, Trash2, Menu, Volume2, VolumeX, Dices
} from 'lucide-react';
import { AppTheme } from '../types/chat';
import { McSoundPack } from '../utils/minecraftSounds';

interface ChatHeaderProps {
  activeTab: 'chat' | 'audio';
  chatMode?: 'natural' | 'document';
  appTheme: AppTheme;
  cycleTheme: () => void;
  mcSoundPack?: McSoundPack;
  onCycleMcSound?: () => void;
  onOpenMcGames?: () => void;
  onOpenMobileSidebar: () => void;
  hasMessages: boolean;
  onDownload: (fmt: 'txt' | 'json' | 'doc') => void;
  onShare: (platform: 'whatsapp' | 'gmail') => void;
  onClearChat: () => void;
}

export default function ChatHeader({
  activeTab,
  chatMode = 'natural',
  appTheme,
  cycleTheme,
  mcSoundPack = 'classic',
  onCycleMcSound,
  onOpenMcGames,
  onOpenMobileSidebar,
  hasMessages,
  onDownload,
  onShare,
  onClearChat,
}: ChatHeaderProps) {
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);

  useEffect(() => {
    if (!showDownloadMenu && !showShareMenu) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('[data-header-menu="true"]')) return;
      setShowDownloadMenu(false);
      setShowShareMenu(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowDownloadMenu(false);
        setShowShareMenu(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [showDownloadMenu, showShareMenu]);

  return (
    <div
      id="tour-chat-header"
      className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-xl px-4 md:px-7 py-3 flex items-center justify-between gap-3 shrink-0"
    >
      {/* Title & Mode */}
      <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
        <button
          onClick={onOpenMobileSidebar}
          className="md:hidden p-2 -ml-1 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors shrink-0"
          title="Open sidebar"
        >
          <Menu size={20} />
        </button>
        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
          {activeTab === 'chat' ? <MessageSquare size={17} /> : <Headphones size={17} />}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold tracking-tight text-white leading-tight truncate">
              {activeTab === 'chat'
                ? chatMode === 'document' ? 'Document RAG Chat' : 'General AI Chat'
                : 'Audio Intelligence Chat'}
            </h2>
          </div>

          <p className="text-[11px] text-zinc-400 font-medium truncate hidden sm:block">
            {activeTab === 'chat'
              ? chatMode === 'document'
                ? 'Strictly Grounded in Uploaded Documents (No Hallucinations)'
                : 'Conversational Intelligence & Multi-Tool Generation'
              : 'Whisper Intelligence & Speech Synthesis'}
          </p>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="flex items-center gap-2">
        {/* Minecraft Sound & Mini-Games Controls (visible in Minecraft theme) */}
        {appTheme === 'minecraft' && (
          <>
            {onCycleMcSound && (
              <button
                onClick={onCycleMcSound}
                data-mc-sound="custom"
                title={`Minecraft Sound: ${mcSoundPack.toUpperCase()} (click to switch)`}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-emerald-500/50 bg-emerald-950/60 text-emerald-300 hover:text-white text-xs font-bold transition-all active:scale-95 cursor-pointer"
              >
                {mcSoundPack === 'off' ? <VolumeX size={15} className="text-rose-400" /> : <Volume2 size={15} />}
                <span className="hidden sm:inline uppercase text-[10px] font-mono">{mcSoundPack}</span>
              </button>
            )}
            {onOpenMcGames && (
              <button
                onClick={onOpenMcGames}
                title="Open Minecraft Tic-Tac-Toe"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-amber-500/60 bg-amber-950/50 text-amber-300 hover:text-white text-xs font-bold transition-all active:scale-95 cursor-pointer"
              >
                <Dices size={15} />
                <span className="hidden sm:inline">Games</span>
              </button>
            )}
          </>
        )}

        {/* Icon-Only Minecraft Theme Toggle */}
        <button
          id="tour-theme-switcher"
          onClick={cycleTheme}
          title={appTheme === 'minecraft' ? 'Switch to Studio Default' : 'Switch to Minecraft Pixel'}
          aria-label="Toggle Minecraft theme"
          className={`p-2 rounded-xl border transition-all active:scale-95 cursor-pointer ${
            appTheme === 'minecraft'
              ? 'bg-emerald-950/60 border-emerald-500/70 text-emerald-300 shadow-sm'
              : 'bg-zinc-900/90 border-zinc-700/80 text-zinc-300 hover:text-white hover:border-emerald-500/60'
          }`}
        >
          {appTheme === 'minecraft' ? <Sparkles size={16} className="text-indigo-300" /> : <Gamepad2 size={16} className="text-emerald-400" />}
        </button>

        {hasMessages && (
          <>
            {/* Download */}
            <div className="relative" data-header-menu="true">
              <button
                onClick={() => { setShowDownloadMenu(p => !p); setShowShareMenu(false); }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 md:px-3 md:py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-300 hover:text-white hover:border-zinc-500 transition-all text-xs font-bold cursor-pointer"
              >
                <Download size={14} /> <span className="hidden sm:inline">Download</span>
              </button>
              {showDownloadMenu && (
                <div className="absolute right-0 top-11 bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl py-2 z-50 min-w-[140px] qv-pop-in">
                  {([['txt', '📝 TXT'], ['json', '🗂️ JSON'], ['doc', '📄 DOC']] as const).map(([fmt, label]) => (
                    <button
                      key={fmt}
                      onClick={() => { onDownload(fmt); setShowDownloadMenu(false); }}
                      className="w-full text-left px-4 py-2.5 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 transition-all font-semibold"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Share */}
            <div className="relative" data-header-menu="true">
              <button
                onClick={() => { setShowShareMenu(p => !p); setShowDownloadMenu(false); }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 md:px-3 md:py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-300 hover:text-white hover:border-zinc-500 transition-all text-xs font-bold cursor-pointer"
              >
                <Share2 size={14} /> <span className="hidden sm:inline">Share</span>
              </button>
              {showShareMenu && (
                <div className="absolute right-0 top-11 bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl py-2 z-50 min-w-[160px] qv-pop-in">
                  <button
                    onClick={() => { onShare('whatsapp'); setShowShareMenu(false); }}
                    className="w-full text-left px-4 py-2.5 text-xs text-emerald-400 hover:bg-zinc-800 transition-all font-semibold flex items-center gap-2"
                  >
                    <span>💬 WhatsApp</span>
                  </button>
                  <button
                    onClick={() => { onShare('gmail'); setShowShareMenu(false); }}
                    className="w-full text-left px-4 py-2.5 text-xs text-rose-400 hover:bg-zinc-800 transition-all font-semibold flex items-center gap-2"
                  >
                    <span>✉️ Gmail</span>
                  </button>
                </div>
              )}
            </div>

            {/* Clear Chat */}
            <button
              onClick={onClearChat}
              className="flex items-center gap-1.5 px-2.5 py-1.5 md:px-3 md:py-2 rounded-xl bg-zinc-900 border border-red-900/40 text-red-400 hover:text-red-300 hover:border-red-700 transition-all text-xs font-bold"
              title="Clear current chat"
            >
              <Trash2 size={14} /> <span className="hidden sm:inline">Clear</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
