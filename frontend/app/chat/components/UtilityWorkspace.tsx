"use client";
import React, { useState, useRef, useEffect } from 'react';
import {
  Wrench, FileText, Upload, Loader2, Download, Eye, ArrowLeft, ArrowRight, X,
  CheckCircle2, Copy, Check, GripVertical, EyeOff, Plus, Sparkles, SlidersHorizontal,
  FlipHorizontal, FlipVertical, RotateCw
} from 'lucide-react';
import { CanvasArtifact } from './CanvasPanel';
import { CATEGORY_APPS, UTILITY_TOOLS, UtilityToolDef } from './utilityCatalog';

export interface UtilityResult {
  filename: string;
  download_url?: string | null;
  output_urls?: string[];
  preview_type?: 'pdf' | 'docx' | 'image' | 'binary' | 'code';
  extracted_text?: string;
  summary?: string;
}

export interface LocalPreviewItem {
  name: string;
  url: string;
  kind: 'pdf' | 'image' | 'doc' | 'other';
  snippet?: string;
  width?: number;
  height?: number;
}

interface UtilityWorkspaceProps {
  activeTool: UtilityToolDef;
  token: string;
  cleanApiUrl: () => string;
  onClose: () => void;
  onSwitchTool: (tool: UtilityToolDef) => void;
  onOpenCanvas: (artifact: CanvasArtifact) => void;
}

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const TOOL_DIRECTION_BADGE: Record<string, string> = {
  merge_pdfs: 'PDFs → Unified PDF',
  split_pdf: 'PDF → Split Pages',
  extract_pdf_pages: 'PDF → Extracted PDF',
  remove_pdf_pages: 'PDF → Trimmed PDF',
  ocr_document: 'Doc / Image → Searchable Text',
  pdf_to_images: 'PDF → PNG / JPG',
  images_to_pdf: 'Images → PDF',
  pdf_to_docx: 'PDF → Word (.docx)',
  docx_to_pdf: 'Word (.docx) → PDF',
  docx_to_images: 'Word (.docx) → Images',
  office_to_pdf: 'Office / Text → PDF',
  compress_image: 'Image → Optimized Image',
  resize_image: 'Image → Resized Pixels',
  compress_pdf: 'PDF → Compact PDF',
  compress_docx: 'DOCX → Compact DOCX',
  convert_image: 'Image → Target Format',
  crop_rotate_image: 'Image → Edited Image',
  watermark_image: 'Image → Watermarked Image',
  rotate_pdf: 'PDF → Rotated PDF',
  watermark_pdf: 'PDF → Watermarked PDF',
  add_page_numbers_pdf: 'PDF → Numbered PDF',
  protect_pdf: 'PDF → Encrypted PDF',
  unlock_pdf: 'Locked PDF → Unlocked PDF',
  redact_pdf: 'PDF → Redacted PDF',
  csv_to_excel: 'CSV → Excel (.xlsx)',
  excel_to_csv: 'Excel → CSV / ZIP',
  json_to_excel: 'JSON → Excel (.xlsx)',
  excel_to_json: 'Excel → JSON',
  create_zip: 'Files → ZIP Archive',
  extract_zip: 'ZIP → Extracted Files',
};

