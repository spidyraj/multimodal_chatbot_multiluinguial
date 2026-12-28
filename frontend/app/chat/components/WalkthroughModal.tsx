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
    title: "Welcome to Query Vault",
    subtitle: "AI workspace",
    description: "Chat with docs, voice, and built-in file tools in one place.",
    badge: "Start",
    icon: Shield,
    color: "from-cyan-500 to-indigo-500",
    position: 'right',
    requiredTab: 'chat'
  },
  {
    step: 2,
    targetId: 'tour-newchat',
    title: "New Chat",
    subtitle: "Shortcut: ⌘K / Ctrl+K",
    description: "Start a fresh conversation anytime without losing past chats.",
    badge: "Quick",
    icon: Plus,
    color: "from-indigo-500 to-purple-500",
    position: 'right',
    requiredTab: 'chat'
  },
  {
    step: 3,
    targetId: 'tour-nav-tabs',
    title: "All Workspaces",
    subtitle: "Switch modes fast",
    description: "Jump between Chat, Docs, Projects, Audio, Skills, Utility, and Artifacts.",
    badge: "Navigate",
    icon: FolderKanban,
    color: "from-purple-500 to-pink-500",
    position: 'right',
    requiredTab: 'chat'
  },
  {
    step: 4,
    targetId: 'tour-search-filter',
    title: "Search & Filter",
    subtitle: "Find chats fast",
    description: "Search by title or filter pinned, general, and project threads.",
    badge: "Search",
    icon: Search,
    color: "from-blue-500 to-cyan-500",
    position: 'right',
    requiredTab: 'chat'
  },
  {
    step: 5,
    targetId: 'tour-chat-list',
    title: "Chat Actions",
    subtitle: "Use the ••• menu",
    description: "Rename, pin, move to a project, or delete any chat.",
    badge: "Organize",
    icon: SlidersHorizontal,
    color: "from-amber-500 to-orange-500",
    position: 'right',
    requiredTab: 'chat'
  },
  {
    step: 6,
    targetId: 'tour-theme-switcher',
    title: "Theme Switch",
    subtitle: "Default or Minecraft",
    description: "Toggle between clean Studio Default and Minecraft Pixel mode.",
    badge: "Theme",
    icon: Palette,
    color: "from-rose-500 to-purple-500",
    position: 'bottom',
    requiredTab: 'chat'
  },
  {
    step: 7,
    targetId: 'tour-chat-header',
    title: "Chat Toolbar",
    subtitle: "Export & clear",
    description: "Download or share the active conversation in one click.",
    badge: "Actions",
    icon: Sparkles,
    color: "from-emerald-500 to-teal-500",
    position: 'bottom',
    requiredTab: 'chat'
  },
  {
    step: 8,
    targetId: 'tour-composer',
    title: "Smart Composer",
    subtitle: "Type, speak, or attach",
    description: "Ask questions, attach files to transform, or type / for skills.",
    badge: "Create",
    icon: MessageSquare,
    color: "from-cyan-500 to-blue-600",
    position: 'top',
    requiredTab: 'chat'
  },
  {
    step: 9,
    targetId: 'tour-sidebar-footer',
    title: "Profile & Settings",
    subtitle: "English or Hindi",
    description: "Switch language, replay this tour, or sign out securely.",
    badge: "Profile",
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
  const cardWidth = Math.min(360, vw - 32);
  const cardHeight = 270;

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
        className="bg-zinc-950/95 backdrop-blur-xl border border-zinc-700/80 rounded-2xl p-5 shadow-2xl flex flex-col qv-pop-in"
      >
        {/* Top Step Counter & Close */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80 mb-3.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 font-bold bg-cyan-950/60 px-2.5 py-0.5 rounded-full border border-cyan-800/50">
            {walkthroughStep + 1} / {WALKTHROUGH_STEPS.length} • {current.badge}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tour"
            className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Step Body */}
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${current.color} flex items-center justify-center text-white shadow-md shrink-0`}>
            <StepIcon size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-white tracking-tight leading-snug">
              {current.title}
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
              {current.description}
            </p>
          </div>
          <AssistantMascot3D size="sm" mood="guide" theme={appTheme} className="shrink-0 hidden sm:block" />
        </div>

        {/* Step Dots Indicator */}
        <div className="flex items-center justify-center gap-1.5 my-4">
          {WALKTHROUGH_STEPS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setWalkthroughStep(i)}
              aria-label={`Go to step ${i + 1}`}
              className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                walkthroughStep === i
                  ? 'w-6 bg-cyan-400'
                  : 'w-1.5 bg-zinc-700 hover:bg-zinc-500'
              }`}
            />
          ))}
        </div>

        {/* Bottom Navigation Buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-zinc-800/80 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            {walkthroughStep > 0 && (
              <button
                type="button"
                onClick={() => setWalkthroughStep((p) => p - 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-semibold rounded-xl border border-zinc-700/80 transition-all cursor-pointer"
              >
                <ArrowLeft size={13} />
                <span>Back</span>
              </button>
            )}

            {walkthroughStep < WALKTHROUGH_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setWalkthroughStep((p) => p + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight size={13} />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer"
              >
                <span>Done</span>
                <Check size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
