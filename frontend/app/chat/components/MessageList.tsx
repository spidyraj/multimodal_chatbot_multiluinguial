"use client";
import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { Copy, Share2, MessageCircle, Mail, Sparkles, Code2, Loader2, Download, ThumbsUp, ThumbsDown, RotateCcw, Pencil, Check, X, ChevronUp, ChevronDown, Paperclip, Eye } from 'lucide-react';

import { Message, AppTheme, AttachedFileItem } from '../types/chat';
import VoxelMotionEffect from './VoxelMotionEffect';
import AssistantMascot3D from './AssistantMascot3D';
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
                window.open(`https://wa.me/?text=${encodeURIComponent(content.slice(0, 1500))}`, '_blank', 'noopener,noreferrer');
                setOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 text-[11px] text-emerald-400 hover:bg-zinc-800 flex items-center gap-2 font-semibold transition-all cursor-pointer"
            >
              <MessageCircle size={12} /> WhatsApp
            </button>
            <button
              onClick={() => {
                window.open(`https://mail.google.com/mail/?view=cm&su=${encodeURIComponent('AI Response')}&body=${encodeURIComponent(content.slice(0, 3000))}`, '_blank', 'noopener,noreferrer');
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
  const match = content.match(/<<<CANVAS:([\s\S]*?)>>>([\s\S]*?)<<<END_CANVAS>>>/);
  if (!match) return null;
  const attrs = match[1];
  const typeMatch = attrs.match(/type="([^"]+)"/);
  const titleMatch = attrs.match(/title="([^"]+)"/);
  const langMatch = attrs.match(/language="([^"]+)"/);
  const urlMatch = attrs.match(/download_url="([^"]+)"/);
  const fallbackUrl = content.match(/(\/static\/generated\/[^\s)"']+)/)?.[1];
  return {
    type: (typeMatch?.[1] as CanvasArtifact['type']) || 'code',
    title: titleMatch?.[1] || 'Canvas Artifact',
    language: langMatch?.[1] || 'python',
    downloadUrl: urlMatch?.[1] || fallbackUrl,
    content: match[2]?.trim() || '',
  };
}

function normalizeMathDelimiters(md: string): string {
  return md
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => `\n$$\n${expr.trim()}\n$$\n`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, expr) => `$${expr.trim()}$`);
}

function renderFormattedText(text: string) {
  const thinkMatches = Array.from(text.matchAll(/<think>([\s\S]*?)<\/think>/gi))
    .map((m) => m[1].trim())
    .filter(Boolean);

  // Hide raw canvas blocks, <think> tags, and redundant horizontal rules / excess blank lines
  const cleanedText = normalizeMathDelimiters(
    text
      .replace(/<<<CANVAS:[\s\S]*?<<<END_CANVAS>>>/g, '')
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/^\s*[-*_]{3,}\s*$/gm, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  );

  return (
    <div className="space-y-2.5">
      {thinkMatches.length > 0 && (
        <details className="rounded-xl border border-zinc-700/70 bg-zinc-900/60 px-3.5 py-2 text-xs text-zinc-300">
          <summary className="cursor-pointer font-semibold text-cyan-300 select-none">
            Thinking steps
          </summary>
          <div className="mt-2 whitespace-pre-wrap text-zinc-400 leading-relaxed border-t border-zinc-800 pt-2">
            {thinkMatches.join('\n\n')}
          </div>
        </details>
      )}
      <div className="prose-claude text-[15px] leading-relaxed">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
          components={{
            a: ({ href, children }) => (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-400 hover:text-sky-300 underline underline-offset-2 break-all"
              >
                {children}
              </a>
            ),
          }}
        >
          {cleanedText}
        </ReactMarkdown>
      </div>
    </div>
  );
}

interface MessageListProps {
  messages: Message[];
  cleanApiUrl: () => string;
  chatAreaRef: React.RefObject<HTMLDivElement>;
  scrollRef: React.RefObject<HTMLDivElement>;
  appTheme?: AppTheme;
  isLoading?: boolean;
  onOpenCanvas?: (artifact: CanvasArtifact) => void;
  onResumeAction?: (threadId: string, approved: boolean, customInstruction?: string) => void;
  onRetryMessage?: (question: string) => void;
  onEditQuestion?: (newQuestion: string) => void;
  onFeedback?: (msgIdx: number, vote: 'up' | 'down') => void;
  onPreviewAttachment?: (file: AttachedFileItem) => void;
  children?: React.ReactNode;
}

