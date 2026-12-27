"use client";
import React, { useState } from 'react';
import {
  X, Play, Copy, Check, FileText, Code2,
  Table, Loader2, Terminal, Sparkles, Eye, Download, Presentation
} from 'lucide-react';

export interface CanvasArtifact {
  type: 'code' | 'document' | 'excel' | 'pdf' | 'docx' | 'pptx' | 'image' | 'binary';
  title: string;
  language?: string;
  downloadUrl?: string;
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
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'code' | 'preview'>('code');
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);

  const langLower = (artifact?.language || 'python').toLowerCase();
  const hasPythonBackend = /(?:from\s+flask|import\s+flask|FastAPI\s*\(|import\s+uvicorn|\bdef\s+\w+\s*\()/i.test(activeCode);
  const embeddedHtmlMatch = activeCode.match(/(?:render_template_string|HTMLResponse)\s*\(\s*(?:f?"""|f?''')([\s\S]*?)(?:"""|''')\s*\)/i);
  const inlineHtmlMatch = activeCode.match(/(<!DOCTYPE html[\s\S]*?<\/html>|<html[\s\S]*?<\/html>)/i);
  const extractedFrontendCode = embeddedHtmlMatch?.[1] || inlineHtmlMatch?.[1] || '';
  const isFrontendPreviewable =
    ['html', 'htm', 'css', 'svg', 'javascript', 'js', 'jsx', 'tsx', 'react', 'markdown', 'md'].includes(langLower) ||
    Boolean(extractedFrontendCode);
  const previewCode = ['html', 'htm', 'css', 'svg', 'javascript', 'js', 'jsx', 'tsx', 'react', 'markdown', 'md'].includes(langLower)
    ? activeCode
    : extractedFrontendCode;
  const previewLang = ['html', 'htm', 'css', 'svg', 'javascript', 'js', 'jsx', 'tsx', 'react', 'markdown', 'md'].includes(langLower)
    ? langLower
    : 'html';

  const buildPreviewDoc = (code: string, lang: string) => {
    if (lang === 'css') {
      return `<!DOCTYPE html><html><head><style>body{font-family:system-ui,sans-serif;padding:20px;background:#0f172a;color:#f8fafc;}${code}</style></head><body><div class="preview-card card container"><h2>CSS Preview</h2><p>Sample paragraph inside your styled container.</p><button>Sample Button</button></div></body></html>`;
    }
    if (lang === 'svg') {
      return `<!DOCTYPE html><html><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b1020;">${code}</body></html>`;
    }
    if (lang === 'markdown' || lang === 'md') {
      const escaped = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return `<!DOCTYPE html><html><head><script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"><\/script><style>body{font-family:system-ui,sans-serif;padding:24px;background:#0b1020;color:#e2e8f0;line-height:1.65;}pre,code{background:#1e293b;padding:2px 6px;border-radius:6px;}pre{padding:12px;overflow:auto;}a{color:#38bdf8;}</style></head><body><div id="md"></div><script>document.getElementById('md').innerHTML=marked.parse(\`${escaped.replace(/`/g, '\\`')}\`);<\/script></body></html>`;
    }
    if (lang === 'jsx' || lang === 'tsx' || lang === 'react') {
      const cleanedCode = code
        .replace(/^\s*import\s+.*?from\s+['"][^'"]+['"];?\s*$/gm, '')
        .replace(/export\s+default\s+function\s+/g, 'function ')
        .replace(/export\s+default\s+/g, 'const App = ');
      return `<!DOCTYPE html><html><head>
        <script src="https://cdn.tailwindcss.com"><\/script>
        <script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"><\/script>
        <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"><\/script>
        <script src="https://unpkg.com/@babel/standalone/babel.min.js"><\/script>
      </head><body class="bg-slate-950 text-slate-100 p-5 min-h-screen">
        <div id="root"></div>
        <pre id="err" style="color:#fb7185;font-family:monospace;font-size:12px;white-space:pre-wrap;"></pre>
        <script type="text/babel" data-presets="react,typescript">
          const { useState, useEffect, useRef, useMemo, useCallback } = React;
          try {
            ${cleanedCode}
            const Target = typeof App !== 'undefined' ? App : (typeof Component !== 'undefined' ? Component : null);
            if (Target) {
              ReactDOM.createRoot(document.getElementById('root')).render(<Target />);
            } else {
              document.getElementById('err').textContent = 'Define an App or export default component to preview.';
            }
          } catch (e) {
            document.getElementById('err').textContent = 'Render Error: ' + e.message;
          }
        <\/script>
      </body></html>`;
    }
    if (lang === 'javascript' || lang === 'js') {
      return `<!DOCTYPE html><html><head><style>body{font-family:ui-monospace,monospace;padding:16px;background:#0b1020;color:#e2e8f0;font-size:13px;}</style></head><body><div id="app"></div><pre id="out"></pre><script>const out=document.getElementById('out');const log=(...a)=>{out.textContent+=a.map(x=>typeof x==='object'?JSON.stringify(x,null,2):String(x)).join(' ')+'\\n';};console.log=log;console.info=log;console.error=(...a)=>log('ERROR:',...a);try{${code}}catch(e){log('ERROR:',e.message);}</script></body></html>`;
    }
    // HTML (inject Tailwind CDN if not already included)
    if (!code.includes('tailwindcss') && !code.includes('cdn.tailwindcss.com')) {
      return `<!DOCTYPE html><html><head><script src="https://cdn.tailwindcss.com"><\/script></head><body>${code}</body></html>`;
    }
    return code;
  };

  const isDocFilePreview = ['pdf', 'excel', 'docx', 'pptx', 'document', 'image', 'binary'].includes(artifact?.type || '');
  const isAnyPreviewable = isFrontendPreviewable || isDocFilePreview;

  const parseTableRows = (raw: string): string[][] =>
    raw
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('```'))
      .map((line) =>
        line.includes('|')
          ? line.split('|').map((c) => c.trim()).filter((c) => c && !/^[-:]+$/.test(c))
          : line.split(',').map((c) => c.trim())
      )
      .filter((r) => r.length > 0);

  const parseSlides = (raw: string): Array<{ title: string; bullets: string[] }> =>
    raw
      .split(/\n---+\n/)
      .map((block) => {
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        const heading = lines.find((l) => l.startsWith('#'))?.replace(/^#+\s*/, '') || 'Slide';
        const bullets = lines
          .filter((l) => !l.startsWith('#'))
          .map((l) => l.replace(/^[-*•]\s*/, ''));
        return { title: heading, bullets };
      })
      .filter((s) => s.title || s.bullets.length > 0);

  // Sync active code when artifact changes
  React.useEffect(() => {
    let activeObjectUrl: string | null = null;
    if (artifact) {
      setActiveCode(artifact.content);
      setExecutionResult(null);
      setPdfBlobUrl(null);
      const l = (artifact.language || '').toLowerCase();
      const autoPreview =
        ['pdf', 'excel', 'docx', 'pptx', 'document', 'image', 'binary'].includes(artifact.type) ||
        ['html', 'htm', 'svg', 'jsx', 'tsx', 'react', 'markdown', 'md'].includes(l);
      setViewMode(autoPreview ? 'preview' : 'code');

      if (artifact.type === 'pdf' && artifact.downloadUrl) {
        const targetUrl = /^https?:\/\//i.test(artifact.downloadUrl)
          ? artifact.downloadUrl
          : `${cleanApiUrl()}${artifact.downloadUrl}`;
        fetch(targetUrl)
          .then((res) => (res.ok ? res.blob() : null))
          .then((blob) => {
            if (blob) {
              activeObjectUrl = URL.createObjectURL(blob);
              setPdfBlobUrl(activeObjectUrl);
            }
          })
          .catch(() => {
            /* fallback to paper preview */
          });
      }
    }
    return () => {
      if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
    };
  }, [artifact, cleanApiUrl]);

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

  const handleDownloadArtifact = async () => {
    if (!artifact) return;
    const safeTitle = (artifact.title || 'query-vault-export').replace(/[^a-z0-9-_]+/gi, '_');

    if (artifact.downloadUrl) {
      const targetUrl = /^https?:\/\//i.test(artifact.downloadUrl)
        ? artifact.downloadUrl
        : `${cleanApiUrl()}${artifact.downloadUrl}`;
      try {
        const res = await fetch(targetUrl);
        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = artifact.downloadUrl.split('/').pop() || `${safeTitle}.${artifact.type}`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          return;
        }
      } catch {
        window.open(`${cleanApiUrl()}${artifact.downloadUrl}`, '_blank');
        return;
      }
    }

    // Generate real PDF / Excel / DOCX via backend if no downloadUrl was attached or if fetch missed
    if (artifact.type === 'pdf' || artifact.type === 'excel' || artifact.type === 'docx' || artifact.type === 'document') {
      const endpoint =
        artifact.type === 'excel'
          ? '/tools/generate/excel'
          : artifact.type === 'docx'
          ? '/tools/generate/docx'
          : '/tools/generate/pdf';
      const payload =
        artifact.type === 'excel'
          ? { title: artifact.title, sheets_data: { [artifact.title.slice(0, 25) || 'Sheet1']: parseTableRows(activeCode) } }
          : { title: artifact.title, content: activeCode };
      try {
        const genRes = await fetch(`${cleanApiUrl()}${endpoint}`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });
        if (genRes.ok) {
          const genData = await genRes.json();
          if (genData.download_url) {
            const fileRes = await fetch(`${cleanApiUrl()}${genData.download_url}`);
            if (fileRes.ok) {
              const blob = await fileRes.blob();
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = genData.filename || `${safeTitle}.${artifact.type === 'excel' ? 'xlsx' : artifact.type === 'document' ? 'pdf' : artifact.type}`;
              document.body.appendChild(a);
              a.click();
              a.remove();
              URL.revokeObjectURL(url);
              return;
            }
          }
        }
      } catch {
        /* handled below */
      }
      alert(`Could not download ${artifact.type === 'document' ? 'PDF' : artifact.type.toUpperCase()}. Please check that the backend is running.`);
      return;
    }

    const extMap: Record<string, string> = {
      pdf: 'txt',
      docx: 'md',
      document: 'md',
      excel: 'csv',
      pptx: 'md',
      code: (artifact.language || 'txt').toLowerCase(),
    };
    const ext = extMap[artifact.type] || 'txt';
    const blob = new Blob([activeCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeTitle}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // Run Code in Sandboxed Environment (supports Backend + Frontend together)
  const handleRunCode = async () => {
    setIsRunning(true);
    setExecutionResult(null);

    // If frontend previewable, open live preview immediately as well
    if (isFrontendPreviewable) {
      setViewMode('preview');
    }

    // If full-stack (both Python backend + HTML/JSX frontend), extract backend part to validate
    const codeToExecute =
      hasPythonBackend && !['python', 'py'].includes(langLower)
        ? activeCode.replace(/(<!DOCTYPE html[\s\S]*?<\/html>|<html[\s\S]*?<\/html>)/gi, '').trim()
        : activeCode;
    const execLang = hasPythonBackend ? 'python' : langLower;

    try {
      const res = await fetch(`${cleanApiUrl()}/tools/execute`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          language: execLang,
          code: codeToExecute,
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

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-40 animate-in fade-in duration-200"
      />
      <aside className="fixed inset-y-0 right-0 w-full sm:w-[500px] lg:w-[600px] xl:w-[640px] max-w-full h-full border-l border-zinc-800 bg-zinc-950 flex flex-col z-50 shadow-2xl animate-in slide-in-from-right duration-300">
      {/* Top Header */}
      <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between gap-3 bg-zinc-900/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
            {artifact.type === 'code' ? (
              <Code2 size={17} />
            ) : artifact.type === 'excel' ? (
              <Table size={17} />
            ) : artifact.type === 'pptx' ? (
              <Presentation size={17} />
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
              <span>{isRunning ? 'Thinking & Running...' : 'Run in Sandbox'}</span>
            </button>
          )}
          {isAnyPreviewable && (
            <button
              onClick={() => setViewMode((m) => (m === 'preview' ? 'code' : 'preview'))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'preview'
                  ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white'
              }`}
            >
              {viewMode === 'preview' ? <Code2 size={13} /> : <Eye size={13} />}
              <span>{viewMode === 'preview' ? 'Show Source' : 'Live Preview'}</span>
            </button>
          )}
          <button
            onClick={handleDownloadArtifact}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all cursor-pointer active:scale-95"
            title={`Download ${artifact.type}`}
          >
            <Download size={13} />
            <span>
              {artifact.type === 'pdf'
                ? 'Download PDF'
                : artifact.type === 'excel'
                ? 'Download Excel'
                : artifact.type === 'docx'
                ? 'Download DOCX'
                : artifact.type === 'pptx'
                ? 'Download PPTX'
                : artifact.type === 'document'
                ? 'Download PDF'
                : `Download ${(artifact.language || 'File').toUpperCase()}`}
            </span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-zinc-500">{activeCode.length} chars</span>
      </div>

      {/* Editor & Content View */}
      <div className="flex-1 overflow-hidden flex flex-col p-4 bg-zinc-950 font-mono text-xs">
        {viewMode === 'preview' && artifact.type === 'image' && artifact.downloadUrl ? (
          <div className="flex-1 overflow-auto rounded-2xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-center p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={/^https?:\/\//i.test(artifact.downloadUrl) ? artifact.downloadUrl : `${cleanApiUrl()}${artifact.downloadUrl}`}
              alt={artifact.title}
              className="max-w-full max-h-full rounded-xl object-contain shadow-2xl"
            />
          </div>
        ) : viewMode === 'preview' && artifact.type === 'binary' ? (
          <div className="flex-1 overflow-auto rounded-2xl bg-zinc-900/70 border border-zinc-800 flex flex-col items-center justify-center p-8 text-center font-sans gap-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <FileText size={32} />
            </div>
            <div className="space-y-1 max-w-md">
              <h4 className="text-base font-bold text-white">{artifact.title}</h4>
              <p className="text-xs text-zinc-400 whitespace-pre-wrap">
                {activeCode || 'Binary file attached. Click Download to save or open locally.'}
              </p>
            </div>
            <button
              onClick={handleDownloadArtifact}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all cursor-pointer"
            >
              <Download size={14} />
              <span>Download File</span>
            </button>
          </div>
        ) : viewMode === 'preview' && artifact.type === 'pdf' && pdfBlobUrl ? (
          <iframe
            title="PDF Preview"
            src={pdfBlobUrl}
            className="flex-1 w-full bg-white rounded-2xl border border-zinc-800"
          />
        ) : viewMode === 'preview' && artifact.type === 'excel' ? (
          <div className="flex-1 overflow-auto rounded-2xl border border-zinc-300 bg-white font-sans shadow-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-zinc-100 border-b border-zinc-300 text-zinc-500 font-mono text-[11px]">
                  <th className="px-2.5 py-1.5 border-r border-zinc-300 w-10 text-center"></th>
                  {(parseTableRows(activeCode)[0] || []).map((_, cIdx) => (
                    <th key={cIdx} className="px-3 py-1.5 border-r border-zinc-300 text-center font-semibold">
                      {String.fromCharCode(65 + (cIdx % 26))}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parseTableRows(activeCode).map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={
                      rIdx === 0
                        ? 'bg-[#3B82F6] text-white font-bold'
                        : rIdx % 2 === 0
                        ? 'bg-slate-50 text-zinc-800'
                        : 'bg-white text-zinc-800'
                    }
                  >
                    <td className="px-2.5 py-2 border-b border-r border-slate-200 bg-zinc-100 text-zinc-500 font-mono text-center w-10">
                      {rIdx + 1}
                    </td>
                    {row.map((cell, cIdx) => {
                      const isNum = rIdx > 0 && /^-?\d+(\.\d+)?$/.test(cell.replace(/,/g, ''));
                      return (
                        <td
                          key={cIdx}
                          className={`px-3 py-2 border-b border-r border-slate-200 whitespace-nowrap ${
                            isNum ? 'text-right font-mono' : 'text-left'
                          }`}
                        >
                          {cell}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : viewMode === 'preview' && artifact.type === 'pptx' ? (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 font-sans custom-scrollbar">
            {/* Cover Slide matching python-pptx */}
            <div className="aspect-video rounded-xl bg-[#0F172A] border border-slate-700 p-8 flex flex-col justify-center shadow-xl">
              <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-400 mb-2">
                Slide 1 • Cover
              </span>
              <h3 className="text-2xl font-bold text-slate-50 leading-tight">{artifact.title}</h3>
            </div>
            {parseSlides(activeCode).map((slide, idx) => (
              <div key={idx} className="aspect-video rounded-xl bg-[#111827] border border-slate-700/80 p-7 flex flex-col justify-start shadow-xl">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Slide {idx + 2}
                </span>
                <h4 className="text-xl font-bold text-[#60A5FA] mt-1 mb-4">{slide.title}</h4>
                <ul className="space-y-2 list-disc pl-6 text-sm text-slate-200">
                  {slide.bullets.map((b, bIdx) => (
                    <li key={bIdx}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : viewMode === 'preview' && (artifact.type === 'docx' || artifact.type === 'document' || artifact.type === 'pdf') ? (
          <div className="flex-1 overflow-y-auto rounded-2xl bg-zinc-900/70 p-4 md:p-6 font-sans custom-scrollbar">
            <div className="bg-white text-zinc-800 rounded-md shadow-2xl border border-zinc-200 max-w-[680px] mx-auto px-8 py-10 space-y-3 leading-relaxed">
              <h1 className="text-2xl font-bold text-[#1e1b4b] text-center">{artifact.title}</h1>
              <div className="h-[2px] w-full bg-[#6366f1] mb-4" />
              {activeCode.split('\n').map((line, i) => {
                const t = line.trim();
                const renderInline = (txt: string) =>
                  txt.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, idx) =>
                    part.startsWith('**') && part.endsWith('**') ? (
                      <strong key={idx} className="font-semibold text-zinc-900">{part.slice(2, -2)}</strong>
                    ) : part.startsWith('`') && part.endsWith('`') ? (
                      <code key={idx} className="px-1 py-0.5 rounded bg-zinc-100 text-indigo-700 font-mono text-xs">{part.slice(1, -1)}</code>
                    ) : (
                      <span key={idx}>{part}</span>
                    )
                  );
                if (!t || /^[-*_]{3,}$/.test(t)) return <div key={i} className="h-2" />;
                if (t.startsWith('# ')) return <h2 key={i} className="text-lg font-bold text-[#1e1b4b] pt-2">{renderInline(t.slice(2))}</h2>;
                if (t.startsWith('## ')) return <h3 key={i} className="text-base font-bold text-[#312e81] pt-1">{renderInline(t.slice(3))}</h3>;
                if (t.startsWith('### ')) return <h4 key={i} className="text-sm font-bold text-indigo-700">{renderInline(t.slice(4))}</h4>;
                if (t.startsWith('- ') || t.startsWith('* ')) return <li key={i} className="ml-5 list-disc text-sm text-zinc-700">{renderInline(t.slice(2))}</li>;
                return <p key={i} className="text-sm text-zinc-700">{renderInline(t)}</p>;
              })}
            </div>
          </div>
        ) : isFrontendPreviewable && viewMode === 'preview' ? (
          <iframe
            title="Live Frontend Preview"
            sandbox="allow-scripts"
            srcDoc={buildPreviewDoc(previewCode, previewLang)}
            className="flex-1 w-full bg-white rounded-2xl border border-zinc-800"
          />
        ) : (
          <textarea
            value={activeCode}
            onChange={(e) => setActiveCode(e.target.value)}
            spellCheck={false}
            className="flex-1 w-full bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 text-zinc-100 font-mono text-xs leading-relaxed outline-none focus:border-cyan-500/50 resize-none custom-scrollbar"
          />
        )}

        {/* Sandbox Thinking Indicator */}
        {isRunning && (
          <div className="mt-3 border border-cyan-500/30 rounded-2xl bg-cyan-950/20 p-3.5 flex items-center gap-3 animate-in fade-in duration-200">
            <Sparkles size={16} className="text-cyan-400 animate-pulse shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-cyan-300">Sandbox Thinking...</p>
              <p className="text-[11px] text-zinc-400">
                Inspecting AST guardrails &amp; executing in isolated subprocess
              </p>
            </div>
          </div>
        )}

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
    </>
  );
}