export default function UtilityWorkspace({
  activeTool,
  token,
  cleanApiUrl,
  onClose,
  onSwitchTool,
  onOpenCanvas,
}: UtilityWorkspaceProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [localPreviews, setLocalPreviews] = useState<LocalPreviewItem[]>([]);
  const [pagesSpec, setPagesSpec] = useState('1');
  const [rangesSpec, setRangesSpec] = useState('');
  const [imageFmt, setImageFmt] = useState<'png' | 'jpg'>('png');
  const [dpi, setDpi] = useState(150);
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [imgQuality, setImgQuality] = useState(80);
  const [docxQuality, setDocxQuality] = useState(75);
  const [targetWidth, setTargetWidth] = useState<string>('');
  const [targetHeight, setTargetHeight] = useState<string>('');
  const [keepAspectRatio, setKeepAspectRatio] = useState(true);
  const [compressImgFmt, setCompressImgFmt] = useState<'auto' | 'jpg' | 'png' | 'webp'>('auto');
  const [pdfPassword, setPdfPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [redactKeywords, setRedactKeywords] = useState('');
  const [redactEmails, setRedactEmails] = useState(true);
  const [redactPhones, setRedactPhones] = useState(false);
  const [targetImgFormat, setTargetImgFormat] = useState<'png' | 'jpg' | 'webp' | 'bmp' | 'ico' | 'tiff'>('png');
  const [imgRotateAngle, setImgRotateAngle] = useState<0 | 90 | 180 | 270>(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<'original' | '1:1' | '16:9' | '4:3' | '3:2'>('original');
  const [ocrFormat, setOcrFormat] = useState<'txt' | 'md'>('txt');
  const [copiedOcr, setCopiedOcr] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [taskProgress, setTaskProgress] = useState(0);
  const [taskStage, setTaskStage] = useState('');
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [downloadingName, setDownloadingName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<UtilityResult | null>(null);
  const [docxResultPreview, setDocxResultPreview] = useState<string>('');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const appMeta = CATEGORY_APPS.find((c) => c.id === activeTool.category);
  const siblingTools = UTILITY_TOOLS.filter((t) => t.category === activeTool.category);
  const isImageStudioTool =
    activeTool.category === 'images' ||
    activeTool.id === 'compress_image' ||
    activeTool.id === 'resize_image';

  // Reset workspace state when switching tools
  useEffect(() => {
    setFiles([]);
    setResult(null);
    setDocxResultPreview('');
    setErrorMsg(null);
    setTaskProgress(0);
    setTaskStage('');
    setDownloadProgress(null);
    setImgRotateAngle(0);
    setFlipH(false);
    setFlipV(false);
    setAspectRatio('original');
  }, [activeTool.id]);

  // Build & revoke object URLs + inspect image dimensions & DOCX/Office/Text snippets
  useEffect(() => {
    let cancelled = false;
    const created: LocalPreviewItem[] = files.map((f) => {
      const low = f.name.toLowerCase();
      const kind: LocalPreviewItem['kind'] =
        low.endsWith('.pdf') || f.type === 'application/pdf'
          ? 'pdf'
          : f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|ico|tiff?)$/i.test(low)
          ? 'image'
          : /\.(docx|xlsx|xlsm|pptx|csv|txt|md|json)$/i.test(low)
          ? 'doc'
          : 'other';
      return { name: f.name, url: URL.createObjectURL(f), kind };
    });
    setLocalPreviews(created);

    files.forEach(async (f, idx) => {
      const item = created[idx];
      if (!item) return;

      if (item.kind === 'image') {
        const img = new Image();
        img.onload = () => {
          if (!cancelled) {
            setLocalPreviews((prev) =>
              prev.map((p, i) => (i === idx ? { ...p, width: img.naturalWidth, height: img.naturalHeight } : p))
            );
          }
        };
        img.src = item.url;
        return;
      }

      if (item.kind !== 'doc') return;
      try {
        if (/\.(txt|md|csv|json)$/i.test(f.name)) {
          const text = await f.slice(0, 2400).text();
          if (!cancelled) {
            setLocalPreviews((prev) =>
              prev.map((p, i) => (i === idx ? { ...p, snippet: text } : p))
            );
          }
          return;
        }
        const fd = new FormData();
        fd.append('file', f);
        const res = await fetch(`${cleanApiUrl()}/tools/inspect-file`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
        if (res.ok && !cancelled) {
          const data = await res.json();
          const txt = (data.extracted_text || data.note || '').slice(0, 1400);
          if (txt) {
            setLocalPreviews((prev) =>
              prev.map((p, i) => (i === idx ? { ...p, snippet: txt } : p))
            );
          }
        }
      } catch {
        /* ignore preview snippet errors */
      }
    });

    return () => {
      cancelled = true;
      created.forEach((it) => URL.revokeObjectURL(it.url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]);

  const resolveUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : `${cleanApiUrl()}${u}`);

  const handleAddFiles = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;
    const arr = Array.from(incoming);
    setFiles((prev) => (activeTool.multiple ? [...prev, ...arr] : [arr[0]]));
    setResult(null);
    setDocxResultPreview('');
    setErrorMsg(null);
  };

  const moveFile = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= files.length) return;
    setFiles((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleRunUtility = async () => {
    if (files.length === 0) {
      setErrorMsg('Please select at least one file first.');
      return;
    }
    if (activeTool.id === 'merge_pdfs' && files.length < 2) {
      setErrorMsg('Please add at least 2 PDF files to merge.');
      return;
    }

    setIsProcessing(true);
    setTaskProgress(15);
    setTaskStage('Uploading files...');
    setErrorMsg(null);
    setResult(null);
    setDocxResultPreview('');

    const options: Record<string, unknown> = {};
    if (activeTool.id === 'pdf_to_images') {
      options.fmt = imageFmt;
      options.dpi = dpi;
      if (pagesSpec.trim() && pagesSpec.trim() !== 'all') options.pages = pagesSpec.trim();
    } else if (activeTool.id === 'docx_to_images') {
      options.fmt = imageFmt;
      options.dpi = dpi;
    } else if (activeTool.id === 'split_pdf') {
      if (rangesSpec.trim()) options.ranges = rangesSpec.trim();
    } else if (activeTool.id === 'extract_pdf_pages' || activeTool.id === 'remove_pdf_pages') {
      options.pages = pagesSpec.trim() || '1';
    } else if (activeTool.id === 'rotate_pdf') {
      options.angle = angle;
      options.pages = pagesSpec.trim() || 'all';
    } else if (activeTool.id === 'watermark_pdf' || activeTool.id === 'watermark_image') {
      options.watermark_text = watermarkText.trim() || 'CONFIDENTIAL';
    } else if (activeTool.id === 'compress_image') {
      options.quality = Math.max(30, Math.min(95, imgQuality));
      if (targetWidth.trim()) options.target_width = Math.max(1, Number(targetWidth));
      if (targetHeight.trim()) options.target_height = Math.max(1, Number(targetHeight));
      options.keep_aspect_ratio = keepAspectRatio;
      options.output_format = compressImgFmt;
    } else if (activeTool.id === 'resize_image') {
      options.target_width = Math.max(1, Number(targetWidth) || 800);
      options.target_height = Math.max(1, Number(targetHeight) || 600);
      options.keep_aspect_ratio = keepAspectRatio;
    } else if (activeTool.id === 'compress_docx') {
      options.image_quality = Math.max(35, Math.min(95, docxQuality));
    } else if (activeTool.id === 'protect_pdf' || activeTool.id === 'unlock_pdf') {
      if (!pdfPassword.trim()) {
        setErrorMsg('Please enter a password.');
        setIsProcessing(false);
        setTaskProgress(0);
        return;
      }
      options.password = pdfPassword;
    } else if (activeTool.id === 'redact_pdf') {
      options.keywords = redactKeywords;
      options.redact_emails = redactEmails;
      options.redact_phones = redactPhones;
    } else if (activeTool.id === 'convert_image') {
      options.target_format = targetImgFormat;
    } else if (activeTool.id === 'crop_rotate_image') {
      options.rotate_angle = imgRotateAngle;
      options.flip_horizontal = flipH;
      options.flip_vertical = flipV;
      options.aspect_ratio = aspectRatio;
    } else if (activeTool.id === 'ocr_document') {
      options.dpi = dpi;
      options.output_format = ocrFormat;
    }

    const formData = new FormData();
    formData.append('tool', activeTool.id);
    formData.append('options', JSON.stringify(options));
    files.forEach((f) => formData.append('files', f));

    try {
      const res = await fetch(`${cleanApiUrl()}/tools/utility/stream`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setErrorMsg(errData?.detail || `Processing failed (${res.status}).`);
        setTaskProgress(0);
        return;
      }

      let finalData: UtilityResult | null = null;
      if (res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            if (!line.trim()) continue;
            const evt = JSON.parse(line);
            if (evt.error) {
              setErrorMsg(evt.error);
              setTaskProgress(0);
              return;
            }
            if (typeof evt.progress === 'number') setTaskProgress(evt.progress);
            if (evt.stage) setTaskStage(evt.stage);
            if (evt.result) finalData = evt.result;
          }
        }
      }

      if (!finalData) {
        setErrorMsg('No output received from utility service.');
        setTaskProgress(0);
        return;
      }

      setTaskProgress(100);
      setTaskStage('Complete!');
      setResult(finalData);

      if (finalData.preview_type === 'docx' && finalData.download_url) {
        try {
          const fileRes = await fetch(resolveUrl(finalData.download_url));
          if (fileRes.ok) {
            const blob = await fileRes.blob();
            const fd = new FormData();
            fd.append('file', blob, finalData.filename || 'result.docx');
            const inspRes = await fetch(`${cleanApiUrl()}/tools/inspect-file`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${token}` },
              body: fd,
            });
            if (inspRes.ok) {
              const inspData = await inspRes.json();
              if (inspData.extracted_text) setDocxResultPreview(inspData.extracted_text);
            }
          }
        } catch {
          /* ignore docx preview fetch */
        }
      }
    } catch {
      setTaskProgress(0);
      setErrorMsg('Network error connecting to backend utility service.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadUrl = async (urlPath: string, filename: string) => {
    const fullUrl = resolveUrl(urlPath);
    setDownloadingName(filename);
    setDownloadProgress(5);
    try {
      const res = await fetch(fullUrl);
      if (!res.ok) throw new Error('Download failed');

      const totalHeader = res.headers.get('content-length');
      const totalBytes = totalHeader ? parseInt(totalHeader, 10) : 0;

      if (res.body) {
        const reader = res.body.getReader();
        const chunks: BlobPart[] = [];
        let received = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            if (totalBytes > 0) {
              setDownloadProgress(Math.min(99, Math.round((received / totalBytes) * 100)));
            } else {
              setDownloadProgress((p) => (p !== null && p < 90 ? p + 12 : 90));
            }
          }
        }

        const blob = new Blob(chunks);
        setDownloadProgress(100);
        const objUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(objUrl);
      } else {
        const blob = await res.blob();
        setDownloadProgress(100);
        const objUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(objUrl);
      }
    } catch {
      window.open(fullUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setTimeout(() => {
        setDownloadProgress(null);
        setDownloadingName('');
      }, 900);
    }
  };

  const extractFilename = (u: string, fallback: string) => {
    const clean = u.split('?')[0];
    return clean.split('/').pop() || fallback;
  };

  const resultImages = (result?.output_urls || []).filter((u) => /\.(png|jpe?g|webp)$/i.test(u.split('?')[0]));
  const resultPdfs = (result?.output_urls || []).filter((u) => /\.pdf$/i.test(u.split('?')[0]));
  const totalBytes = files.reduce((acc, f) => acc + f.size, 0);
  const singlePreview = localPreviews[0];

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-zinc-950/90">
      {/* Dedicated App Top Bar */}
      <div className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/95 backdrop-blur-xl px-4 md:px-7 py-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-xs sm:text-sm font-semibold text-zinc-200 cursor-pointer transition-colors"
            >
              <ArrowLeft size={15} />
              <span>Studio Hub</span>
            </button>
            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${activeTool.accent}`}>
              {activeTool.icon}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white leading-tight">{activeTool.name}</h2>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300">
                  {TOOL_DIRECTION_BADGE[activeTool.id] || activeTool.category}
                </span>
              </div>
              <p className="text-xs text-zinc-400">{activeTool.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {appMeta && (
              <span className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-xl border ${appMeta.badgeClass}`}>
                {appMeta.title}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              title="Close application"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Sibling App Tool Switcher Tabs */}
        {siblingTools.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar">
            {siblingTools.map((t) => {
              const isCurrent = t.id === activeTool.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => !isCurrent && onSwitchTool(t)}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-indigo-600/20 border-indigo-500/60 text-indigo-200 shadow-sm'
                      : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700'
                  }`}
                >
                  <span className="scale-75">{t.icon}</span>
                  <span>{t.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={activeTool.accept}
        multiple={activeTool.multiple}
        className="hidden"
        onChange={(e) => {
          handleAddFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Split-Pane Application Body */}
      <div className="flex-1 overflow-y-auto p-4 md:p-7 custom-scrollbar">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT / MAIN WORKBENCH STAGE */}
          <div className="lg:col-span-8 space-y-5">
            {files.length === 0 ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleAddFiles(e.dataTransfer.files);
                }}
                className="relative overflow-hidden rounded-3xl border-2 border-dashed border-zinc-700/80 hover:border-indigo-500 bg-gradient-to-b from-zinc-900/80 to-zinc-950 p-10 md:p-14 text-center cursor-pointer transition-all group shadow-2xl"
              >
                <div className={`w-16 h-16 mx-auto mb-5 rounded-2xl border flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform ${activeTool.accent}`}>
                  <Upload size={30} />
                </div>
                <h3 className="text-xl font-bold text-white">
                  Drop {activeTool.multiple ? 'your files' : 'your file'} to start {activeTool.name}
                </h3>
                <p className="text-sm text-zinc-400 mt-2 max-w-md mx-auto">
                  Click anywhere here or drag &amp; drop from your computer. Files are processed securely in-session.
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs">
                  <span className="px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono">
                    Accepted: {activeTool.accept}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400">
                    Max 25 MB per file
                  </span>
                </div>

                {/* 3-Step Workflow Strip */}
                <div className="mt-8 pt-6 border-t border-zinc-800/80 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left max-w-xl mx-auto">
                  <div className="p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800/80">
                    <div className="text-[11px] font-mono text-indigo-400 font-bold">STEP 01</div>
                    <div className="text-xs font-semibold text-zinc-200 mt-0.5">Upload &amp; Preview</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800/80">
                    <div className="text-[11px] font-mono text-cyan-400 font-bold">STEP 02</div>
                    <div className="text-xs font-semibold text-zinc-200 mt-0.5">Tune in Inspector</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800/80">
                    <div className="text-[11px] font-mono text-emerald-400 font-bold">STEP 03</div>
                    <div className="text-xs font-semibold text-zinc-200 mt-0.5">Export &amp; Download</div>
                  </div>
                </div>
              </div>
            ) : (
              /* ACTIVE FILE WORKBENCH */
              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 overflow-hidden shadow-2xl">
                {/* Workbench Toolbar */}
                <div className="px-5 py-3.5 border-b border-zinc-800 bg-zinc-950/70 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-sm">
                    <span className="font-bold text-white">
                      {files.length} {files.length === 1 ? 'File' : 'Files'} Loaded
                    </span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-mono">
                      {formatBytes(totalBytes)}
                    </span>
                    {singlePreview?.width && singlePreview?.height && (
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono">
                        {singlePreview.width} × {singlePreview.height} px
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-xs font-semibold text-indigo-200 cursor-pointer"
                    >
                      <Plus size={14} />
                      <span>{activeTool.multiple ? 'Add Files' : 'Replace File'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFiles([]);
                        setResult(null);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-rose-400 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Single Image Studio Stage (with live transform & watermark preview) */}
                {!activeTool.multiple && isImageStudioTool && singlePreview?.kind === 'image' ? (
                  <div className="p-6 bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:16px_16px] bg-zinc-950 flex flex-col items-center justify-center min-h-[380px] relative overflow-hidden">
                    <div
                      className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-zinc-800 shadow-2xl bg-zinc-900/40 ${
                        aspectRatio === '1:1'
                          ? 'aspect-square max-h-80'
                          : aspectRatio === '16:9'
                          ? 'aspect-video max-w-lg'
                          : aspectRatio === '4:3'
                          ? 'aspect-[4/3] max-w-md'
                          : aspectRatio === '3:2'
                          ? 'aspect-[3/2] max-w-md'
                          : 'max-h-[380px]'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={singlePreview.url}
                        alt={singlePreview.name}
                        style={{
                          transform: `rotate(${activeTool.id === 'crop_rotate_image' ? imgRotateAngle : 0}deg) scaleX(${
                            activeTool.id === 'crop_rotate_image' && flipH ? -1 : 1
                          }) scaleY(${activeTool.id === 'crop_rotate_image' && flipV ? -1 : 1})`,
                        }}
                        className="max-h-[360px] w-auto object-contain transition-transform duration-300"
                      />
                      {activeTool.id === 'watermark_image' && watermarkText.trim() && (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <span className="-rotate-12 text-2xl sm:text-3xl font-black tracking-widest text-white/35 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] select-none uppercase">
                            {watermarkText}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="mt-3 text-xs text-zinc-400 font-mono">{singlePreview.name}</div>
                  </div>
                ) : !activeTool.multiple && singlePreview?.kind === 'pdf' ? (
                  /* Single PDF Tall Live Stage */
                  <div className="p-4 bg-zinc-950">
                    <iframe
                      title={`Preview: ${singlePreview.name}`}
                      src={`${singlePreview.url}#view=FitH`}
                      className="w-full h-[460px] rounded-2xl border border-zinc-800 bg-white"
                    />
                  </div>
                ) : !activeTool.multiple && singlePreview?.kind === 'doc' && singlePreview.snippet ? (
                  /* Single Office / Text Document Stage */
                  <div className="p-5 bg-zinc-950">
                    <div className="rounded-2xl border border-zinc-300 bg-white text-zinc-800 p-6 max-h-[420px] overflow-y-auto shadow-xl font-sans">
                      <div className="font-bold text-indigo-900 border-b border-zinc-200 pb-2 mb-3 flex items-center justify-between">
                        <span>{singlePreview.name}</span>
                        <span className="text-[11px] font-mono uppercase text-zinc-500">Source Preview</span>
                      </div>
                      <pre className="text-xs sm:text-sm whitespace-pre-wrap leading-relaxed font-sans">
                        {singlePreview.snippet}
                      </pre>
                    </div>
                  </div>
                ) : (
                  /* Multi-File / Archive / Generic Grid (with drag-and-drop reordering) */
                  <div className="p-5">
                    {activeTool.multiple && (
                      <p className="text-xs text-zinc-400 mb-3">
                        Drag cards side-by-side or use the arrows to set the exact processing order.
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                      {files.map((f, idx) => {
                        const prev = localPreviews[idx];
                        return (
                          <div
                            key={`${f.name}-${idx}`}
                            draggable={activeTool.multiple}
                            onDragStart={() => setDragIdx(idx)}
                            onDragOver={(e) => {
                              if (activeTool.multiple) e.preventDefault();
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              if (!activeTool.multiple || dragIdx === null || dragIdx === idx) {
                                setDragIdx(null);
                                return;
                              }
                              setFiles((current) => {
                                const next = [...current];
                                const [moved] = next.splice(dragIdx, 1);
                                next.splice(idx, 0, moved);
                                return next;
                              });
                              setDragIdx(null);
                            }}
                            onDragEnd={() => setDragIdx(null)}
                            className={`rounded-2xl border bg-zinc-950 overflow-hidden flex flex-col transition-all ${
                              dragIdx === idx
                                ? 'border-indigo-400 opacity-60 scale-95'
                                : 'border-zinc-800 hover:border-zinc-600'
                            } ${activeTool.multiple ? 'cursor-grab active:cursor-grabbing' : ''}`}
                          >
                            <div className="px-3 py-2 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1.5">
                                {activeTool.multiple && <GripVertical size={14} className="text-zinc-500 shrink-0" />}
                                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                                  #{idx + 1}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setFiles((curr) => curr.filter((_, i) => i !== idx))}
                                className="p-1 text-zinc-400 hover:text-rose-400 rounded cursor-pointer"
                                title="Remove file"
                              >
                                <X size={14} />
                              </button>
                            </div>

                            <div className="relative h-44 bg-zinc-900/60 flex items-center justify-center overflow-hidden">
                              {prev?.kind === 'pdf' && prev.url ? (
                                <iframe
                                  title={`Front page preview: ${f.name}`}
                                  src={`${prev.url}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                                  className="w-full h-full bg-white pointer-events-none"
                                />
                              ) : prev?.kind === 'image' && prev.url ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img src={prev.url} alt={f.name} className="w-full h-full object-contain p-2" />
                              ) : prev?.kind === 'doc' && prev.snippet ? (
                                <div className="w-full h-full bg-white text-zinc-800 p-3 text-[10px] leading-relaxed overflow-hidden text-left">
                                  <div className="font-bold text-indigo-700 border-b border-zinc-200 pb-1 mb-1 truncate">
                                    {f.name}
                                  </div>
                                  <div className="whitespace-pre-wrap line-clamp-6">{prev.snippet}</div>
                                </div>
                              ) : (
                                <div className="flex flex-col items-center gap-1.5 text-zinc-500">
                                  <FileText size={32} />
                                  <span className="text-xs font-mono uppercase">{f.name.split('.').pop() || 'FILE'}</span>
                                </div>
                              )}
                            </div>

                            <div className="px-3 py-2.5 border-t border-zinc-800 flex items-center justify-between gap-1.5 bg-zinc-950">
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-zinc-100 truncate" title={f.name}>
                                  {f.name}
                                </div>
                                <div className="text-[11px] text-zinc-500">{formatBytes(f.size)}</div>
                              </div>
                              {activeTool.multiple && (
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => moveFile(idx, -1)}
                                    disabled={idx === 0}
                                    className="p-1 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowLeft size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => moveFile(idx, 1)}
                                    disabled={idx === files.length - 1}
                                    className="p-1 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowRight size={14} />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Download Progress Bar */}
            {downloadProgress !== null && (
              <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/40 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-indigo-200 font-semibold truncate">Downloading {downloadingName}...</span>
                  <span className="font-mono text-emerald-400 font-bold">{downloadProgress}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-200"
                    style={{ width: `${downloadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* OUTPUT RESULT STAGE */}
            {result && (
              <div className="p-5 sm:p-6 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 space-y-4 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={22} className="text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-base font-bold text-white">{result.filename}</div>
                      <div className="text-xs sm:text-sm text-emerald-200/85">
                        {result.summary || 'Ready to preview & download.'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {result.download_url &&
                      (result.preview_type === 'pdf' ||
                        result.preview_type === 'image' ||
                        result.preview_type === 'docx' ||
                        result.preview_type === 'code') && (
                        <button
                          onClick={() =>
                            onOpenCanvas({
                              type: result.preview_type || 'pdf',
                              title: result.filename,
                              downloadUrl: result.download_url || undefined,
                              content: docxResultPreview || result.extracted_text || result.summary || result.filename,
                            })
                          }
                          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-cyan-500 text-xs sm:text-sm font-bold text-cyan-300 cursor-pointer"
                        >
                          <Eye size={15} /> Open in Canvas
                        </button>
                      )}
                    {result.download_url && (
                      <button
                        onClick={() => handleDownloadUrl(result.download_url!, result.filename)}
                        disabled={downloadProgress !== null}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold cursor-pointer shadow-lg"
                      >
                        <Download size={15} /> Download
                      </button>
                    )}
                  </div>
                </div>

                {result.preview_type === 'pdf' && result.download_url && (
                  <iframe
                    title={result.filename}
                    src={resolveUrl(result.download_url)}
                    className="w-full h-[460px] rounded-2xl border border-zinc-800 bg-white"
                  />
                )}

                {result.preview_type === 'image' && result.download_url && (
                  <div className="rounded-2xl border border-zinc-800 bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:16px_16px] bg-zinc-950 p-4 flex justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveUrl(result.download_url)}
                      alt={result.filename}
                      className="max-h-96 w-auto rounded-lg object-contain shadow-xl"
                    />
                  </div>
                )}

                {result.preview_type === 'docx' && docxResultPreview && (
                  <div className="rounded-2xl border border-zinc-300 bg-white text-zinc-800 p-6 max-h-96 overflow-y-auto shadow-xl font-sans">
                    <h4 className="text-base font-bold text-indigo-950 border-b border-indigo-200 pb-2 mb-3">
                      {result.filename} — Document Preview
                    </h4>
                    <div className="text-sm whitespace-pre-wrap leading-relaxed">{docxResultPreview}</div>
                  </div>
                )}

                {resultImages.length > 0 && result.preview_type !== 'image' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {resultImages.map((imgUrl, idx) => {
                      const name = extractFilename(imgUrl, `page-${idx + 1}.png`);
                      return (
                        <div key={imgUrl} className="rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden flex flex-col">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={resolveUrl(imgUrl)} alt={name} className="w-full h-48 object-contain bg-zinc-900 p-2" />
                          <div className="px-3 py-2 flex items-center justify-between gap-2 border-t border-zinc-800 text-xs">
                            <span className="text-zinc-300 truncate">{name}</span>
                            <button
                              onClick={() => handleDownloadUrl(imgUrl, name)}
                              className="text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer shrink-0"
                            >
                              Download
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {resultPdfs.length > 0 && result.preview_type !== 'pdf' && (
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-zinc-300">
                      Split PDF Parts ({resultPdfs.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {resultPdfs.map((pdfUrl, idx) => {
                        const name = extractFilename(pdfUrl, `part-${idx + 1}.pdf`);
                        return (
                          <div key={pdfUrl} className="rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden flex flex-col">
                            <iframe
                              title={name}
                              src={`${resolveUrl(pdfUrl)}#page=1&toolbar=0&navpanes=0&view=FitH`}
                              className="w-full h-56 bg-white border-b border-zinc-800"
                            />
                            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                              <span className="text-zinc-200 font-semibold truncate" title={name}>
                                #{idx + 1} • {name}
                              </span>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenCanvas({
                                      type: 'pdf',
                                      title: name,
                                      downloadUrl: pdfUrl,
                                      content: name,
                                    })
                                  }
                                  className="text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer"
                                >
                                  Canvas
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadUrl(pdfUrl, name)}
                                  className="text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer"
                                >
                                  Download
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {result.extracted_text && (
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-zinc-200">Extracted OCR Text</span>
                        <span className="font-mono text-[11px] text-zinc-500">
                          {result.extracted_text.split(/\s+/).filter(Boolean).length} words • {result.extracted_text.length} chars
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(result.extracted_text || '');
                          setCopiedOcr(true);
                          setTimeout(() => setCopiedOcr(false), 2000);
                        }}
                        className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 cursor-pointer font-semibold"
                      >
                        {copiedOcr ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedOcr ? 'Copied' : 'Copy Text'}</span>
                      </button>
                    </div>
                    <pre className="p-4 text-xs sm:text-sm text-zinc-200 whitespace-pre-wrap max-h-80 overflow-y-auto font-mono custom-scrollbar">
                      {result.extracted_text}
                    </pre>
                  </div>
                )}

                {result.output_urls && result.output_urls.length > 1 && resultImages.length === 0 && resultPdfs.length === 0 && (
                  <div className="pt-2 border-t border-emerald-500/20 flex flex-wrap gap-2">
                    {result.output_urls.map((u, idx) => {
                      const name = extractFilename(u, `file-${idx + 1}`);
                      return (
                        <button
                          key={u}
                          onClick={() => handleDownloadUrl(u, name)}
                          className="text-xs px-3 py-1.5 rounded-lg bg-zinc-950/80 border border-zinc-800 hover:border-emerald-400 text-zinc-300 cursor-pointer"
                        >
                          {name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT INSPECTOR / SETTINGS PANEL */}
          <div className="lg:col-span-4 lg:sticky lg:top-28 rounded-3xl border border-zinc-800 bg-zinc-900/75 backdrop-blur-xl p-5 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <SlidersHorizontal size={16} className="text-indigo-400" />
                <span>Inspector &amp; Controls</span>
              </div>
              <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-400">
                {activeTool.category}
              </span>
            </div>

            {/* Tool-specific Inspector Controls */}
            {(activeTool.id === 'pdf_to_images' || activeTool.id === 'docx_to_images') && (
              <div className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2">Image Format</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['png', 'jpg'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setImageFmt(f)}
                        className={`py-2 rounded-xl text-xs font-bold uppercase border cursor-pointer transition-all ${
                          imageFmt === f
                            ? 'bg-indigo-600/25 border-indigo-500 text-indigo-200'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {f === 'png' ? 'PNG (Lossless)' : 'JPG (Compact)'}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2">Resolution (DPI)</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[100, 150, 220].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDpi(d)}
                        className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          dpi === d
                            ? 'bg-cyan-600/25 border-cyan-500 text-cyan-200'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {d} DPI
                      </button>
                    ))}
                  </div>
                </div>
                {activeTool.id === 'pdf_to_images' && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Pages (optional)</label>
                    <input
                      type="text"
                      value={pagesSpec}
                      onChange={(e) => setPagesSpec(e.target.value)}
                      placeholder="all or 1,3-5"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200 text-sm"
                    />
                  </div>
                )}
              </div>
            )}

            {activeTool.id === 'ocr_document' && (
              <div className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2">Scan Quality (DPI)</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[150, 180, 240].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDpi(d)}
                        className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          dpi === d
                            ? 'bg-sky-600/25 border-sky-500 text-sky-200'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {d} DPI
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2">Output Format</label>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      ['txt', 'Plain Text (.txt)'],
                      ['md', 'Markdown (.md)'],
                    ] as const).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setOcrFormat(val)}
                        className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          ocrFormat === val
                            ? 'bg-indigo-600/25 border-indigo-500 text-indigo-200'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTool.id === 'split_pdf' && (
              <div className="space-y-2 text-sm">
                <label className="block text-xs font-semibold text-zinc-400">
                  Page Ranges (e.g. <code>1-3,4-6</code>)
                </label>
                <input
                  type="text"
                  value={rangesSpec}
                  onChange={(e) => setRangesSpec(e.target.value)}
                  placeholder="Blank = split every page"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {['', '1-2,3-4', '1-5'].map((preset) => (
                    <button
                      key={preset || 'every'}
                      type="button"
                      onClick={() => setRangesSpec(preset)}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-amber-500/50 text-zinc-300 cursor-pointer"
                    >
                      {preset || 'Every Page'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(activeTool.id === 'extract_pdf_pages' || activeTool.id === 'remove_pdf_pages') && (
              <div className="space-y-2 text-sm">
                <label className="block text-xs font-semibold text-zinc-400">
                  Pages to {activeTool.id === 'extract_pdf_pages' ? 'Extract' : 'Remove'}
                </label>
                <input
                  type="text"
                  value={pagesSpec}
                  onChange={(e) => setPagesSpec(e.target.value)}
                  placeholder="1,3-5"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {['1', '1-3', '1,3,5'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPagesSpec(preset)}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-cyan-500/50 text-zinc-300 cursor-pointer"
                    >
                      Pages {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTool.id === 'rotate_pdf' && (
              <div className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2">Rotation Angle</label>
                  <div className="grid grid-cols-3 gap-2">
                    {([90, 180, 270] as const).map((deg) => (
                      <button
                        key={deg}
                        type="button"
                        onClick={() => setAngle(deg)}
                        className={`py-2.5 rounded-xl text-xs font-bold border flex items-center justify-center gap-1 cursor-pointer ${
                          angle === deg
                            ? 'bg-orange-600/25 border-orange-500 text-orange-200'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <RotateCw size={13} />
                        <span>{deg}°</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Pages</label>
                  <input
                    type="text"
                    value={pagesSpec}
                    onChange={(e) => setPagesSpec(e.target.value)}
                    placeholder="all or 1,3-4"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                  />
                </div>
              </div>
            )}

            {(activeTool.id === 'watermark_pdf' || activeTool.id === 'watermark_image') && (
              <div className="space-y-2.5 text-sm">
                <label className="block text-xs font-semibold text-zinc-400">Watermark Text</label>
                <input
                  type="text"
                  value={watermarkText}
                  onChange={(e) => setWatermarkText(e.target.value)}
                  placeholder="CONFIDENTIAL"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                />
                <div className="flex flex-wrap gap-1.5">
                  {['CONFIDENTIAL', 'DRAFT', 'INTERNAL ONLY', 'DO NOT COPY'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setWatermarkText(preset)}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-fuchsia-500/50 text-zinc-300 cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTool.id === 'convert_image' && (
              <div className="space-y-2 text-sm">
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Target Format</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['png', 'jpg', 'webp', 'bmp', 'ico', 'tiff'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setTargetImgFormat(fmt)}
                      className={`py-2 rounded-xl text-xs font-bold uppercase border cursor-pointer ${
                        targetImgFormat === fmt
                          ? 'bg-emerald-600/25 border-emerald-500 text-emerald-200'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTool.id === 'crop_rotate_image' && (
              <div className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2">Rotate</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([0, 90, 180, 270] as const).map((deg) => (
                      <button
                        key={deg}
                        type="button"
                        onClick={() => setImgRotateAngle(deg)}
                        className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          imgRotateAngle === deg
                            ? 'bg-cyan-600/25 border-cyan-500 text-cyan-200'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {deg}°
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2">Flip</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFlipH((v) => !v)}
                      className={`py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                        flipH
                          ? 'bg-cyan-600/25 border-cyan-500 text-cyan-200'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <FlipHorizontal size={14} /> Horizontal
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlipV((v) => !v)}
                      className={`py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                        flipV
                          ? 'bg-cyan-600/25 border-cyan-500 text-cyan-200'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <FlipVertical size={14} /> Vertical
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-2">Aspect Ratio Crop</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['original', '1:1', '16:9', '4:3', '3:2'] as const).map((ratio) => (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => setAspectRatio(ratio)}
                        className={`py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                          aspectRatio === ratio
                            ? 'bg-indigo-600/25 border-indigo-500 text-indigo-200'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {ratio === 'original' ? 'Original' : ratio}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTool.id === 'compress_image' && (
              <div className="space-y-4 text-sm">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-zinc-400">Quality (min 30%)</label>
                    <span className="text-xs font-mono font-bold text-emerald-400">{imgQuality}%</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={95}
                    value={imgQuality}
                    onChange={(e) => setImgQuality(Math.max(30, Number(e.target.value)))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                  <div className="grid grid-cols-3 gap-1.5 mt-2">
                    {[
                      [45, 'Compact 45%'],
                      [75, 'Balanced 75%'],
                      [90, 'High 90%'],
                    ].map(([q, lbl]) => (
                      <button
                        key={String(q)}
                        type="button"
                        onClick={() => setImgQuality(Number(q))}
                        className="py-1 rounded-lg text-[11px] bg-zinc-950 border border-zinc-800 hover:border-emerald-500/50 text-zinc-300 cursor-pointer"
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Width (px)</label>
                    <input
                      type="number"
                      min={1}
                      value={targetWidth}
                      onChange={(e) => setTargetWidth(e.target.value)}
                      placeholder="Auto"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Height (px)</label>
                    <input
                      type="number"
                      min={1}
                      value={targetHeight}
                      onChange={(e) => setTargetHeight(e.target.value)}
                      placeholder="Auto"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                    />
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepAspectRatio}
                    onChange={(e) => setKeepAspectRatio(e.target.checked)}
                    className="accent-indigo-500"
                  />
                  <span>Keep aspect ratio</span>
                </label>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Output Format</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['auto', 'jpg', 'png', 'webp'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setCompressImgFmt(fmt)}
                        className={`py-1.5 rounded-xl text-xs font-bold uppercase border cursor-pointer ${
                          compressImgFmt === fmt
                            ? 'bg-emerald-600/25 border-emerald-500 text-emerald-200'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTool.id === 'resize_image' && (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Width (px)</label>
                    <input
                      type="number"
                      min={1}
                      value={targetWidth}
                      onChange={(e) => setTargetWidth(e.target.value)}
                      placeholder="800"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Height (px)</label>
                    <input
                      type="number"
                      min={1}
                      value={targetHeight}
                      onChange={(e) => setTargetHeight(e.target.value)}
                      placeholder="600"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ['1920', '1080', '1080p HD'],
                    ['1280', '720', '720p'],
                    ['1080', '1080', '1080×1080'],
                    ['800', '600', '800×600'],
                  ].map(([w, h, lbl]) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => {
                        setTargetWidth(w);
                        setTargetHeight(h);
                      }}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-cyan-500/50 text-zinc-300 cursor-pointer"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepAspectRatio}
                    onChange={(e) => setKeepAspectRatio(e.target.checked)}
                    className="accent-indigo-500"
                  />
                  <span>Keep aspect ratio</span>
                </label>
              </div>
            )}

            {activeTool.id === 'compress_docx' && (
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-400">Embedded Media Quality</label>
                  <span className="text-xs font-mono font-bold text-indigo-400">{docxQuality}%</span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={95}
                  value={docxQuality}
                  onChange={(e) => setDocxQuality(Math.max(35, Number(e.target.value)))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
                <p className="text-[11px] text-zinc-500">Minimum 35% quality floor enforced to keep text &amp; diagrams legible.</p>
              </div>
            )}

            {(activeTool.id === 'protect_pdf' || activeTool.id === 'unlock_pdf') && (
              <div className="space-y-2 text-sm">
                <label className="block text-xs font-semibold text-zinc-400">PDF Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={pdfPassword}
                    onChange={(e) => setPdfPassword(e.target.value)}
                    placeholder={activeTool.id === 'protect_pdf' ? 'Enter password to lock PDF' : 'Enter password to unlock PDF'}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-3 pr-10 py-2 text-zinc-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {activeTool.id === 'redact_pdf' && (
              <div className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                    Keywords / Phrases (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={redactKeywords}
                    onChange={(e) => setRedactKeywords(e.target.value)}
                    placeholder="e.g. Confidential, John Doe"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                  />
                </div>
                <div className="space-y-2 pt-1">
                  <label className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 cursor-pointer">
                    <span className="text-xs text-zinc-300">Auto-redact email addresses</span>
                    <input
                      type="checkbox"
                      checked={redactEmails}
                      onChange={(e) => setRedactEmails(e.target.checked)}
                      className="accent-amber-500"
                    />
                  </label>
                  <label className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 cursor-pointer">
                    <span className="text-xs text-zinc-300">Auto-redact phone numbers</span>
                    <input
                      type="checkbox"
                      checked={redactPhones}
                      onChange={(e) => setRedactPhones(e.target.checked)}
                      className="accent-amber-500"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Summary Card for Zero-Option Tools */}
            {[
              'merge_pdfs',
              'pdf_to_docx',
              'docx_to_pdf',
              'office_to_pdf',
              'compress_pdf',
              'add_page_numbers_pdf',
              'images_to_pdf',
              'csv_to_excel',
              'excel_to_csv',
              'json_to_excel',
              'excel_to_json',
              'create_zip',
              'extract_zip',
            ].includes(activeTool.id) && (
              <div className="p-3.5 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-zinc-200">
                  <Sparkles size={14} className="text-indigo-400" />
                  <span>Automatic Pipeline</span>
                </div>
                <p className="text-zinc-400 leading-relaxed">
                  {activeTool.id === 'merge_pdfs'
                    ? 'PDFs are combined in the exact #1, #2, #3 order shown on the stage.'
                    : activeTool.id === 'images_to_pdf'
                    ? 'Images are auto-scaled and combined into clean PDF pages in your chosen order.'
                    : 'No extra configuration needed — upload your file(s) and click Run below.'}
                </p>
              </div>
            )}

            {/* Task Execution Progress Bar */}
            {(isProcessing || taskProgress > 0) && !result && (
              <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-300 font-medium">{taskStage || 'Processing...'}</span>
                  <span className="font-mono text-cyan-400 font-bold">{taskProgress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300"
                    style={{ width: `${taskProgress}%` }}
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs sm:text-sm text-rose-300">
                {errorMsg}
              </div>
            )}

            <button
              onClick={handleRunUtility}
              disabled={isProcessing || files.length === 0}
              className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-sm font-bold shadow-lg disabled:opacity-40 cursor-pointer active:scale-[0.99] transition-all"
            >
              {isProcessing ? <Loader2 size={17} className="animate-spin" /> : <Wrench size={17} />}
              <span>{isProcessing ? 'Processing...' : `Run ${activeTool.name}`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
