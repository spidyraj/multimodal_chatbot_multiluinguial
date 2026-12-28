"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight, Sparkles, FileText, Wrench, Headphones, FolderKanban,
  ShieldCheck, Presentation, Table, Code2, Globe, Lock, Layers, ScanText,
  CheckCircle2, MessageSquare
} from 'lucide-react';
import CyberVaultLogo from './chat/components/CyberVaultLogo';

const FEATURES = [
  {
    icon: <Sparkles size={22} />,
    accent: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/30',
    title: 'Artifacts Studio',
    desc: 'Generate and preview Word docs, Excel sheets, PowerPoint decks with 5 selectable themes, PDFs, charts, and runnable code side by side.',
    tag: 'Live Canvas',
  },
  {
    icon: <Wrench size={22} />,
    accent: 'text-rose-400 bg-rose-500/15 border-rose-500/30',
    title: '7-App Utility Suite',
    desc: 'Merge, split, compress, protect, redact, OCR-scan, resize images, convert Office files, and manage ZIP archives — in dedicated workspaces or straight from chat.',
    tag: '30+ Tools',
  },
  {
    icon: <Globe size={22} />,
    accent: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/30',
    title: 'Grounded Chat & Web Search',
    desc: 'Multilingual English & Hindi conversations with cited web answers, custom /slash skills, message queueing, stop & retry, and strict document RAG.',
    tag: 'Multimodal',
  },
  {
    icon: <Headphones size={22} />,
    accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
    title: 'Audio Intelligence',
    desc: 'Upload MP3, WAV, M4A, or OGG recordings for accurate transcription, concise summaries, and timestamp-aware Q&A with spoken replies.',
    tag: 'Voice AI',
  },
  {
    icon: <FolderKanban size={22} />,
    accent: 'text-purple-400 bg-purple-500/15 border-purple-500/30',
    title: 'Isolated Project Workspaces',
    desc: 'Group files, custom instructions, and conversations inside dedicated projects with isolated knowledge retrieval and 36 visual icons.',
    tag: 'Workspaces',
  },
  {
    icon: <ShieldCheck size={22} />,
    accent: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
    title: 'Built-In Safety Guardrails',
    desc: 'Prompt-injection defense, automatic PII masking, output secret scrubbing, isolated code execution, and soft-delete data protection.',
    tag: 'Security',
  },
];

const SUITE_PILLS = [
  { icon: <Layers size={14} />, label: 'Merge & Split PDF' },
  { icon: <ScanText size={14} />, label: 'Built-In Free OCR' },
  { icon: <Table size={14} />, label: 'Excel Workbooks' },
  { icon: <Presentation size={14} />, label: 'Themed Slide Decks' },
  { icon: <FileText size={14} />, label: 'Word & PDF Reports' },
  { icon: <Code2 size={14} />, label: 'Sandboxed Code Runner' },
  { icon: <Lock size={14} />, label: 'Protect & Redact PDF' },
  { icon: <Globe size={14} />, label: 'Cited Web Search' },
  { icon: <Sparkles size={14} />, label: 'Artifacts Studio' },
];

const PREVIEW_MODES = [
  {
    id: 'chat',
    label: 'Auto AI Chat',
    icon: <MessageSquare size={14} />,
    prompt: 'Create a 5-slide deck on AI architecture and summarize key metrics.',
    reply: 'Generated presentation deck with 5 slides & executive highlights — ready in Artifacts Studio.',
    badge: 'Auto Mode • Instant Execution',
    accent: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/10',
  },
  {
    id: 'artifacts',
    label: 'Artifacts Studio',
    icon: <Sparkles size={14} />,
    prompt: 'Q4 Revenue Comparison.xlsx — Ocean Blue / Emerald / Slate Dark',
    reply: 'Live themed preview ready: Excel sheets, Word pages, PDFs, code sandbox, and 5 slide themes.',
    badge: 'Live Preview • 1-Click Download',
    accent: 'text-indigo-300 border-indigo-500/40 bg-indigo-500/10',
  },
  {
    id: 'utility',
    label: '7-App Utility Suite',
    icon: <Wrench size={14} />,
    prompt: 'merge_report_a.pdf + appendix_b.pdf → combined_final.pdf',
    reply: 'Processed seamlessly in a split-pane studio with live progress streaming and drag-and-drop reorder.',
    badge: '30+ Tools • Real-Time Progress',
    accent: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
  },
] as const;

