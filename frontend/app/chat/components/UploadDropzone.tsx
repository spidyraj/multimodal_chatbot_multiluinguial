"use client";
import React from 'react';
import {
  FileUp, Loader2, CheckCircle2, UploadCloud, Download
} from 'lucide-react';

interface UploadDropzoneProps {
  activeTab: 'chat' | 'audio';
  isUploading: boolean;
  isDocsLoaded: boolean;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isAudioProcessing: boolean;
  audioSessionId: string | null;
  onAudioFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  audioSegments: { start: number; end: number; text: string }[];
  showTranscript: boolean;
  setShowTranscript: React.Dispatch<React.SetStateAction<boolean>>;
  onDownloadTranscription: (fmt: 'json' | 'doc') => void;
}

export default function UploadDropzone({
  activeTab,
  isUploading,
  isDocsLoaded,
  onFileSelect,
  isAudioProcessing,
  audioSessionId,
  onAudioFileSelect,
  audioSegments,
  showTranscript,
  setShowTranscript,
  onDownloadTranscription,
}: UploadDropzoneProps) {
  return (
    <div className="max-w-4xl mx-auto w-full">
      {/* DOCUMENT UPLOAD BLOCK */}
      {activeTab === 'chat' && (
        <label
          className={`flex flex-col items-center justify-center p-8 md:p-10 border border-dashed rounded-2xl cursor-pointer transition-all ${
            isUploading
              ? 'border-purple-500 bg-purple-500/10'
              : isDocsLoaded
              ? 'border-emerald-500/50 bg-emerald-500/5 hover:bg-emerald-500/10'
              : 'border-zinc-700/80 hover:border-purple-500/60 bg-gradient-to-b from-zinc-900/40 to-zinc-950/40 hover:bg-zinc-900/60 shadow-sm'
          }`}
        >
          {isUploading ? (
            <>
              <Loader2 className="animate-spin text-purple-400 mb-3" size={32} />
              <span className="text-purple-300 font-semibold text-center text-sm md:text-base">
                Indexing documents with neural vector embeddings...
              </span>
            </>
          ) : isDocsLoaded ? (
            <>
              <CheckCircle2 className="text-emerald-400 mb-3" size={32} />
              <span className="text-emerald-300 font-semibold text-sm md:text-base">
                ✅ Docs Loaded — Click to upload more
              </span>
            </>
          ) : (
            <>
              <FileUp className="text-zinc-500 mb-3" size={32} />
              <span className="text-zinc-200 font-semibold text-sm md:text-base">
                Click to upload documents
              </span>
              <span className="text-zinc-500 text-xs mt-1">
                PDF, Scanned PDF, DOCX, TXT, Images (Vector RAG + Free OCR)
              </span>
            </>
          )}
          <input
            type="file"
            accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg,.webp,.bmp,.tiff"
            className="hidden"
            multiple
            onChange={onFileSelect}
            disabled={isUploading}
          />
        </label>
      )}

      {/* AUDIO UPLOAD BLOCK */}
      {activeTab === 'audio' && (
        <div className="space-y-4">
          <label
            className={`flex flex-col items-center justify-center p-8 md:p-10 border border-dashed rounded-2xl cursor-pointer transition-all ${
              isAudioProcessing
                ? 'border-indigo-500 bg-indigo-500/10'
                : audioSessionId
                ? 'border-emerald-500/50 bg-emerald-500/5 hover:bg-emerald-500/10'
                : 'border-zinc-700/80 hover:border-indigo-500/60 bg-gradient-to-b from-zinc-900/40 to-zinc-950/40 hover:bg-zinc-900/60 shadow-sm'
            }`}
          >
            {isAudioProcessing ? (
              <>
                <Loader2 className="animate-spin text-indigo-400 mb-3" size={32} />
                <span className="text-indigo-300 font-semibold text-sm md:text-base">
                  Transcribing audio with Whisper AI...
                </span>
                <span className="text-zinc-500 text-xs mt-1">This may take 10–30 seconds</span>
              </>
            ) : audioSessionId ? (
              <>
                <CheckCircle2 className="text-emerald-400 mb-3" size={32} />
                <span className="text-emerald-300 font-semibold text-sm md:text-base">
                  ✅ Audio Loaded — Click to upload another
                </span>
              </>
            ) : (
              <>
                <UploadCloud className="text-zinc-500 mb-3" size={32} />
                <span className="text-zinc-200 font-semibold text-sm md:text-base">
                  Click to upload audio file
                </span>
                <span className="text-zinc-500 text-xs mt-1">
                  MP3, WAV, M4A, OGG, WEBM
                </span>
              </>
            )}
            <input
              type="file"
              accept=".mp3,.wav,.m4a,.ogg,.webm"
              className="hidden"
              onChange={onAudioFileSelect}
              disabled={isAudioProcessing}
            />
          </label>

          {/* Timestamp transcript accordion */}
          {audioSegments.length > 0 && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 overflow-hidden shadow-sm">
              <button
                onClick={() => setShowTranscript((p) => !p)}
                className="w-full flex items-center justify-between px-5 py-4 text-sm font-bold text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <span>📄 Transcript with Timestamps ({audioSegments.length} segments)</span>
                <span className="text-zinc-500 text-xs">{showTranscript ? '▲ Hide' : '▼ Show'}</span>
              </button>
              {showTranscript && (
                <div className="bg-zinc-900/60 border-t border-zinc-800">
                  <div className="flex items-center justify-end gap-3 px-5 py-2 border-b border-zinc-800/50 bg-black/20">
                    <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">
                      Download:
                    </span>
                    <button
                      onClick={() => onDownloadTranscription('json')}
                      className="flex items-center gap-1.5 text-[10px] font-bold text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      <Download size={12} /> JSON
                    </button>
                    <button
                      onClick={() => onDownloadTranscription('doc')}
                      className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
                    >
                      <Download size={12} /> DOC
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-zinc-800/50 custom-scrollbar">
                    {audioSegments.map((seg, i) => (
                      <div key={i} className="flex gap-3 px-5 py-3 hover:bg-zinc-800/30 transition-colors">
                        <span className="text-[11px] font-mono text-cyan-400 shrink-0 pt-0.5">
                          {String(Math.floor(seg.start / 60)).padStart(2, '0')}:
                          {String(Math.floor(seg.start % 60)).padStart(2, '0')}
                        </span>
                        <span className="text-sm text-zinc-300 leading-relaxed">{seg.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
