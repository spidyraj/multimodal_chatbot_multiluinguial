"use client";
import React from 'react';
import { Mic, Send, Loader2, Square } from 'lucide-react';

interface ChatComposerProps {
  input: string;
  setInput: (value: string) => void;
  onSendMessage: () => void;
  isLoading: boolean;
  isListening: boolean;
  startListening: () => void;
  disabled?: boolean;
  placeholder?: string;
}

export default function ChatComposer({
  input,
  setInput,
  onSendMessage,
  isLoading,
  isListening,
  startListening,
  disabled = false,
  placeholder = "Ask anything about your documents...",
}: ChatComposerProps) {
  return (
    <div id="tour-composer" className="p-3 md:p-6 shrink-0">
      <div className="max-w-4xl mx-auto flex items-center gap-2 md:gap-3 glass p-2 md:p-3 rounded-2xl md:rounded-[3rem] border border-zinc-800/80 shadow-2xl">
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
          placeholder={placeholder}
          className="flex-1 bg-transparent px-2 py-1.5 md:p-3 outline-none text-zinc-100 placeholder-zinc-500 text-sm md:text-base font-normal min-w-0"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              onSendMessage();
            }
          }}
          disabled={disabled}
        />

        {/* Send Button */}
        <button
          onClick={onSendMessage}
          disabled={disabled || isLoading || !input.trim()}
          title="Send message (Enter)"
          className="p-3 md:p-4 bg-gradient-to-tr from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-xl md:rounded-full shadow-2xl disabled:opacity-40 transition-all font-bold active:scale-95 shrink-0 cursor-pointer text-white"
        >
          {isLoading ? (
            <Loader2 className="animate-spin" size={18} />
          ) : (
            <Send size={18} className="md:w-5 md:h-5" />
          )}
        </button>
      </div>
    </div>
  );
}
