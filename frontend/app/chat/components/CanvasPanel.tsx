"use client";
import React, { useState, useMemo, useEffect } from 'react';
import {
  X, Play, Copy, Check, FileText, Code2,
  Table, Loader2, Terminal, Sparkles, Eye, Download, Presentation, Palette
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
  const [pptxTheme, setPptxTheme] = useState<'midnight' | 'executive' | 'emerald' | 'sunset' | 'minimal'>('midnight');
  const [excelTheme, setExcelTheme] = useState<'ocean' | 'emerald' | 'slate' | 'amber'>('ocean');
  const [docTheme, setDocTheme] = useState<'classic' | 'serif' | 'blue' | 'dark'>('classic');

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
      const safeJson = JSON.stringify(code).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
      return `<!DOCTYPE html><html><head><script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"><\/script><style>body{font-family:system-ui,sans-serif;padding:24px;background:#0b1020;color:#e2e8f0;line-height:1.65;}pre,code{background:#1e293b;padding:2px 6px;border-radius:6px;}pre{padding:12px;overflow:auto;}a{color:#38bdf8;}</style></head><body><div id="md"></div><script>document.getElementById('md').innerHTML=marked.parse(${safeJson});<\/script></body></html>`;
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

  const excelRows = useMemo(() => (artifact?.type === 'excel' ? parseTableRows(activeCode) : []), [artifact?.type, activeCode]);
  const pptxSlides = useMemo(() => (artifact?.type === 'pptx' ? parseSlides(activeCode) : []), [artifact?.type, activeCode]);
  const previewSrcDoc = useMemo(
    () => (isFrontendPreviewable && viewMode === 'preview' ? buildPreviewDoc(previewCode, previewLang) : ''),
    [isFrontendPreviewable, viewMode, previewCode, previewLang]
  );

  // Close Canvas smoothly on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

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
          a.download = artifact.downloadUrl.split('?')[0].split('/').pop() || `${safeTitle}.${artifact.type}`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          return;
        }
      } catch {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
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
            const dlTarget = /^https?:\/\//i.test(genData.download_url)
              ? genData.download_url
              : `${cleanApiUrl()}${genData.download_url}`;
            const fileRes = await fetch(dlTarget);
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
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px] z-40 qv-fade-in"
      />
      <aside className="fixed inset-y-0 right-0 w-full sm:w-[500px] lg:w-[600px] xl:w-[640px] max-w-full h-full border-l border-zinc-800/90 bg-zinc-950/98 flex flex-col z-50 shadow-2xl qv-slide-in-right">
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

      {/* Artifact Theme Selector Bar (for PPTX, Excel, Word/Document) */}
      {viewMode === 'preview' &&
        (artifact.type === 'pptx' ||
          artifact.type === 'excel' ||
          artifact.type === 'docx' ||
          artifact.type === 'document' ||
          (artifact.type === 'pdf' && !pdfBlobUrl)) && (
          <div className="px-5 py-2 bg-zinc-900/60 border-b border-zinc-800/60 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="flex items-center gap-1 text-zinc-400 font-semibold">
              <Palette size={12} className="text-indigo-400" /> Theme:
            </span>
            {artifact.type === 'pptx' &&
              ([
                ['midnight', 'Midnight'],
                ['executive', 'Executive'],
                ['emerald', 'Emerald'],
                ['sunset', 'Sunset'],
                ['minimal', 'Minimal'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPptxTheme(id)}
                  className={`px-2.5 py-1 rounded-lg font-semibold border cursor-pointer transition-all ${
                    pptxTheme === id
                      ? 'bg-indigo-600/30 border-indigo-400 text-indigo-200'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            {artifact.type === 'excel' &&
              ([
                ['ocean', 'Ocean Blue'],
                ['emerald', 'Emerald'],
                ['slate', 'Slate Dark'],
                ['amber', 'Warm Amber'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setExcelTheme(id)}
                  className={`px-2.5 py-1 rounded-lg font-semibold border cursor-pointer transition-all ${
                    excelTheme === id
                      ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            {(artifact.type === 'docx' || artifact.type === 'document' || (artifact.type === 'pdf' && !pdfBlobUrl)) &&
              ([
                ['classic', 'Classic Paper'],
                ['serif', 'Modern Serif'],
                ['blue', 'Executive Blue'],
                ['dark', 'Dark Reader'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDocTheme(id)}
                  className={`px-2.5 py-1 rounded-lg font-semibold border cursor-pointer transition-all ${
                    docTheme === id
                      ? 'bg-indigo-600/30 border-indigo-400 text-indigo-200'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
          </div>
        )}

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
        ) : viewMode === 'preview' && artifact.type === 'excel' ? (() => {
          const excelStyles = {
            ocean: { wrap: 'bg-white border-zinc-300', header: 'bg-[#2563EB] text-white', zebra: 'bg-slate-50 text-zinc-800', cell: 'bg-white text-zinc-800', idx: 'bg-zinc-100 text-zinc-500 border-slate-200' },
            emerald: { wrap: 'bg-white border-emerald-200', header: 'bg-[#059669] text-white', zebra: 'bg-emerald-50/60 text-zinc-800', cell: 'bg-white text-zinc-800', idx: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
            slate: { wrap: 'bg-slate-950 border-slate-700', header: 'bg-sky-600 text-white', zebra: 'bg-slate-900 text-slate-200', cell: 'bg-slate-950 text-slate-200', idx: 'bg-slate-900 text-slate-400 border-slate-800' },
            amber: { wrap: 'bg-white border-amber-200', header: 'bg-[#D97706] text-white', zebra: 'bg-amber-50/60 text-zinc-800', cell: 'bg-white text-zinc-800', idx: 'bg-amber-50 text-amber-800 border-amber-200' },
          }[excelTheme];
          const rows = excelRows;
          return (
          <div className={`flex-1 overflow-auto rounded-2xl border font-sans shadow-xl ${excelStyles.wrap}`}>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={`border-b font-mono text-[11px] ${excelStyles.idx}`}>
                  <th className="px-2.5 py-1.5 border-r border-inherit w-10 text-center"></th>
                  {(rows[0] || []).map((_, cIdx) => (
                    <th key={cIdx} className="px-3 py-1.5 border-r border-inherit text-center font-semibold">
                      {String.fromCharCode(65 + (cIdx % 26))}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={
                      rIdx === 0
                        ? `${excelStyles.header} font-bold`
                        : rIdx % 2 === 0
                        ? excelStyles.zebra
                        : excelStyles.cell
                    }
                  >
                    <td className={`px-2.5 py-2 border-b border-r font-mono text-center w-10 ${excelStyles.idx}`}>
                      {rIdx + 1}
                    </td>
                    {row.map((cell, cIdx) => {
                      const isNum = rIdx > 0 && /^-?\d+(\.\d+)?$/.test(cell.replace(/,/g, ''));
                      return (
                        <td
                          key={cIdx}
                          className={`px-3 py-2 border-b border-r border-inherit whitespace-nowrap ${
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
          );
        })() : viewMode === 'preview' && artifact.type === 'pptx' ? (() => {
          const slideStyles = {
            midnight: { cover: 'bg-[#0F172A] border-slate-700', slide: 'bg-[#111827] border-slate-700/80', tag: 'text-indigo-400', title: 'text-slate-50', h: 'text-[#60A5FA]', body: 'text-slate-200', bar: 'bg-indigo-500' },
            executive: { cover: 'bg-white border-indigo-200', slide: 'bg-white border-slate-200', tag: 'text-indigo-600', title: 'text-[#1E1B4B]', h: 'text-[#1E1B4B]', body: 'text-slate-700', bar: 'bg-indigo-600' },
            emerald: { cover: 'bg-[#064E3B] border-emerald-700', slide: 'bg-[#022C22] border-emerald-800', tag: 'text-emerald-300', title: 'text-white', h: 'text-emerald-300', body: 'text-emerald-50', bar: 'bg-emerald-400' },
            sunset: { cover: 'bg-[#1C1917] border-orange-800/70', slide: 'bg-[#292524] border-orange-900/60', tag: 'text-orange-400', title: 'text-orange-50', h: 'text-amber-300', body: 'text-stone-200', bar: 'bg-gradient-to-r from-orange-500 to-rose-500' },
            minimal: { cover: 'bg-slate-50 border-slate-300', slide: 'bg-slate-50 border-slate-200', tag: 'text-slate-500', title: 'text-slate-900', h: 'text-slate-900', body: 'text-slate-700', bar: 'bg-slate-900' },
          }[pptxTheme];
          return (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 font-sans custom-scrollbar">
            <div className={`relative overflow-hidden aspect-video rounded-xl border p-8 flex flex-col justify-center shadow-xl ${slideStyles.cover}`}>
              <div className={`absolute top-0 inset-x-0 h-1.5 ${slideStyles.bar}`} />
              <span className={`text-[10px] font-mono uppercase tracking-widest mb-2 ${slideStyles.tag}`}>
                Slide 1 • Cover
              </span>
              <h3 className={`text-2xl font-bold leading-tight ${slideStyles.title}`}>{artifact.title}</h3>
            </div>
            {pptxSlides.map((slide, idx) => (
              <div key={idx} className={`relative overflow-hidden aspect-video rounded-xl border p-7 flex flex-col justify-start shadow-xl ${slideStyles.slide}`}>
                <div className={`absolute top-0 inset-x-0 h-1 ${slideStyles.bar} opacity-75`} />
                <span className={`text-[10px] font-mono uppercase tracking-wider ${slideStyles.tag}`}>
                  Slide {idx + 2}
                </span>
                <h4 className={`text-xl font-bold mt-1 mb-4 ${slideStyles.h}`}>{slide.title}</h4>
                <ul className={`space-y-2 list-disc pl-6 text-sm ${slideStyles.body}`}>
                  {slide.bullets.map((b, bIdx) => (
                    <li key={bIdx}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          );
        })() : viewMode === 'preview' && (artifact.type === 'docx' || artifact.type === 'document' || artifact.type === 'pdf') ? (() => {
          const docStyles = {
            classic: { page: 'bg-white text-zinc-800 border-zinc-200 font-sans', title: 'text-[#1e1b4b]', rule: 'bg-[#6366f1]', h1: 'text-[#1e1b4b]', h2: 'text-[#312e81]', h3: 'text-indigo-700', body: 'text-zinc-700' },
            serif: { page: 'bg-[#FAF8F5] text-stone-800 border-stone-300 font-serif', title: 'text-stone-900', rule: 'bg-stone-800', h1: 'text-stone-900', h2: 'text-stone-800', h3: 'text-stone-700', body: 'text-stone-700' },
            blue: { page: 'bg-white text-slate-800 border-blue-200 font-sans', title: 'text-blue-950', rule: 'bg-blue-600', h1: 'text-blue-900', h2: 'text-blue-800', h3: 'text-blue-700', body: 'text-slate-700' },
            dark: { page: 'bg-slate-900 text-slate-200 border-slate-700 font-sans', title: 'text-white', rule: 'bg-cyan-500', h1: 'text-cyan-300', h2: 'text-indigo-300', h3: 'text-sky-400', body: 'text-slate-300' },
          }[docTheme];
          return (
          <div className="flex-1 overflow-y-auto rounded-2xl bg-zinc-900/70 p-4 md:p-6 custom-scrollbar">
            <div className={`rounded-md shadow-2xl border max-w-[680px] mx-auto px-8 py-10 space-y-3 leading-relaxed ${docStyles.page}`}>
              <h1 className={`text-2xl font-bold text-center ${docStyles.title}`}>{artifact.title}</h1>
              <div className={`h-[2px] w-full mb-4 ${docStyles.rule}`} />
              {activeCode.split('\n').map((line, i) => {
                const t = line.trim();
                const renderInline = (txt: string) =>
                  txt.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, idx) =>
                    part.startsWith('**') && part.endsWith('**') ? (
                      <strong key={idx} className="font-semibold">{part.slice(2, -2)}</strong>
                    ) : part.startsWith('`') && part.endsWith('`') ? (
                      <code key={idx} className="px-1 py-0.5 rounded bg-zinc-500/15 text-indigo-500 font-mono text-xs">{part.slice(1, -1)}</code>
                    ) : (
                      <span key={idx}>{part}</span>
                    )
                  );
                if (!t || /^[-*_]{3,}$/.test(t)) return <div key={i} className="h-2" />;
                if (t.startsWith('# ')) return <h2 key={i} className={`text-lg font-bold pt-2 ${docStyles.h1}`}>{renderInline(t.slice(2))}</h2>;
                if (t.startsWith('## ')) return <h3 key={i} className={`text-base font-bold pt-1 ${docStyles.h2}`}>{renderInline(t.slice(3))}</h3>;
                if (t.startsWith('### ')) return <h4 key={i} className={`text-sm font-bold ${docStyles.h3}`}>{renderInline(t.slice(4))}</h4>;
                if (t.startsWith('- ') || t.startsWith('* ')) return <li key={i} className={`ml-5 list-disc text-sm ${docStyles.body}`}>{renderInline(t.slice(2))}</li>;
                return <p key={i} className={`text-sm ${docStyles.body}`}>{renderInline(t)}</p>;
              })}
            </div>
          </div>
          );
        })() : isFrontendPreviewable && viewMode === 'preview' ? (
          <iframe
            title="Live Frontend Preview"
            sandbox="allow-scripts"
            srcDoc={previewSrcDoc}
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
