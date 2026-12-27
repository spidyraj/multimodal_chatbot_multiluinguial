"use client";
import React, { useEffect, useState } from 'react';
import {
  Shield, Plus, FolderKanban, Search, SlidersHorizontal, Palette,
  Sparkles, MessageSquare, Settings, X, ArrowLeft, ArrowRight, Check,
  type LucideIcon
} from 'lucide-react';
import AssistantMascot3D from './AssistantMascot3D';

export type TourStep = {
  step: number;
  targetId: string;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  icon: LucideIcon;
  color: string;
  position: 'right' | 'bottom' | 'top' | 'left';
  requiredTab?: 'chat' | 'projects' | 'audio';
};

export const WALKTHROUGH_STEPS: TourStep[] = [
  {
    step: 1,
    targetId: 'tour-brand',
    title: "Query Vault Command Center",
    subtitle: "Enterprise Multimodal Intelligence",
    description: "Welcome to Query Vault! This holographic platform combines Document Vector RAG, Whisper Audio Intelligence, and 36-Glyph Project Workspaces into one lightning-fast interface.",
    badge: "AI Command Center",
    icon: Shield,
    color: "from-cyan-500 to-indigo-500",
    position: 'right',
    requiredTab: 'chat'
  },
  {
    step: 2,
    targetId: 'tour-newchat',
    title: "Instant New Conversation",
    subtitle: "Clean State with Keyboard Shortcut",
    description: "Click here or hit ⌘K anytime to launch a clean conversation thread. This resets your active document context while keeping previous chats safely saved in your vault.",
    badge: "Quick Action",
    icon: Plus,
    color: "from-indigo-500 to-purple-500",
    position: 'right',
    requiredTab: 'chat'
  },
  {
    step: 3,
    targetId: 'tour-nav-tabs',
    title: "Workspace Navigation Hub",
    subtitle: "Document Chat, Projects & Audio",
    description: "Switch seamlessly across 3 distinct modes: Document Chat (vector RAG knowledge retrieval), Projects (isolated workspaces with unique faces), and Audio Chat (Whisper speech intelligence).",
    badge: "Navigation",
    icon: FolderKanban,
    color: "from-purple-500 to-pink-500",
    position: 'right',
    requiredTab: 'chat'
  },
  {
    step: 4,
    targetId: 'tour-search-filter',
    title: "Chat Search & Smart Filters",
    subtitle: "Instant Query & Organization",
    description: "Type to instantly search through all previous conversations. Use the filter icon to show All Chats, Pinned Conversations, General Threads, or Project-linked Chats.",
    badge: "Search & Filtering",
    icon: Search,
    color: "from-blue-500 to-cyan-500",
    position: 'right',
    requiredTab: 'chat'
  },
  {
    step: 5,
    targetId: 'tour-chat-list',
    title: "Chat List & 3-Dots Action Menu",
    subtitle: "Rename, Pin, Move & Soft Delete",
    description: "Hover over any chat and click the 3-dots icon (...) to Rename the title, Pin to the top of your sidebar, Move between Projects, or Soft-Delete with smooth fade animations.",
    badge: "Chat Management",
    icon: SlidersHorizontal,
    color: "from-amber-500 to-orange-500",
    position: 'right',
    requiredTab: 'chat'
  },
  {
    step: 6,
    targetId: 'tour-theme-switcher',
    title: "1-Click Theme Engine",
    subtitle: "Cyber Neon, Roblox & Pixel Modes",
    description: "Click once to morph the visual interface across 4 distinct aesthetics: ⚡ Cyber Neon, 🎮 Roblox Blox, 🧱 Minecraft 8-Bit Pixel, or 💎 Obsidian Glass.",
    badge: "Themes",
    icon: Palette,
    color: "from-rose-500 to-purple-500",
    position: 'bottom',
    requiredTab: 'chat'
  },
  {
    step: 7,
    targetId: 'tour-chat-header',
    title: "Active Chat Command Bar",
    subtitle: "Context Status & Tools",
    description: "Displays your current active conversation title, online connection heartbeat, and direct access to document vector search indexing and export options.",
    badge: "Status & Controls",
    icon: Sparkles,
    color: "from-emerald-500 to-teal-500",
    position: 'bottom',
    requiredTab: 'chat'
  },
  {
    step: 8,
    targetId: 'tour-composer',
    title: "Multimodal Message Composer",
    subtitle: "Text, Audio & Multilingual RAG",
    description: "Compose questions, use the microphone for speech-to-text, and receive answers grounded in your documents with full English and Hindi support.",
    badge: "Multimodal Input",
    icon: MessageSquare,
    color: "from-cyan-500 to-blue-600",
    position: 'top',
    requiredTab: 'chat'
  },
  {
    step: 9,
    targetId: 'tour-sidebar-footer',
    title: "User Profile & Preferences",
    subtitle: "Language, Tour & Account",
    description: "Toggle between English and Hindi, re-launch this interactive tour anytime, customize settings, or securely sign out.",
    badge: "Preferences",
    icon: Settings,
    color: "from-indigo-500 to-cyan-500",
    position: 'right',
    requiredTab: 'chat'
  }
];

