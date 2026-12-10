"use client";
import React from 'react';
import { Settings, X, Sparkles, Check } from 'lucide-react';
import { AppTheme } from '../types/chat';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartTour: () => void;
  appTheme: AppTheme;
  selectTheme: (theme: AppTheme) => void;
  language: 'English' | 'Hindi';
  setLanguage: (lang: 'English' | 'Hindi') => void;
}

export default function SettingsModal({
  isOpen,
  onClose,
  onStartTour,
  appTheme,
  selectTheme,
  language,
  setLanguage,
}: SettingsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative flex flex-col max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Settings size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Application Settings</h3>
              <p className="text-xs text-zinc-400">Manage appearance, walkthrough &amp; preferences</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-500 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Launch Walkthrough Option */}
        <div className="mt-5 p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-indigo-950/40 to-cyan-950/30 border border-indigo-500/30 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles size={16} className="text-amber-400" /> Interactive App Walkthrough
            </h4>
            <p className="text-xs text-zinc-400 mt-1">
              Step-by-step interactive tour explaining projects, faces, RAG, and themes.
            </p>
          </div>
          <button
            onClick={onStartTour}
            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shrink-0 active:scale-95 cursor-pointer"
          >
            Start Tour
          </button>
        </div>

        {/* Visual Theme Selector */}
        <div className="mt-6">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
            Visual Aesthetic &amp; Theme
          </label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'neon', name: 'Cyber Neon', desc: 'Holographic futuristic cyan & purple glow', icon: '⚡' },
              { id: 'roblox', name: 'Roblox Blox', desc: 'Blocky gaming theme with bold 3D button feel', icon: '🎮' },
              { id: 'minecraft', name: 'Pixel 8-Bit', desc: 'Retro pixelated borders and gaming font', icon: '🧱' },
              { id: 'glass', name: 'Obsidian Glass', desc: 'Sleek frosted glassmorphism and blur', icon: '💎' },
            ].map((th) => (
              <button
                key={th.id}
                onClick={() => selectTheme(th.id as AppTheme)}
                className={`p-3.5 rounded-2xl border text-left transition-all relative cursor-pointer ${
                  appTheme === th.id
                    ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-lg shadow-indigo-600/20'
                    : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-lg">{th.icon}</span>
                  {appTheme === th.id && <Check size={14} className="text-indigo-400 font-bold" />}
                </div>
                <div className="text-xs font-bold text-white">{th.name}</div>
                <div className="text-[10px] text-zinc-500 leading-tight mt-0.5">{th.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Language Preference */}
        <div className="mt-6">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            System Language
          </label>
          <div className="flex gap-3">
            <button
              onClick={() => setLanguage('English')}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                language === 'English'
                  ? 'bg-zinc-800 border-zinc-600 text-white'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              English (en-US)
            </button>
            <button
              onClick={() => setLanguage('Hindi')}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                language === 'Hindi'
                  ? 'bg-zinc-800 border-zinc-600 text-white'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              Hindi / हिन्दी (hi-IN)
            </button>
          </div>
        </div>

        <div className="pt-5 border-t border-zinc-800 mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