export default function MessageList({
  messages,
  cleanApiUrl,
  chatAreaRef,
  scrollRef,
  appTheme = 'default',
  isLoading = false,
  onOpenCanvas,
  onResumeAction,
  onRetryMessage,
  onEditQuestion,
  onFeedback,
  onPreviewAttachment,
  children,
}: MessageListProps) {
  const [customNotes, setCustomNotes] = useState<Record<string, string>>({});
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string[]>>({});
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [copiedUserIdx, setCopiedUserIdx] = useState<number | null>(null);
  const [activeBotNavIdx, setActiveBotNavIdx] = useState(0);

  const botIndices = messages
    .map((m, i) => (m.role === 'bot' ? i : -1))
    .filter((i) => i !== -1);

  const jumpToBotResponse = (pos: number) => {
    if (botIndices.length === 0) return;
    const clamped = Math.max(0, Math.min(pos, botIndices.length - 1));
    setActiveBotNavIdx(clamped);
    const targetIdx = botIndices[clamped];
    const el = chatAreaRef.current?.querySelector(`[data-bot-idx="${targetIdx}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return (
    <div
      ref={chatAreaRef}
      className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 md:space-y-8 scroll-smooth pb-36 relative custom-scrollbar"
    >
      {/* Dynamic Animated Minecraft/Roblox Voxel Motion Effect */}
      <VoxelMotionEffect theme={appTheme} />

      {/* Floating scroll to top / bottom & response navigator buttons */}
      <div className="fixed right-6 md:right-8 bottom-32 md:bottom-36 flex flex-col items-center gap-2 z-30">
        {botIndices.length > 0 && (
          <div className="flex flex-col items-center gap-1 bg-zinc-900/90 border border-zinc-700 rounded-2xl p-1 shadow-xl">
            <button
              onClick={() => jumpToBotResponse(activeBotNavIdx - 1)}
              disabled={activeBotNavIdx <= 0}
              title="Previous response"
              className="w-7 h-7 rounded-full text-zinc-400 hover:text-white disabled:opacity-30 transition-all flex items-center justify-center cursor-pointer"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-medium text-zinc-400 tabular-nums px-1">
              {Math.min(activeBotNavIdx + 1, botIndices.length)}/{botIndices.length}
            </span>
            <button
              onClick={() => jumpToBotResponse(activeBotNavIdx + 1)}
              disabled={activeBotNavIdx >= botIndices.length - 1}
              title="Next response"
              className="w-7 h-7 rounded-full text-zinc-400 hover:text-white disabled:opacity-30 transition-all flex items-center justify-center cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        )}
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

      {/* Empty State 3D Assistant Mascot + Interactive Feature Starters */}
      {messages.length === 0 && (
        <div className="max-w-3xl mx-auto mt-4 mb-4 flex flex-col items-center text-center px-4 sm:px-6 py-7 glass-card rounded-3xl qv-tab-enter relative z-10 space-y-6">
          <div className="flex flex-col items-center">
            <AssistantMascot3D size="lg" mood="wave" theme={appTheme} />
            <h3 className="mt-3 text-xl font-bold text-white tracking-tight">
              Hi, I&apos;m Vault — What shall we build today?
            </h3>
            <p className="mt-1.5 text-sm text-zinc-400 max-w-lg leading-relaxed">
              Ask anything, attach files to transform or summarize, or pick a quick starter below to jump straight in.
            </p>
          </div>

          <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-left">
            {[
              {
                title: 'PDF Briefing',
                desc: 'Create a styled report with tables',
                accent: 'hover:border-rose-500/50 text-rose-300',
                prompt: 'Create a concise 1-page PDF briefing on renewable energy trends with a comparison table',
              },
              {
                title: 'Excel Workbook',
                desc: 'Generate structured spreadsheets',
                accent: 'hover:border-emerald-500/50 text-emerald-300',
                prompt: 'Create an Excel spreadsheet comparing major cloud providers across compute, storage, and pricing',
              },
              {
                title: 'PowerPoint Deck',
                desc: 'Themed presentation slides',
                accent: 'hover:border-orange-500/50 text-orange-300',
                prompt: 'Create a 5-slide presentation on designing scalable AI applications',
              },
              {
                title: 'Web Search',
                desc: 'Latest news with cited links',
                accent: 'hover:border-cyan-500/50 text-cyan-300',
                prompt: 'Search the latest developments in multimodal AI assistants and cite sources',
              },
              {
                title: 'Python Sandbox',
                desc: 'Run & verify code safely',
                accent: 'hover:border-indigo-500/50 text-indigo-300',
                prompt: 'Run Python code to generate the first 15 Fibonacci numbers and calculate their sum',
              },
              {
                title: 'File Utilities',
                desc: 'Merge, split, OCR & compress PDFs',
                accent: 'hover:border-purple-500/50 text-purple-300',
                prompt: 'Explain what I can do with PDFs and images in the Utility Suite and via chat attachments',
              },
            ].map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => onEditQuestion?.(item.prompt)}
                className={`group p-3.5 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 hover:bg-zinc-900/90 transition-all duration-200 hover:-translate-y-0.5 text-left cursor-pointer ${item.accent}`}
              >
                <div className="text-xs font-bold">{item.title}</div>
                <div className="text-[11px] text-zinc-400 mt-0.5 group-hover:text-zinc-300 transition-colors">
                  {item.desc}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chat Messages */}
      {messages.map((msg, idx) => {
        const artifact = msg.role === 'bot' ? parseCanvasArtifact(msg.content) : null;

        return (
          <div
            key={msg.id || idx}
            data-bot-idx={msg.role === 'bot' ? idx : undefined}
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

                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {msg.attachments.map((att) => (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() => onPreviewAttachment?.(att)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/30 hover:bg-black/50 border border-white/15 text-xs text-indigo-100 transition-colors cursor-pointer"
                        title="Click to preview attached file"
                      >
                        <Paperclip className="w-3 h-3 text-cyan-300" />
                        <span className="max-w-[180px] truncate">{att.filename}</span>
                        <Eye className="w-3 h-3 text-cyan-300" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Claude-style Human Review & Approval Card */}
                {msg.pendingAction && !msg.pendingAction.resolved && onResumeAction && (
                  <div className="mt-4 rounded-2xl border border-indigo-500/35 bg-zinc-900/90 p-4 space-y-3.5 shadow-xl">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 border border-indigo-400/40 text-[10px] font-mono uppercase tracking-wider text-indigo-300 font-bold">
                          Review
                        </span>
                        <span className="text-xs sm:text-sm font-semibold text-white">
                          {msg.pendingAction.title}
                        </span>
                        <span className="text-[11px] font-medium text-indigo-300/90">
                          • {msg.pendingAction.action.includes('_') ? 'Ready' : msg.pendingAction.action}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onResumeAction(msg.pendingAction!.threadId, true)}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all cursor-pointer shrink-0"
                      >
                        ⚡ Okay, Use Default
                      </button>
                    </div>

                    {msg.pendingAction.suggestedOptions.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-medium text-zinc-400">
                          Tick or untick options to include:
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {msg.pendingAction.suggestedOptions.map((opt) => {
                            const tid = msg.pendingAction!.threadId;
                            const activeList = selectedOptions[tid] || [];
                            const isPicked = activeList.includes(opt);
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  setSelectedOptions((prev) => ({
                                    ...prev,
                                    [tid]: isPicked ? activeList.filter((x) => x !== opt) : [...activeList, opt],
                                  }));
                                }}
                                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${
                                  isPicked
                                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200'
                                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                    isPicked
                                      ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                      : 'border-zinc-600 bg-zinc-900'
                                  }`}
                                >
                                  {isPicked && <Check className="w-3 h-3 stroke-[3]" />}
                                </span>
                                <span className="truncate">{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <input
                      type="text"
                      value={customNotes[msg.pendingAction.threadId] || ''}
                      onChange={(e) => {
                        const tid = msg.pendingAction!.threadId;
                        setCustomNotes((prev) => ({ ...prev, [tid]: e.target.value }));
                      }}
                      placeholder="Add a comment or custom instruction (optional)..."
                      className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs sm:text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-500"
                    />

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onResumeAction(msg.pendingAction!.threadId, false)}
                        className="flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-all cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> No, Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const tid = msg.pendingAction!.threadId;
                          const combined = [
                            ...(selectedOptions[tid] || []),
                            (customNotes[tid] || '').trim(),
                          ]
                            .filter(Boolean)
                            .join('; ');
                          onResumeAction(tid, true, combined || undefined);
                        }}
                        className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Yes, Proceed
                      </button>
                    </div>
                  </div>
                )}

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

                    <div className="flex items-center gap-2 shrink-0">
                      {artifact.downloadUrl && (
                        <button
                          type="button"
                          onClick={async () => {
                            const fullUrl = `${cleanApiUrl()}${artifact.downloadUrl}`;
                            try {
                              const res = await fetch(fullUrl);
                              if (res.ok) {
                                const blob = await res.blob();
                                const blobUrl = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = blobUrl;
                                a.download = artifact.downloadUrl?.split('/').pop() || `${artifact.title}.${artifact.type}`;
                                document.body.appendChild(a);
                                a.click();
                                a.remove();
                                URL.revokeObjectURL(blobUrl);
                                return;
                              }
                            } catch {
                              /* fallback */
                            }
                            window.open(fullUrl, '_blank', 'noopener,noreferrer');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download size={13} className="text-emerald-400" />
                          <span>
                            {artifact.type === 'pdf'
                              ? 'Download PDF'
                              : artifact.type === 'excel'
                              ? 'Download Excel'
                              : artifact.type === 'docx'
                              ? 'Download DOCX'
                              : artifact.type === 'pptx'
                              ? 'Download PPTX'
                              : 'Download'}
                          </span>
                        </button>
                      )}
                      <button
                        onClick={() => onOpenCanvas?.(artifact)}
                        className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white text-xs font-extrabold transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-1.5 shrink-0"
                      >
                        <Code2 size={13} />
                        <span>{artifact.type === 'code' ? 'Open Canvas' : 'Preview'}</span>
                      </button>
                    </div>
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

            {msg.role === 'user' && (
              <div className="flex flex-col items-start gap-1.5 pl-2 mt-1 w-full max-w-[85%] md:max-w-[80%]">
                {editingIdx === idx ? (
                  <div className="w-full flex flex-col gap-2 bg-zinc-900/90 border border-indigo-500/40 rounded-xl p-2.5 shadow-lg">
                    <textarea
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      rows={2}
                      className="w-full bg-zinc-950/80 border border-zinc-800 rounded-lg p-2 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500 resize-none"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => {
                          setEditingIdx(null);
                          setEditDraft('');
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                      >
                        <X className="w-3 h-3" /> Cancel
                      </button>
                      <button
                        onClick={() => {
                          const trimmed = editDraft.trim();
                          if (trimmed && onEditQuestion) {
                            onEditQuestion(trimmed);
                          }
                          setEditingIdx(null);
                          setEditDraft('');
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer"
                      >
                        <Check className="w-3 h-3" /> Ask Again
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-xs text-zinc-500 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(msg.content);
                        setCopiedUserIdx(idx);
                        setTimeout(() => setCopiedUserIdx(null), 2000);
                      }}
                      title="Copy question"
                      className="flex items-center gap-1 px-2 py-1 rounded-md hover:bg-zinc-800/80 hover:text-zinc-200 transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedUserIdx === idx ? 'Copied' : 'Copy'}</span>
                    </button>
                    {onEditQuestion && (
                      <button
                        onClick={() => {
                          setEditingIdx(idx);
                          setEditDraft(msg.content);
                        }}
                        title="Edit & ask again"
                        className="flex items-center gap-1 px-2 py-1 rounded-md hover:bg-zinc-800/80 hover:text-zinc-200 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {msg.role === 'bot' && (
              <div
                className={`flex items-center gap-1 text-xs text-zinc-500 pr-2 mt-1 transition-opacity ${
                  msg.stopped || msg.feedback ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
              >
                <BubbleShareMenu content={msg.content} />
                {onFeedback && (
                  <>
                    <button
                      onClick={() => onFeedback(idx, 'up')}
                      title="Helpful"
                      className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                        msg.feedback === 'up'
                          ? 'text-emerald-400 bg-emerald-500/15'
                          : 'hover:bg-zinc-800/80 hover:text-zinc-200'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onFeedback(idx, 'down')}
                      title="Not helpful"
                      className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                        msg.feedback === 'down'
                          ? 'text-rose-400 bg-rose-500/15'
                          : 'hover:bg-zinc-800/80 hover:text-zinc-200'
                      }`}
                    >
                      <ThumbsDown className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                {onRetryMessage && (msg.questionForRetry || (idx > 0 && messages[idx - 1]?.role === 'user')) && (
                  <button
                    onClick={() =>
                      onRetryMessage(msg.questionForRetry || messages[idx - 1].content)
                    }
                    title="Retry this question"
                    className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                      msg.stopped
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 font-medium'
                        : 'hover:bg-zinc-800/80 hover:text-zinc-200'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Minimal Thinking Indicator (Left-aligned) */}
      {isLoading && (
        <div className="flex flex-col max-w-4xl mx-auto w-full items-start animate-in fade-in duration-200">
          <div className="neon-orbit-wrap shadow-lg neon-orbit-bot rounded-bl-none">
            <div className="neon-orbit-inner-bot px-4 py-3 rounded-bl-none flex items-center gap-2 text-sm text-zinc-300">
              <Loader2 size={15} className="animate-spin text-sky-400" />
              <span>Thinking...</span>
            </div>
          </div>
        </div>
      )}

      <div ref={scrollRef} />
    </div>
  );
}

