"use client";
import React, { useRef } from 'react';
import { Mic, Send, Loader2, Square, Wand2, PlusCircle, X, Paperclip, Eye, FileText } from 'lucide-react';
import { SkillItem, AttachedFileItem } from '../types/chat';

interface ChatComposerProps {
  input: string;
  setInput: (value: string) => void;
  onSendMessage: () => void;
  onStopGeneration?: () => void;
  queuedMessages?: string[];
  onRemoveQueued?: (index: number) => void;
  attachedFiles?: AttachedFileItem[];
  isUploadingAttachment?: boolean;
  onAttachFiles?: (files: FileList) => void;
  onRemoveAttachment?: (id: string) => void;
  onPreviewAttachment?: (file: AttachedFileItem) => void;
  isLoading: boolean;
  isListening: boolean;
  startListening: () => void;
  disabled?: boolean;
  placeholder?: string;
  skills?: SkillItem[];
}

export default function ChatComposer({
  input,
  setInput,
  onSendMessage,
  onStopGeneration,
  queuedMessages = [],
  onRemoveQueued,
  attachedFiles = [],
  isUploadingAttachment = false,
  onAttachFiles,
  onRemoveAttachment,
  onPreviewAttachment,
  isLoading,
  isListening,
  startListening,
  disabled = false,
  placeholder = "Ask anything...",
  skills = [],
}: ChatComposerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const slashMatch = input.match(/^\/([a-z0-9-]*)$/i);
  const matchingSkills = slashMatch
    ? skills.filter(
        (s) =>
          s.slug.toLowerCase().includes(slashMatch[1].toLowerCase()) ||
          s.name.toLowerCase().includes(slashMatch[1].toLowerCase())
      )
    : [];

  const applySkill = (slug: string) => {
    setInput(`/${slug} `);
  };

  return (
    <div id="tour-composer" className="p-3 md:p-6 shrink-0 relative">
      {/* Attached Files Bar */}
      {(attachedFiles.length > 0 || isUploadingAttachment) && (
        <div className="max-w-4xl mx-auto mb-2 flex flex-wrap items-center gap-2 px-2">
          {isUploadingAttachment && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-zinc-900 border border-cyan-500/40 text-xs text-cyan-300">
              <Loader2 size={12} className="animate-spin" />
              <span>Reading file in sandbox...</span>
            </span>
          )}
          {attachedFiles.map((file) => (
            <span
              key={file.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-zinc-900 border border-indigo-500/40 text-xs text-zinc-200 max-w-[260px]"
            >
              <FileText size={12} className="text-indigo-400 shrink-0" />
              <span className="truncate">{file.filename}</span>
              <span className="text-[10px] font-mono text-zinc-400 uppercase shrink-0">
                {file.canRead ? 'read' : 'preview'}
              </span>
              {onPreviewAttachment && (
                <button
                  type="button"
                  onClick={() => onPreviewAttachment(file)}
                  className="text-cyan-400 hover:text-cyan-300 cursor-pointer"
                  title="Preview file"
                >
                  <Eye size={12} />
                </button>
              )}
              {onRemoveAttachment && (
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(file.id)}
                  className="text-zinc-400 hover:text-rose-400 cursor-pointer"
                  title="Remove attachment"
                >
                  <X size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Queued Messages Bar */}
      {queuedMessages.length > 0 && (
        <div className="max-w-4xl mx-auto mb-2 flex flex-wrap items-center gap-2 px-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-amber-300 font-semibold">
            Queued ({queuedMessages.length}):
          </span>
          {queuedMessages.map((q, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-zinc-900 border border-amber-500/40 text-xs text-zinc-200 max-w-[260px]"
            >
              <span className="truncate">{q}</span>
              {onRemoveQueued && (
                <button
                  type="button"
                  onClick={() => onRemoveQueued(idx)}
                  className="text-zinc-400 hover:text-rose-400 cursor-pointer"
                  title="Remove from queue"
                >
                  <X size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Slash Command Skills Popover */}
      {matchingSkills.length > 0 && (
        <div className="max-w-4xl mx-auto mb-2 bg-zinc-950/95 border border-zinc-700/80 rounded-2xl shadow-2xl p-2 space-y-1 animate-in fade-in duration-150">
          <div className="px-3 py-1 text-[11px] font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Wand2 size={12} className="text-indigo-400" />
            <span>Skills — click or press Tab to insert</span>
          </div>
          <div className="max-h-52 overflow-y-auto space-y-1 custom-scrollbar">
            {matchingSkills.map((sk) => (
              <button
                key={sk.id}
                type="button"
                onClick={() => applySkill(sk.slug)}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-zinc-800/90 flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-cyan-300">/{sk.slug}</span>
                    <span className="text-xs font-semibold text-white">{sk.name}</span>
                  </div>
                  <p className="text-xs text-zinc-400 truncate">{sk.description}</p>
                </div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-zinc-400 shrink-0">
                  {sk.isDefault ? 'Default' : 'Custom'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto flex items-center gap-2 md:gap-3 glass p-2 md:p-3 rounded-2xl md:rounded-[3rem] border border-zinc-800/80 shadow-2xl">
        {/* Hidden Universal File Input */}
        {onAttachFiles && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="*/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onAttachFiles(e.target.files);
                }
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || isUploadingAttachment}
              title="Attach any file (PDF, PPTX, Excel, DOCX, Code, Images, etc.)"
              className="p-3 md:p-4 rounded-xl md:rounded-full bg-zinc-900/80 text-zinc-400 hover:text-cyan-400 hover:bg-zinc-800 transition-all shrink-0 cursor-pointer disabled:opacity-40"
            >
              {isUploadingAttachment ? (
                <Loader2 size={18} className="animate-spin md:w-5 md:h-5" />
              ) : (
                <Paperclip size={18} className="md:w-5 md:h-5" />
              )}
            </button>
          </>
        )}

        {/* Voice Dictation Button */}
        <button
          onClick={startListening}
          title={isListening ? "Listening... click to stop" : "Speak to Query Vault"}
          className={`p-3 md:p-4 rounded-xl md:rounded-full transition-all shrink-0 cursor-pointer ${
            isListening
              ? 'bg-rose-500 text-white animate-pulse'
              : 'bg-zinc-900/80 text-zinc-400 hover:text-purple-400 hover:bg-zinc-800'
          }`}
        >
          {isListening ? <Square size={18} fill="white" /> : <Mic size={18} className="md:w-5 md:h-5" />}
        </button>

        {/* Text Input */}
        <input
          type="text"
          placeholder={isLoading ? "Type next message to queue it..." : placeholder}
          className="flex-1 bg-transparent px-2 py-1.5 md:p-3 outline-none text-zinc-100 placeholder-zinc-500 text-sm md:text-base font-normal min-w-0"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Tab' && matchingSkills.length > 0) {
              e.preventDefault();
              applySkill(matchingSkills[0].slug);
              return;
            }
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              onSendMessage();
            }
          }}
          disabled={disabled}
        />

        {/* Stop Active Generation Button */}
        {isLoading && onStopGeneration && (
          <button
            type="button"
            onClick={onStopGeneration}
            title="Stop current generation"
            className="p-3 md:p-4 rounded-xl md:rounded-full bg-rose-600/90 hover:bg-rose-500 text-white transition-all active:scale-95 shrink-0 cursor-pointer"
          >
            <Square size={16} fill="white" />
          </button>
        )}

        {/* Send / Queue Button */}
        <button
          onClick={onSendMessage}
          disabled={disabled || (!input.trim() && attachedFiles.length === 0)}
          title={isLoading ? "Queue message (Enter)" : "Send message (Enter)"}
          className="p-3 md:p-4 bg-gradient-to-tr from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-xl md:rounded-full shadow-2xl disabled:opacity-40 transition-all font-bold active:scale-95 shrink-0 cursor-pointer text-white"
        >
          {isLoading ? (
            input.trim() ? <PlusCircle size={18} className="md:w-5 md:h-5" /> : <Loader2 className="animate-spin" size={18} />
          ) : (
            <Send size={18} className="md:w-5 md:h-5" />
          )}
        </button>
      </div>
    </div>
  );
}
