"use client";
import React, { useState } from 'react';
import {
  MessageSquare, Headphones, Palette, ChevronDown, Check,
  Sparkles, Download, Share2, Trash2, Menu, Code2
} from 'lucide-react';
import { AppTheme } from '../types/chat';

interface ChatHeaderProps {
  activeTab: 'chat' | 'audio';
  chatMode?: 'natural' | 'document';
  setChatMode?: (mode: 'natural' | 'document') => void;
  appTheme: AppTheme;
  cycleTheme: () => void;
  selectTheme: (theme: AppTheme) => void;
  onOpenWalkthrough: () => void;
  onOpenMobileSidebar: () => void;
  hasMessages: boolean;
  onDownload: (fmt: 'txt' | 'json' | 'doc') => void;
  onShare: (platform: 'whatsapp' | 'gmail') => void;
  onClearChat: () => void;
  onToggleCanvas?: () => void;
  isCanvasOpen?: boolean;
}

export default function ChatHeader({
  activeTab,
  chatMode = 'natural',
  setChatMode,
  appTheme,
  cycleTheme,
  selectTheme,
  onOpenWalkthrough,
  onOpenMobileSidebar,
  hasMessages,
  onDownload,
  onShare,
  onClearChat,
  onToggleCanvas,
  isCanvasOpen,
}: ChatHeaderProps) {
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);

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
                ? chatMode === 'document' ? 'Document RAG Chat' : 'Natural AI Chat'
                : 'Audio Intelligence Chat'}
            </h2>

            {/* Chat Mode Switcher Pills (when in Chat tab) */}
            {activeTab === 'chat' && setChatMode && (
              <div className="hidden sm:flex items-center bg-zinc-900 border border-zinc-700/80 rounded-lg p-0.5 text-[11px] font-semibold">
                <button
                  onClick={() => setChatMode('natural')}
                  className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                    chatMode === 'natural'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                  title="Open conversational assistant with tool and code execution"
                >
                  💬 Natural
                </button>
                <button
                  onClick={() => setChatMode('document')}
                  className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                    chatMode === 'document'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                  title="Strict document grounding: only answers from indexed documents"
                >
                  📄 Doc RAG
                </button>
              </div>
            )}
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

      {/* Center Theme HUD Indicators */}
      {appTheme === 'minecraft' && (
        <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 bg-[#100e0c] border-2 border-[#585046] shadow-[2px_2px_0_#000] text-xs">
          <span className="pixel-hud-hearts text-sm" title="8-Bit Player Health">❤❤❤❤❤</span>
          <span className="pixel-hud-badge" title="Experience Level">LVL 30</span>
        </div>
      )}
      {appTheme === 'roblox' && (
        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 bg-[#161c28] border-2 border-[#00a2ff] rounded-full text-xs font-bold text-sky-400 shadow-md">
          <span>🎮 BLOX STUDIO</span>
        </div>
      )}
      {appTheme === 'neon' && (
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 bg-cyan-950/40 border border-cyan-500/50 text-[10px] text-cyan-300 font-mono shadow-[0_0_10px_rgba(6,182,212,0.2)]">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
          <span>CYBER.HUD // ARMORED</span>
        </div>
      )}

      {/* Action Toolbar */}
      <div className="flex items-center gap-2">
        {/* Interactive Canvas Button */}
        {onToggleCanvas && (
          <button
            onClick={onToggleCanvas}
            className={`flex items-center gap-1.5 px-3 py-1.5 md:px-3.5 md:py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              isCanvasOpen
                ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.3)]'
                : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white hover:border-cyan-500/60'
            }`}
            title="Open Interactive Canvas Workspace"
          >
            <Code2 size={14} className="text-cyan-400" />
            <span className="hidden sm:inline">Canvas</span>
          </button>
        )}

        {/* 1-Click Theme Switcher */}

        <div id="tour-theme-switcher" className="relative flex items-center" data-dropdown-container="true">
          <button
            onClick={cycleTheme}
            title="1-Click Theme Switcher: Cyber Neon ➔ Roblox Blox ➔ Minecraft Pixel ➔ Obsidian Glass"
            className="flex items-center gap-2 px-3 py-1.5 md:px-3.5 md:py-2 rounded-xl bg-zinc-900/90 border border-zinc-700/80 text-xs font-bold text-zinc-100 hover:text-white hover:border-cyan-500 hover:shadow-[0_0_15px_-3px_rgba(6,182,212,0.4)] transition-all active:scale-95 cursor-pointer shadow-md"
          >
            <Palette size={15} className="text-cyan-400" />
            <span className="hidden sm:inline">
              {appTheme === 'neon' ? '⚡ Cyber Neon' : appTheme === 'roblox' ? '🎮 Roblox Blox' : appTheme === 'minecraft' ? '🧱 Pixel Theme' : '💎 Obsidian Glass'}
            </span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowThemeMenu(p => !p);
            }}
            title="Choose theme from list"
            className="p-1.5 md:p-2 ml-1 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-500 transition-all cursor-pointer active:scale-95"
          >
            <ChevronDown size={14} />
          </button>

          {showThemeMenu && (
            <div className="absolute right-0 top-11 bg-[#16171d] border border-zinc-700 rounded-2xl shadow-2xl py-2 z-50 min-w-[190px] text-xs animate-in fade-in zoom-in-95 duration-100">
              <button onClick={() => { selectTheme('neon'); setShowThemeMenu(false); }} className="w-full text-left px-4 py-2.5 hover:bg-zinc-800 flex items-center justify-between font-semibold cursor-pointer text-zinc-200">
                <span>⚡ Cyber Neon</span>{appTheme === 'neon' && <Check size={14} className="text-cyan-400" />}
              </button>
              <button onClick={() => { selectTheme('roblox'); setShowThemeMenu(false); }} className="w-full text-left px-4 py-2.5 hover:bg-zinc-800 flex items-center justify-between font-semibold cursor-pointer text-zinc-200">
                <span>🎮 Roblox Blox</span>{appTheme === 'roblox' && <Check size={14} className="text-amber-400" />}
              </button>
              <button onClick={() => { selectTheme('minecraft'); setShowThemeMenu(false); }} className="w-full text-left px-4 py-2.5 hover:bg-zinc-800 flex items-center justify-between font-semibold cursor-pointer text-zinc-200">
                <span>🧱 Minecraft Pixel</span>{appTheme === 'minecraft' && <Check size={14} className="text-emerald-400" />}
              </button>
              <button onClick={() => { selectTheme('glass'); setShowThemeMenu(false); }} className="w-full text-left px-4 py-2.5 hover:bg-zinc-800 flex items-center justify-between font-semibold cursor-pointer text-zinc-200">
                <span>💎 Obsidian Glass</span>{appTheme === 'glass' && <Check size={14} className="text-purple-400" />}
              </button>
            </div>
          )}
        </div>

        {/* Tour Button */}
        <button
          onClick={onOpenWalkthrough}
          className="flex items-center gap-1.5 px-3 py-1.5 md:px-3.5 md:py-2 rounded-xl bg-gradient-to-r from-purple-900/50 to-indigo-900/50 border border-purple-500/50 text-purple-200 hover:text-white hover:border-purple-400 hover:shadow-[0_0_15px_-3px_rgba(168,85,247,0.4)] transition-all text-xs font-bold active:scale-95 cursor-pointer shadow-md"
          title="Start Application Walkthrough"
        >
          <Sparkles size={14} className="text-amber-300" />
          <span className="hidden sm:inline">Tour &amp; Guide</span>
        </button>

        {hasMessages && (
          <>
            {/* Download */}
            <div className="relative">
              <button
                onClick={() => { setShowDownloadMenu(p => !p); setShowShareMenu(false); }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 md:px-3 md:py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-300 hover:text-white hover:border-zinc-500 transition-all text-xs font-bold"
              >
                <Download size={14} /> <span className="hidden sm:inline">Download</span>
              </button>
              {showDownloadMenu && (
                <div className="absolute right-0 top-11 bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl py-2 z-50 min-w-[140px]">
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
            <div className="relative">
              <button
                onClick={() => { setShowShareMenu(p => !p); setShowDownloadMenu(false); }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 md:px-3 md:py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-300 hover:text-white hover:border-zinc-500 transition-all text-xs font-bold"
              >
                <Share2 size={14} /> <span className="hidden sm:inline">Share</span>
              </button>
              {showShareMenu && (
                <div className="absolute right-0 top-11 bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl py-2 z-50 min-w-[160px]">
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
