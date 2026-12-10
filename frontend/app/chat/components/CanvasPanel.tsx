"use client";
import React, { useState } from 'react';
import {
  X, Play, Copy, Check, Download, FileText, Code2,
  Table, Loader2, Terminal
} from 'lucide-react';

export interface CanvasArtifact {
  type: 'code' | 'document' | 'excel';
  title: string;
  language?: string;
  content: string;
}

interface CanvasPanelProps {
  isOpen: boolean;
  onClose: () => void;
  artifact: CanvasArtifact | null;
  token: string;
  cleanApiUrl: () => string;
}

export default function CanvasPanel({
  isOpen,
  onClose,
  artifact,
  token,
  cleanApiUrl,
}: CanvasPanelProps) {
  const [activeCode, setActiveCode] = useState<string>('');
  const [isRunning, setIsRunning] = useState(false);
  const [executionResult, setExecutionResult] = useState<{
    stdout: string;
    stderr: string;
    duration_ms: number;
    status: string;
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [copied, setCopied] = useState(false);

  // Sync active code when artifact changes
  React.useEffect(() => {
    if (artifact) {
      setActiveCode(artifact.content);
      setExecutionResult(null);
    }
  }, [artifact]);

  if (!isOpen || !artifact) return null;

  const authHeaders = (extra?: Record<string, string>) => ({
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    ...extra,
  });

  const handleCopy = () => {
    navigator.clipboard.writeText(activeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Run Code in Sandboxed Environment
  const handleRunCode = async () => {
    setIsRunning(true);
    setExecutionResult(null);
    try {
      const res = await fetch(`${cleanApiUrl()}/tools/execute`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          language: artifact.language || 'python',
          code: activeCode,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setExecutionResult(data);
      } else {
        const err = await res.json();
        setExecutionResult({
          stdout: '',
          stderr: err.detail || 'Execution failed on server.',
          duration_ms: 0,
          status: 'error',
        });
      }
    } catch (e: unknown) {
      setExecutionResult({
        stdout: '',
        stderr: e instanceof Error ? e.message : 'Network error reaching execution sandbox.',
        duration_ms: 0,
        status: 'network_error',
      });
    } finally {
      setIsRunning(false);
    }
  };

  // Export as PDF
  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const res = await fetch(`${cleanApiUrl()}/tools/generate/pdf`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          title: artifact.title,
          content: activeCode,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        window.open(`${cleanApiUrl()}${data.download_url}`, '_blank');
      } else {
        alert('Failed to generate PDF');
      }
    } catch {
      alert('Error reaching generation service');
    } finally {
      setIsExporting(false);
    }
  };

  // Export as Excel
  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      // Parse markdown table or lines into 2D array
      const lines = activeCode.split('\n').filter((l) => l.trim().length > 0);
      const rows: string[][] = [];
      for (const line of lines) {
        if (line.includes('|')) {
          const cells = line
            .split('|')
            .map((c) => c.trim())
            .filter((c, idx, arr) => idx !== 0 && idx !== arr.length - 1);
          if (cells.length > 0 && !cells.every((c) => c.startsWith('---') || c === '')) {
            rows.push(cells);
          }
        } else if (line.includes(',')) {
          rows.push(line.split(',').map((c) => c.trim()));
        } else {
          rows.push([line]);
        }
      }

      const res = await fetch(`${cleanApiUrl()}/tools/generate/excel`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          title: artifact.title,
          sheets_data: {
            [artifact.title.slice(0, 25) || 'Sheet1']: rows.length > 0 ? rows : [['Item', 'Value'], ['Sample', '100']],
          },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        window.open(`${cleanApiUrl()}${data.download_url}`, '_blank');
      } else {
        alert('Failed to generate Excel workbook');
      }
    } catch {
      alert('Error reaching Excel generation service');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <aside className="w-full md:w-[500px] lg:w-[600px] h-full border-l border-zinc-800 bg-zinc-950 flex flex-col z-40 shadow-2xl relative animate-in slide-in-from-right duration-300">
      {/* Top Header */}
      <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between gap-3 bg-zinc-900/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
            {artifact.type === 'code' ? (
              <Code2 size={17} />
            ) : artifact.type === 'excel' ? (
              <Table size={17} />
            ) : (
              <FileText size={17} />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white truncate">{artifact.title}</h3>
            <span className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
              Canvas Artifact • {artifact.type.toUpperCase()}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleCopy}
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer text-xs flex items-center gap-1"
            title="Copy content"
          >
            {copied ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
          </button>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Close Canvas"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="px-5 py-2.5 bg-black/40 border-b border-zinc-800/60 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {artifact.type === 'code' && (
            <button
              onClick={handleRunCode}
              disabled={isRunning}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold transition-all shadow-md active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isRunning ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} fill="white" />}
              <span>Run Code</span>
            </button>
          )}

          {/* Export PDF */}
          <button
            onClick={handleExportPDF}
            disabled={isExporting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-zinc-500 text-zinc-300 hover:text-white text-xs font-bold transition-all cursor-pointer"
          >
            <Download size={13} className="text-red-400" />
            <span>PDF</span>
          </button>

          {/* Export Excel */}
          <button
            onClick={handleExportExcel}
            disabled={isExporting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-zinc-500 text-zinc-300 hover:text-white text-xs font-bold transition-all cursor-pointer"
          >
            <Download size={13} className="text-emerald-400" />
            <span>Excel (.xlsx)</span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-zinc-500">{activeCode.length} chars</span>
      </div>

      {/* Editor & Content View */}
      <div className="flex-1 overflow-hidden flex flex-col p-4 bg-zinc-950 font-mono text-xs">
        <textarea
          value={activeCode}
          onChange={(e) => setActiveCode(e.target.value)}
          spellCheck={false}
          className="flex-1 w-full bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 text-zinc-100 font-mono text-xs leading-relaxed outline-none focus:border-cyan-500/50 resize-none custom-scrollbar"
        />

        {/* Live Execution Console */}
        {executionResult && (
          <div className="mt-3 border border-zinc-800 rounded-2xl bg-black/90 p-3.5 max-h-48 overflow-y-auto animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800 text-[11px] font-mono mb-2">
              <span className="flex items-center gap-1.5 text-zinc-400 font-bold">
                <Terminal size={13} className="text-emerald-400" /> Sandboxed Output
              </span>
              <span className="text-zinc-500">
                {executionResult.duration_ms}ms • {executionResult.status}
              </span>
            </div>

            {executionResult.stdout && (
              <pre className="text-emerald-400 text-xs whitespace-pre-wrap font-mono leading-relaxed">
                {executionResult.stdout}
              </pre>
            )}

            {executionResult.stderr && (
              <pre className="text-rose-400 text-xs whitespace-pre-wrap font-mono leading-relaxed">
                {executionResult.stderr}
              </pre>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