export default function Home() {
  const [hasSession, setHasSession] = useState(false);
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);

  useEffect(() => {
    try {
      setHasSession(Boolean(localStorage.getItem('token')));
    } catch {
      setHasSession(false);
    }
  }, []);

  // Auto-cycle live preview showcase smoothly
  useEffect(() => {
    const timer = window.setInterval(() => {
      setActivePreviewIdx((prev) => (prev + 1) % PREVIEW_MODES.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, []);

  const currentPreview = PREVIEW_MODES[activePreviewIdx];

  return (
    <div className="min-h-screen bg-[#05070f] text-zinc-100 overflow-x-hidden relative">
      {/* Moving Ambient Nebula Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute -top-32 left-1/4 w-[520px] h-[520px] rounded-full opacity-25 blur-3xl qv-drift-1"
          style={{ background: 'radial-gradient(circle, #22d3ee 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-1/3 right-1/4 w-[480px] h-[480px] rounded-full opacity-20 blur-3xl qv-drift-2"
          style={{ background: 'radial-gradient(circle, #818cf8 0%, transparent 70%)' }}
        />
        <div
          className="absolute bottom-0 left-1/3 w-[440px] h-[440px] rounded-full opacity-15 blur-3xl qv-drift-1"
          style={{ background: 'radial-gradient(circle, #c084fc 0%, transparent 70%)' }}
        />
      </div>

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/70 bg-[#05070f]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 md:px-8 h-20 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3.5">
            <CyberVaultLogo />
            <div>
              <div className="text-lg font-extrabold tracking-tight text-white leading-none">
                Query Vault <span className="text-cyan-400 font-mono text-sm">2.0</span>
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5 hidden sm:block">
                Multimodal AI &amp; Artifact Studio
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-zinc-400 font-medium">
            <a href="#preview" className="hover:text-white transition-colors">Preview</a>
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <Link href="/register" className="hover:text-white transition-colors">Create Account</Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href={hasSession ? '/chat' : '/login'}
              className="px-4 py-2 rounded-xl border border-zinc-700/80 bg-zinc-900/70 hover:bg-zinc-800 text-sm font-semibold text-zinc-200 hover:text-white transition-all duration-200"
            >
              {hasSession ? 'Open App' : 'Sign In'}
            </Link>
            <Link
              href={hasSession ? '/chat' : '/login'}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-sm font-bold shadow-lg shadow-indigo-600/20 transition-all duration-200"
            >
              <span>{hasSession ? 'Launch Workspace' : 'Get Started'}</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-5 md:px-8 pt-14 pb-10 md:pt-20 md:pb-12 text-center qv-tab-enter">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-6">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Multimodal Chat • Artifacts Studio • 7-App Utility Suite</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.08] max-w-4xl mx-auto">
            <span className="text-white">Think, Create &amp; Transform</span>{' '}
            <span className="bg-gradient-to-r from-cyan-300 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
              All in One AI Workspace
            </span>
          </h1>

          <p className="mt-5 text-base md:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Chat with documents and audio, generate themed Word, Excel, PowerPoint, and PDF artifacts,
            run code safely, and edit files with 30+ built-in utilities — automatically and securely.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href={hasSession ? '/chat' : '/login'}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold text-sm md:text-base shadow-xl shadow-indigo-600/25 transition-all duration-200 hover:-translate-y-0.5"
            >
              <span>{hasSession ? 'Enter Workspace' : 'Launch Query Vault'}</span>
              <ArrowRight size={17} />
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 hover:text-white font-semibold text-sm md:text-base transition-all duration-200"
            >
              <span>Create Free Account</span>
            </Link>
          </div>

          {/* Animated Floating Live Workspace Preview */}
          <div id="preview" className="mt-12 max-w-3xl mx-auto qv-float-slow">
            <div className="rounded-3xl border border-zinc-700/70 bg-zinc-950/90 backdrop-blur-2xl shadow-[0_25px_80px_-20px_rgba(34,211,238,0.22)] overflow-hidden text-left">
              {/* Window Top Bar */}
              <div className="px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/70 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <div className="flex items-center gap-1">
                  {PREVIEW_MODES.map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setActivePreviewIdx(idx)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-semibold transition-all duration-200 cursor-pointer ${
                        activePreviewIdx === idx
                          ? 'bg-indigo-600/30 text-white border border-indigo-400/50'
                          : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                      }`}
                    >
                      {m.icon}
                      <span>{m.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Animated Cycling Preview Content */}
              <div key={currentPreview.id} className="p-5 sm:p-6 space-y-4 qv-tab-enter">
                <div className="flex justify-end">
                  <div className="max-w-md rounded-2xl rounded-tr-sm bg-indigo-600/20 border border-indigo-500/30 px-4 py-2.5 text-xs sm:text-sm text-indigo-100">
                    {currentPreview.prompt}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shrink-0 mt-0.5">
                    <Sparkles size={15} />
                  </div>
                  <div className="flex-1 rounded-2xl rounded-tl-sm bg-zinc-900/90 border border-zinc-800 px-4 py-3 space-y-2">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-400">
                      <CheckCircle2 size={13} />
                      <span>Completed automatically</span>
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                      {currentPreview.reply}
                    </p>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg border text-[10px] font-mono ${currentPreview.accent}`}>
                      {currentPreview.badge}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Infinite Moving Capabilities Marquee */}
        <section className="py-6 border-y border-zinc-800/60 bg-zinc-950/50 qv-marquee-wrap overflow-hidden">
          <div className="qv-marquee-track gap-3">
            {[...SUITE_PILLS, ...SUITE_PILLS].map((pill, idx) => (
              <span
                key={`${pill.label}-${idx}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900/80 border border-zinc-800 text-xs font-medium text-zinc-300 whitespace-nowrap shrink-0"
              >
                <span className="text-cyan-400">{pill.icon}</span>
                <span>{pill.label}</span>
              </span>
            ))}
          </div>
        </section>

        {/* Feature Grid */}
        <section id="features" className="max-w-6xl mx-auto px-5 md:px-8 py-12 md:py-16">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              Everything you need, built right in
            </h2>
            <p className="text-sm md:text-base text-zinc-400 mt-2">
              Switch effortlessly between auto AI chat, live artifact editing, voice Q&amp;A, and dedicated file utilities.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f, idx) => (
              <div
                key={f.title}
                style={{ animationDelay: `${idx * 60}ms` }}
                className="group rounded-3xl border border-zinc-800/80 bg-zinc-900/55 hover:bg-zinc-900/90 hover:border-indigo-500/50 p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl flex flex-col justify-between gap-4 qv-tab-enter"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${f.accent}`}>
                      {f.icon}
                    </div>
                    <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400">
                      {f.tag}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">{f.title}</h3>
                    <p className="text-sm text-zinc-400 mt-1.5 leading-relaxed">{f.desc}</p>
                  </div>
                </div>
                <Link
                  href={hasSession ? '/chat' : '/login'}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 group-hover:text-cyan-300 transition-colors pt-2 border-t border-zinc-800/60"
                >
                  <span>Try in Workspace</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA Card */}
        <section className="max-w-5xl mx-auto px-5 md:px-8 pt-4 pb-20">
          <div className="rounded-3xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950/60 via-zinc-900/80 to-cyan-950/40 p-8 md:p-12 text-center shadow-2xl">
            <h2 className="text-2xl md:text-3xl font-bold text-white">
              Ready to explore Query Vault 2.0?
            </h2>
            <p className="text-sm md:text-base text-zinc-300 mt-2.5 max-w-xl mx-auto">
              Sign in with your account or try the workspace immediately with one-click demo mode.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href={hasSession ? '/chat' : '/login'}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-white text-zinc-950 hover:bg-cyan-100 font-bold text-sm transition-all duration-200 shadow-lg"
              >
                <span>{hasSession ? 'Open My Chats' : 'Start Now'}</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-zinc-800/70 py-6 text-center text-xs text-zinc-500">
        Query Vault 2.0 • Engineered by Divyanshu Raj
      </footer>
    </div>
  );
}