interface WalkthroughModalProps {
  isOpen: boolean;
  onClose: () => void;
  walkthroughStep: number;
  setWalkthroughStep: React.Dispatch<React.SetStateAction<number>>;
  activeTab: 'chat' | 'projects' | 'audio' | 'skills' | 'utility' | 'artifacts';
  setActiveTab: (tab: 'chat' | 'projects' | 'audio' | 'skills' | 'utility' | 'artifacts') => void;
  setSelectedProjectId: (id: number | null) => void;
  appTheme?: 'default' | 'minecraft';
}

export default function WalkthroughModal({
  isOpen,
  onClose,
  walkthroughStep,
  setWalkthroughStep,
  activeTab,
  setActiveTab,
  setSelectedProjectId,
  appTheme = 'default',
}: WalkthroughModalProps) {
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setTargetRect(null);
      return;
    }
    const currentStep = WALKTHROUGH_STEPS[walkthroughStep];
    if (!currentStep) return;

    if (currentStep.requiredTab && activeTab !== currentStep.requiredTab) {
      setActiveTab(currentStep.requiredTab);
      setSelectedProjectId(null);
    }

    const measureTarget = () => {
      const el = document.getElementById(currentStep.targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        const r = el.getBoundingClientRect();
        setTargetRect(r);
      } else {
        setTargetRect(null);
      }
    };

    measureTarget();
    const timer = setTimeout(measureTarget, 120);
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setWalkthroughStep((p) => Math.min(WALKTHROUGH_STEPS.length - 1, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setWalkthroughStep((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, walkthroughStep, activeTab, onClose, setActiveTab, setSelectedProjectId, setWalkthroughStep]);

  if (!isOpen) return null;

  const current = WALKTHROUGH_STEPS[walkthroughStep];
  if (!current) return null;
  const StepIcon = current.icon;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const cardWidth = 420;
  const cardHeight = 340;

  const popoverStyle: React.CSSProperties = {
    position: 'fixed',
    zIndex: 9999,
    width: `${cardWidth}px`,
  };

  if (targetRect) {
    if (current.position === 'right') {
      let left = targetRect.right + 20;
      let top = targetRect.top + targetRect.height / 2 - 120;
      if (left + cardWidth > vw - 20) {
        left = Math.max(20, targetRect.left - cardWidth - 20);
      }
      top = Math.max(20, Math.min(vh - cardHeight - 20, top));
      popoverStyle.left = `${left}px`;
      popoverStyle.top = `${top}px`;
    } else if (current.position === 'bottom') {
      let top = targetRect.bottom + 16;
      let left = targetRect.left + targetRect.width / 2 - cardWidth / 2;
      left = Math.max(20, Math.min(vw - cardWidth - 20, left));
      if (top + cardHeight > vh - 20) {
        top = Math.max(20, targetRect.top - cardHeight - 16);
      }
      popoverStyle.left = `${left}px`;
      popoverStyle.top = `${top}px`;
    } else if (current.position === 'top') {
      let top = targetRect.top - cardHeight - 16;
      let left = targetRect.left + targetRect.width / 2 - cardWidth / 2;
      left = Math.max(20, Math.min(vw - cardWidth - 20, left));
      if (top < 20) {
        top = targetRect.bottom + 16;
      }
      popoverStyle.left = `${left}px`;
      popoverStyle.top = `${top}px`;
    }
  } else {
    popoverStyle.top = '50%';
    popoverStyle.left = '50%';
    popoverStyle.transform = 'translate(-50%, -50%)';
  }

  return (
    <div className="fixed inset-0 z-50 pointer-events-auto">
      {/* Spotlight Cutout & Dark Backdrop */}
      {targetRect ? (
        <div
          className="fixed pointer-events-none z-[9998] transition-all duration-300 ease-out rounded-2xl animate-pulse"
          style={{
            top: Math.max(0, targetRect.top - 6),
            left: Math.max(0, targetRect.left - 6),
            width: targetRect.width + 12,
            height: targetRect.height + 12,
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.78), 0 0 35px 5px rgba(34, 211, 238, 0.75)',
            border: '2px solid rgba(34, 211, 238, 0.95)',
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9990] transition-opacity duration-300" />
      )}

      {/* Anchored Tooltip Card */}
      <div
        style={popoverStyle}
        className="bg-zinc-950/95 backdrop-blur-xl border border-cyan-500/50 rounded-3xl p-6 shadow-[0_0_50px_-5px_rgba(6,182,212,0.35)] flex flex-col animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Top Step Counter & Close */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80 mb-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 font-extrabold bg-cyan-950/80 px-3 py-1 rounded-full border border-cyan-800/60">
              Step {walkthroughStep + 1} of {WALKTHROUGH_STEPS.length}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Step Body */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-11 h-11 rounded-2xl bg-gradient-to-tr ${current.color} flex items-center justify-center text-white shadow-lg shrink-0`}>
                <StepIcon size={22} />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-mono tracking-widest text-cyan-400 font-bold">
                  {current.badge}
                </span>
                <h3 className="text-lg font-serif font-bold text-white tracking-tight leading-snug">
                  {current.title}
                </h3>
                <p className="text-xs font-semibold text-zinc-400">
                  {current.subtitle}
                </p>
              </div>
            </div>
            <AssistantMascot3D size="sm" mood="guide" theme={appTheme} className="shrink-0" />
          </div>

          <p className="text-[13.5px] text-zinc-200 leading-relaxed bg-zinc-900/60 p-3.5 rounded-2xl border border-zinc-800/80 font-normal">
            {current.description}
          </p>
        </div>

        {/* Step Dots Indicator */}
        <div className="flex items-center justify-center gap-1.5 my-4">
          {WALKTHROUGH_STEPS.map((_, i) => (
            <button
              key={i}
              onClick={() => setWalkthroughStep(i)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                walkthroughStep === i
                  ? 'w-7 bg-cyan-400 shadow-[0_0_8px_#22d3ee]'
                  : 'w-2 bg-zinc-800 hover:bg-zinc-700'
              }`}
            />
          ))}
        </div>

        {/* Bottom Navigation Buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-zinc-800/80">
          <button
            onClick={onClose}
            className="text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
          >
            Skip Tour
          </button>

          <div className="flex items-center gap-2">
            {walkthroughStep > 0 && (
              <button
                onClick={() => setWalkthroughStep((p) => p - 1)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-bold rounded-xl transition-all border border-zinc-800 cursor-pointer active:scale-95"
              >
                <ArrowLeft size={13} /> Back
              </button>
            )}

            {walkthroughStep < WALKTHROUGH_STEPS.length - 1 ? (
              <button
                onClick={() => setWalkthroughStep((p) => p + 1)}
                className="flex items-center gap-1.5 px-4.5 py-2 bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white text-xs font-extrabold rounded-xl transition-all shadow-md active:scale-95 cursor-pointer shadow-cyan-900/40"
              >
                Next <ArrowRight size={13} />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="flex items-center gap-1.5 px-4.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold rounded-xl transition-all shadow-md active:scale-95 cursor-pointer shadow-emerald-900/40"
              >
                Finish <Check size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
