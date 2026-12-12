"use client";
import React, { useState, useRef } from 'react';
import {
  Wrench, FileImage, FileText, FileSpreadsheet, Files, Scissors,
  FileOutput, Trash2, RotateCw, Minimize2, Stamp, Hash,
  Upload, Loader2, Download, Eye, ArrowUp, ArrowDown, X, Menu, CheckCircle2,
  Lock, Unlock, ShieldAlert, FileJson, FileArchive, Crop
} from 'lucide-react';
import { CanvasArtifact } from './CanvasPanel';

export type UtilityCategory = 'all' | 'compression' | 'images' | 'security' | 'data' | 'convert' | 'organize' | 'edit';

interface UtilityToolDef {
  id: string;
  name: string;
  description: string;
  category: Exclude<UtilityCategory, 'all'>;
  accept: string;
  multiple: boolean;
  icon: React.ReactNode;
  accent: string;
}

const UTILITY_TOOLS: UtilityToolDef[] = [
  {
    id: 'merge_pdfs',
    name: 'Merge PDF',
    description: 'Combine multiple PDF files into one unified document in any order.',
    category: 'organize',
    accept: '.pdf,application/pdf',
    multiple: true,
    icon: <Files size={20} />,
    accent: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
  },
  {
    id: 'split_pdf',
    name: 'Split PDF',
    description: 'Split a PDF into individual pages or custom page ranges (e.g. 1-3,4-6).',
    category: 'organize',
    accept: '.pdf,application/pdf',
    multiple: false,
    icon: <Scissors size={20} />,
    accent: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  },
  {
    id: 'extract_pdf_pages',
    name: 'Extract Pages',
    description: 'Pull specific pages (e.g. 1,3-5) out of a PDF into a new file.',
    category: 'organize',
    accept: '.pdf,application/pdf',
    multiple: false,
    icon: <FileOutput size={20} />,
    accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
  },
  {
    id: 'remove_pdf_pages',
    name: 'Remove Pages',
    description: 'Delete unwanted pages from a PDF and keep the rest.',
    category: 'organize',
    accept: '.pdf,application/pdf',
    multiple: false,
    icon: <Trash2 size={20} />,
    accent: 'text-red-400 bg-red-500/10 border-red-500/30',
  },
  {
    id: 'pdf_to_images',
    name: 'PDF to Image',
    description: 'Render PDF pages into crisp PNG or JPG images.',
    category: 'convert',
    accept: '.pdf,application/pdf',
    multiple: false,
    icon: <FileImage size={20} />,
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  },
  {
    id: 'images_to_pdf',
    name: 'Image to PDF',
    description: 'Convert PNG, JPG, or WEBP images into a single PDF document.',
    category: 'convert',
    accept: 'image/*',
    multiple: true,
    icon: <FileImage size={20} />,
    accent: 'text-teal-400 bg-teal-500/10 border-teal-500/30',
  },
  {
    id: 'pdf_to_docx',
    name: 'PDF to DOCX',
    description: 'Convert a PDF into an editable Microsoft Word (.docx) file.',
    category: 'convert',
    accept: '.pdf,application/pdf',
    multiple: false,
    icon: <FileText size={20} />,
    accent: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
  },
  {
    id: 'docx_to_pdf',
    name: 'DOCX to PDF',
    description: 'Convert a Word (.docx) document into a styled PDF.',
    category: 'convert',
    accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    multiple: false,
    icon: <FileText size={20} />,
    accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30',
  },
  {
    id: 'docx_to_images',
    name: 'DOCX to Image',
    description: 'Render Word (.docx) document pages into PNG or JPG images.',
    category: 'convert',
    accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    multiple: false,
    icon: <FileImage size={20} />,
    accent: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
  },
  {
    id: 'office_to_pdf',
    name: 'Excel / PPT / Text to PDF',
    description: 'Convert .xlsx, .csv, .pptx, .md, or .txt files into PDF.',
    category: 'convert',
    accept: '.xlsx,.xlsm,.csv,.pptx,.docx,.txt,.md',
    multiple: false,
    icon: <FileSpreadsheet size={20} />,
    accent: 'text-violet-400 bg-violet-500/10 border-violet-500/30',
  },
  {
    id: 'compress_image',
    name: 'Compress & Resize Image',
    description: 'Compress PNG/JPG/WEBP and edit pixel size (min 30% quality floor enforced).',
    category: 'compression',
    accept: 'image/*',
    multiple: false,
    icon: <Minimize2 size={20} />,
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  },
  {
    id: 'resize_image',
    name: 'Resize Image (Pixels)',
    description: 'Change exact image width & height in pixels while keeping high quality.',
    category: 'compression',
    accept: 'image/*',
    multiple: false,
    icon: <FileImage size={20} />,
    accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
  },
  {
    id: 'compress_pdf',
    name: 'Compress PDF',
    description: 'Shrink PDF file size while keeping readable quality.',
    category: 'compression',
    accept: '.pdf,application/pdf',
    multiple: false,
    icon: <Minimize2 size={20} />,
    accent: 'text-lime-400 bg-lime-500/10 border-lime-500/30',
  },
  {
    id: 'compress_docx',
    name: 'Compress DOCX',
    description: 'Reduce Word (.docx) file size by optimizing embedded images & archive.',
    category: 'compression',
    accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    multiple: false,
    icon: <FileText size={20} />,
    accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30',
  },
  {
    id: 'rotate_pdf',
    name: 'Rotate PDF',
    description: 'Rotate all or selected PDF pages by 90°, 180°, or 270°.',
    category: 'edit',
    accept: '.pdf,application/pdf',
    multiple: false,
    icon: <RotateCw size={20} />,
    accent: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
  },
  {
    id: 'watermark_pdf',
    name: 'Watermark PDF',
    description: 'Stamp a diagonal custom watermark across every PDF page.',
    category: 'edit',
    accept: '.pdf,application/pdf',
    multiple: false,
    icon: <Stamp size={20} />,
    accent: 'text-fuchsia-400 bg-fuchsia-500/10 border-fuchsia-500/30',
  },
  {
    id: 'add_page_numbers_pdf',
    name: 'Page Numbers',
    description: 'Add clean "Page X of Y" footers to every PDF page.',
    category: 'edit',
    accept: '.pdf,application/pdf',
    multiple: false,
    icon: <Hash size={20} />,
    accent: 'text-pink-400 bg-pink-500/10 border-pink-500/30',
  },
  {
    id: 'protect_pdf',
    name: 'Protect / Lock PDF',
    description: 'Encrypt a PDF with password protection.',
    category: 'security',
    accept: '.pdf,application/pdf',
    multiple: false,
    icon: <Lock size={20} />,
    accent: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
  },
  {
    id: 'unlock_pdf',
    name: 'Unlock PDF',
    description: 'Remove password protection from an encrypted PDF.',
    category: 'security',
    accept: '.pdf,application/pdf',
    multiple: false,
    icon: <Unlock size={20} />,
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  },
  {
    id: 'redact_pdf',
    name: 'Redact Sensitive Text',
    description: 'Permanently black out keywords, emails, or phone numbers in a PDF.',
    category: 'security',
    accept: '.pdf,application/pdf',
    multiple: false,
    icon: <ShieldAlert size={20} />,
    accent: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  },
  {
    id: 'csv_to_excel',
    name: 'CSV to Excel',
    description: 'Convert a CSV file into an Excel (.xlsx) workbook.',
    category: 'data',
    accept: '.csv,text/csv',
    multiple: false,
    icon: <FileSpreadsheet size={20} />,
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  },
  {
    id: 'excel_to_csv',
    name: 'Excel to CSV',
    description: 'Export Excel (.xlsx/.xlsm) sheets to CSV or a ZIP of CSVs.',
    category: 'data',
    accept: '.xlsx,.xlsm',
    multiple: false,
    icon: <FileSpreadsheet size={20} />,
    accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
  },
  {
    id: 'json_to_excel',
    name: 'JSON to Excel',
    description: 'Convert structured JSON records into an Excel (.xlsx) workbook.',
    category: 'data',
    accept: '.json,application/json',
    multiple: false,
    icon: <FileJson size={20} />,
    accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30',
  },
  {
    id: 'excel_to_json',
    name: 'Excel to JSON',
    description: 'Convert Excel (.xlsx/.xlsm) sheets into structured JSON.',
    category: 'data',
    accept: '.xlsx,.xlsm',
    multiple: false,
    icon: <FileJson size={20} />,
    accent: 'text-violet-400 bg-violet-500/10 border-violet-500/30',
  },
  {
    id: 'create_zip',
    name: 'Create ZIP Archive',
    description: 'Bundle multiple uploaded files into a single compressed .zip.',
    category: 'data',
    accept: '*/*',
    multiple: true,
    icon: <FileArchive size={20} />,
    accent: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
  },
  {
    id: 'extract_zip',
    name: 'Extract ZIP Archive',
    description: 'Safely unpack files from an uploaded .zip archive.',
    category: 'data',
    accept: '.zip,application/zip',
    multiple: false,
    icon: <FileArchive size={20} />,
    accent: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
  },
  {
    id: 'convert_image',
    name: 'Convert Image Format',
    description: 'Convert between PNG, JPG, WEBP, BMP, ICO, and TIFF.',
    category: 'images',
    accept: 'image/*',
    multiple: false,
    icon: <FileImage size={20} />,
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  },
  {
    id: 'crop_rotate_image',
    name: 'Crop & Rotate Image',
    description: 'Rotate, flip horizontally/vertically, or crop to 1:1 / 16:9 / 4:3.',
    category: 'images',
    accept: 'image/*',
    multiple: false,
    icon: <Crop size={20} />,
    accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
  },
  {
    id: 'watermark_image',
    name: 'Watermark Image',
    description: 'Stamp a clean custom text watermark onto an image.',
    category: 'images',
    accept: 'image/*',
    multiple: false,
    icon: <Stamp size={20} />,
    accent: 'text-fuchsia-400 bg-fuchsia-500/10 border-fuchsia-500/30',
  },
];

interface UtilityResult {
  filename: string;
  download_url?: string | null;
  output_urls?: string[];
  preview_type?: 'pdf' | 'docx' | 'image' | 'binary';
  summary?: string;
}

interface UtilitySectionProps {
  token: string;
  cleanApiUrl: () => string;
  onOpenMobileSidebar: () => void;
  onOpenCanvas: (artifact: CanvasArtifact) => void;
  initialCategory?: UtilityCategory;
  onCategoryChange?: (cat: UtilityCategory) => void;
}

export default function UtilitySection({
  token,
  cleanApiUrl,
  onOpenMobileSidebar,
  onOpenCanvas,
  initialCategory = 'all',
  onCategoryChange,
}: UtilitySectionProps) {
  const [category, setCategory] = useState<UtilityCategory>(initialCategory);
  const [selectedTool, setSelectedTool] = useState<UtilityToolDef>(UTILITY_TOOLS[0]);
  const [files, setFiles] = useState<File[]>([]);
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
  const [redactKeywords, setRedactKeywords] = useState('');
  const [redactEmails, setRedactEmails] = useState(true);
  const [redactPhones, setRedactPhones] = useState(false);
  const [targetImgFormat, setTargetImgFormat] = useState<'png' | 'jpg' | 'webp' | 'bmp' | 'ico' | 'tiff'>('png');
  const [imgRotateAngle, setImgRotateAngle] = useState<0 | 90 | 180 | 270>(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<'original' | '1:1' | '16:9' | '4:3' | '3:2'>('original');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<UtilityResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    setCategory(initialCategory);
    const firstInCat = initialCategory === 'all'
      ? UTILITY_TOOLS[0]
      : UTILITY_TOOLS.find((t) => t.category === initialCategory);
    if (firstInCat) {
      setSelectedTool(firstInCat);
      setFiles([]);
      setResult(null);
      setErrorMsg(null);
    }
  }, [initialCategory]);

  const visibleTools =
    category === 'all' ? UTILITY_TOOLS : UTILITY_TOOLS.filter((t) => t.category === category);

  const selectTool = (tool: UtilityToolDef) => {
    setSelectedTool(tool);
    setFiles([]);
    setResult(null);
    setErrorMsg(null);
  };

  const handleAddFiles = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;
    const arr = Array.from(incoming);
    setFiles((prev) => (selectedTool.multiple ? [...prev, ...arr] : [arr[0]]));
    setResult(null);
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
    if (selectedTool.id === 'merge_pdfs' && files.length < 2) {
      setErrorMsg('Please add at least 2 PDF files to merge.');
      return;
    }

    setIsProcessing(true);
    setErrorMsg(null);
    setResult(null);

    const options: Record<string, unknown> = {};
    if (selectedTool.id === 'pdf_to_images') {
      options.fmt = imageFmt;
      options.dpi = dpi;
      if (pagesSpec.trim() && pagesSpec.trim() !== 'all') options.pages = pagesSpec.trim();
    } else if (selectedTool.id === 'docx_to_images') {
      options.fmt = imageFmt;
      options.dpi = dpi;
    } else if (selectedTool.id === 'split_pdf') {
      if (rangesSpec.trim()) options.ranges = rangesSpec.trim();
    } else if (selectedTool.id === 'extract_pdf_pages' || selectedTool.id === 'remove_pdf_pages') {
      options.pages = pagesSpec.trim() || '1';
    } else if (selectedTool.id === 'rotate_pdf') {
      options.angle = angle;
      options.pages = pagesSpec.trim() || 'all';
    } else if (selectedTool.id === 'watermark_pdf') {
      options.watermark_text = watermarkText.trim() || 'CONFIDENTIAL';
    } else if (selectedTool.id === 'compress_image') {
      options.quality = Math.max(30, Math.min(95, imgQuality));
      if (targetWidth.trim()) options.target_width = Math.max(1, Number(targetWidth));
      if (targetHeight.trim()) options.target_height = Math.max(1, Number(targetHeight));
      options.keep_aspect_ratio = keepAspectRatio;
      options.output_format = compressImgFmt;
    } else if (selectedTool.id === 'resize_image') {
      options.target_width = Math.max(1, Number(targetWidth) || 800);
      options.target_height = Math.max(1, Number(targetHeight) || 600);
      options.keep_aspect_ratio = keepAspectRatio;
    } else if (selectedTool.id === 'compress_docx') {
      options.image_quality = Math.max(35, Math.min(95, docxQuality));
    } else if (selectedTool.id === 'protect_pdf' || selectedTool.id === 'unlock_pdf') {
      if (!pdfPassword.trim()) {
        setErrorMsg('Please enter a password.');
        setIsProcessing(false);
        return;
      }
      options.password = pdfPassword;
    } else if (selectedTool.id === 'redact_pdf') {
      options.keywords = redactKeywords;
      options.redact_emails = redactEmails;
      options.redact_phones = redactPhones;
    } else if (selectedTool.id === 'convert_image') {
      options.target_format = targetImgFormat;
    } else if (selectedTool.id === 'crop_rotate_image') {
      options.rotate_angle = imgRotateAngle;
      options.flip_horizontal = flipH;
      options.flip_vertical = flipV;
      options.aspect_ratio = aspectRatio;
    } else if (selectedTool.id === 'watermark_image') {
      options.watermark_text = watermarkText.trim() || 'CONFIDENTIAL';
    }

    const formData = new FormData();
    formData.append('tool', selectedTool.id);
    formData.append('options', JSON.stringify(options));
    files.forEach((f) => formData.append('files', f));

    try {
      const res = await fetch(`${cleanApiUrl()}/tools/utility/run`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.detail || `Processing failed (${res.status}).`);
      } else {
        setResult(data);
      }
    } catch {
      setErrorMsg('Network error connecting to backend MCP utility service.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadUrl = async (urlPath: string, filename: string) => {
    try {
      const res = await fetch(`${cleanApiUrl()}${urlPath}`);
      if (res.ok) {
        const blob = await res.blob();
        const objUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(objUrl);
        return;
      }
    } catch {
      /* fallback */
    }
    window.open(`${cleanApiUrl()}${urlPath}`, '_blank');
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-xl px-4 md:px-7 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileSidebar}
            className="md:hidden p-2 -ml-1 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 cursor-pointer"
            title="Open sidebar"
          >
            <Menu size={20} />
          </button>
          <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <Wrench size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-white leading-tight">Document Utility Suite</h2>
            <p className="text-xs text-zinc-400">
              iLovePDF-style conversions &amp; PDF tools powered by MCP Server
            </p>
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap items-center gap-1.5 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800 text-xs">
          {([
            ['all', 'All Tools'],
            ['compression', 'Compression'],
            ['images', 'Image Tools'],
            ['security', 'PDF Security'],
            ['data', 'Data & ZIP'],
            ['organize', 'PDF Organize'],
            ['convert', 'Convert'],
            ['edit', 'Edit PDF'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => {
                setCategory(key);
                onCategoryChange?.(key);
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                category === key ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Body */}
      <div className="flex-1 overflow-y-auto p-4 md:p-7 space-y-6 custom-scrollbar">
        {/* Tool Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {visibleTools.map((tool) => {
            const active = selectedTool.id === tool.id;
            return (
              <button
                key={tool.id}
                onClick={() => selectTool(tool)}
                className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2 ${
                  active
                    ? 'bg-zinc-900 border-indigo-500 shadow-lg ring-1 ring-indigo-500/40'
                    : 'bg-zinc-900/50 border-zinc-800/80 hover:border-zinc-600 hover:bg-zinc-900/80'
                }`}
              >
                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${tool.accent}`}>
                  {tool.icon}
                </div>
                <div>
                  <div className="text-sm font-bold text-white leading-snug">{tool.name}</div>
                  <p className="text-[11px] text-zinc-400 line-clamp-2 mt-0.5">{tool.description}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Tool Runner Card */}
        <div className="max-w-4xl mx-auto rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 md:p-6 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${selectedTool.accent}`}>
                {selectedTool.icon}
              </div>
              <div>
                <h3 className="text-base font-bold text-white">{selectedTool.name}</h3>
                <p className="text-xs text-zinc-400">{selectedTool.description}</p>
              </div>
            </div>
            <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-cyan-400">
              MCP: {selectedTool.id}
            </span>
          </div>

          {/* Dropzone */}
          <input
            ref={fileInputRef}
            type="file"
            accept={selectedTool.accept}
            multiple={selectedTool.multiple}
            className="hidden"
            onChange={(e) => {
              handleAddFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleAddFiles(e.dataTransfer.files);
            }}
            className="border-2 border-dashed border-zinc-700 hover:border-indigo-500 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-zinc-950/50"
          >
            <Upload size={26} className="mx-auto text-indigo-400 mb-2" />
            <p className="text-sm font-semibold text-zinc-200">
              Click or drag &amp; drop {selectedTool.multiple ? 'files' : 'a file'} here
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Accepted: {selectedTool.accept} {selectedTool.multiple ? '• Multiple files supported' : ''}
            </p>
          </div>

          {/* Selected Files List */}
          {files.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-zinc-400">
                Selected File{files.length > 1 ? 's' : ''} ({files.length})
              </div>
              <div className="space-y-1.5">
                {files.map((f, idx) => (
                  <div
                    key={`${f.name}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-zinc-500">{idx + 1}.</span>
                      <span className="text-zinc-200 font-medium truncate">{f.name}</span>
                      <span className="text-zinc-500 shrink-0">({Math.max(1, Math.round(f.size / 1024))} KB)</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {selectedTool.multiple && (
                        <>
                          <button
                            onClick={() => moveFile(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                            title="Move up"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            onClick={() => moveFile(idx, 1)}
                            disabled={idx === files.length - 1}
                            className="p-1 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                            title="Move down"
                          >
                            <ArrowDown size={13} />
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-zinc-400 hover:text-rose-400 cursor-pointer"
                        title="Remove"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tool-specific Options */}
          {(selectedTool.id === 'pdf_to_images' || selectedTool.id === 'docx_to_images') && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">Image Format</label>
                <select
                  value={imageFmt}
                  onChange={(e) => setImageFmt(e.target.value as 'png' | 'jpg')}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                >
                  <option value="png">PNG (Lossless)</option>
                  <option value="jpg">JPG (Compact)</option>
                </select>
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Resolution (DPI)</label>
                <select
                  value={dpi}
                  onChange={(e) => setDpi(Number(e.target.value))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                >
                  <option value={100}>100 DPI (Fast)</option>
                  <option value={150}>150 DPI (Standard)</option>
                  <option value={220}>220 DPI (High)</option>
                </select>
              </div>
              {selectedTool.id === 'pdf_to_images' && (
                <div>
                  <label className="block text-zinc-400 mb-1">Pages (optional)</label>
                  <input
                    type="text"
                    value={pagesSpec}
                    onChange={(e) => setPagesSpec(e.target.value)}
                    placeholder="all or 1,3-5"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                  />
                </div>
              )}
            </div>
          )}

          {selectedTool.id === 'split_pdf' && (
            <div className="text-xs">
              <label className="block text-zinc-400 mb-1">
                Page Ranges (comma-separated, e.g. <code>1-3,4-6</code> — leave blank to split every page)
              </label>
              <input
                type="text"
                value={rangesSpec}
                onChange={(e) => setRangesSpec(e.target.value)}
                placeholder="1-3,4-6 (blank = split every page)"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
              />
            </div>
          )}

          {(selectedTool.id === 'extract_pdf_pages' || selectedTool.id === 'remove_pdf_pages') && (
            <div className="text-xs">
              <label className="block text-zinc-400 mb-1">
                Pages to {selectedTool.id === 'extract_pdf_pages' ? 'Extract' : 'Remove'} (e.g. <code>1,3-5</code>)
              </label>
              <input
                type="text"
                value={pagesSpec}
                onChange={(e) => setPagesSpec(e.target.value)}
                placeholder="1,3-5"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
              />
            </div>
          )}

          {selectedTool.id === 'rotate_pdf' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">Rotation Angle</label>
                <select
                  value={angle}
                  onChange={(e) => setAngle(Number(e.target.value) as 90 | 180 | 270)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                >
                  <option value={90}>90° Clockwise</option>
                  <option value={180}>180° Flip</option>
                  <option value={270}>270° (90° Counter-Clockwise)</option>
                </select>
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Pages (<code>all</code> or <code>1,3-4</code>)</label>
                <input
                  type="text"
                  value={pagesSpec}
                  onChange={(e) => setPagesSpec(e.target.value)}
                  placeholder="all"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                />
              </div>
            </div>
          )}

          {(selectedTool.id === 'watermark_pdf' || selectedTool.id === 'watermark_image') && (
            <div className="text-xs">
              <label className="block text-zinc-400 mb-1">Watermark Text</label>
              <input
                type="text"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                placeholder="CONFIDENTIAL"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
              />
            </div>
          )}

          {selectedTool.id === 'convert_image' && (
            <div className="text-xs">
              <label className="block text-zinc-400 mb-1">Target Image Format</label>
              <select
                value={targetImgFormat}
                onChange={(e) => setTargetImgFormat(e.target.value as 'png' | 'jpg' | 'webp' | 'bmp' | 'ico' | 'tiff')}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
              >
                <option value="png">PNG</option>
                <option value="jpg">JPG</option>
                <option value="webp">WEBP</option>
                <option value="bmp">BMP</option>
                <option value="ico">ICO (Favicon)</option>
                <option value="tiff">TIFF</option>
              </select>
            </div>
          )}

          {selectedTool.id === 'crop_rotate_image' && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1">Rotate Angle</label>
                  <select
                    value={imgRotateAngle}
                    onChange={(e) => setImgRotateAngle(Number(e.target.value) as 0 | 90 | 180 | 270)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                  >
                    <option value={0}>0° (No rotation)</option>
                    <option value={90}>90° Clockwise</option>
                    <option value={180}>180° Flip</option>
                    <option value={270}>270° Counter-Clockwise</option>
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Aspect Ratio Crop</label>
                  <select
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value as 'original' | '1:1' | '16:9' | '4:3' | '3:2')}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                  >
                    <option value="original">Original (no crop)</option>
                    <option value="1:1">1:1 (Square)</option>
                    <option value="16:9">16:9 (Widescreen)</option>
                    <option value="4:3">4:3 (Standard)</option>
                    <option value="3:2">3:2 (Photo)</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-2 text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={flipH}
                    onChange={(e) => setFlipH(e.target.checked)}
                    className="accent-cyan-500"
                  />
                  <span>Flip Horizontal</span>
                </label>
                <label className="inline-flex items-center gap-2 text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={flipV}
                    onChange={(e) => setFlipV(e.target.checked)}
                    className="accent-cyan-500"
                  />
                  <span>Flip Vertical</span>
                </label>
              </div>
            </div>
          )}

          {selectedTool.id === 'compress_image' && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1">
                    Quality: <strong className="text-emerald-400">{imgQuality}%</strong> (min 30%)
                  </label>
                  <input
                    type="range"
                    min={30}
                    max={95}
                    value={imgQuality}
                    onChange={(e) => setImgQuality(Math.max(30, Number(e.target.value)))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Width (px, optional)</label>
                  <input
                    type="number"
                    min={1}
                    value={targetWidth}
                    onChange={(e) => setTargetWidth(e.target.value)}
                    placeholder="Original width"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Height (px, optional)</label>
                  <input
                    type="number"
                    min={1}
                    value={targetHeight}
                    onChange={(e) => setTargetHeight(e.target.value)}
                    placeholder="Original height"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepAspectRatio}
                    onChange={(e) => setKeepAspectRatio(e.target.checked)}
                    className="accent-indigo-500"
                  />
                  <span>Keep aspect ratio</span>
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400">Format:</span>
                  <select
                    value={compressImgFmt}
                    onChange={(e) => setCompressImgFmt(e.target.value as 'auto' | 'jpg' | 'png' | 'webp')}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-zinc-200"
                  >
                    <option value="auto">Auto (keep original)</option>
                    <option value="jpg">JPG</option>
                    <option value="png">PNG</option>
                    <option value="webp">WEBP</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {selectedTool.id === 'resize_image' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs items-end">
              <div>
                <label className="block text-zinc-400 mb-1">Target Width (px)</label>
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
                <label className="block text-zinc-400 mb-1">Target Height (px)</label>
                <input
                  type="number"
                  min={1}
                  value={targetHeight}
                  onChange={(e) => setTargetHeight(e.target.value)}
                  placeholder="600"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-zinc-300 py-2 cursor-pointer">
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

          {selectedTool.id === 'compress_docx' && (
            <div className="text-xs">
              <label className="block text-zinc-400 mb-1">
                Embedded Media Quality: <strong className="text-indigo-400">{docxQuality}%</strong> (min 35%)
              </label>
              <input
                type="range"
                min={35}
                max={95}
                value={docxQuality}
                onChange={(e) => setDocxQuality(Math.max(35, Number(e.target.value)))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
            </div>
          )}

          {(selectedTool.id === 'protect_pdf' || selectedTool.id === 'unlock_pdf') && (
            <div className="text-xs">
              <label className="block text-zinc-400 mb-1">PDF Password</label>
              <input
                type="password"
                value={pdfPassword}
                onChange={(e) => setPdfPassword(e.target.value)}
                placeholder={selectedTool.id === 'protect_pdf' ? 'Enter password to lock PDF' : 'Enter password to unlock PDF'}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
              />
            </div>
          )}

          {selectedTool.id === 'redact_pdf' && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">
                  Keywords / Phrases to Redact (comma-separated, optional)
                </label>
                <input
                  type="text"
                  value={redactKeywords}
                  onChange={(e) => setRedactKeywords(e.target.value)}
                  placeholder="e.g. Confidential, John Doe, 123-45-6789"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-zinc-200"
                />
              </div>
              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-2 text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={redactEmails}
                    onChange={(e) => setRedactEmails(e.target.checked)}
                    className="accent-amber-500"
                  />
                  <span>Auto-redact email addresses</span>
                </label>
                <label className="inline-flex items-center gap-2 text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={redactPhones}
                    onChange={(e) => setRedactPhones(e.target.checked)}
                    className="accent-amber-500"
                  />
                  <span>Auto-redact phone numbers</span>
                </label>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end">
            <button
              onClick={handleRunUtility}
              disabled={isProcessing || files.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-sm font-bold shadow-lg disabled:opacity-40 cursor-pointer active:scale-95 transition-all"
            >
              {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <Wrench size={16} />}
              <span>{isProcessing ? 'Processing...' : `Run ${selectedTool.name}`}</span>
            </button>
          </div>

          {/* Result Card */}
          {result && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-white">{result.filename}</div>
                    <div className="text-xs text-emerald-200/80">{result.summary || 'Ready to download.'}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {result.download_url && (result.preview_type === 'pdf' || result.preview_type === 'image' || result.preview_type === 'docx') && (
                    <button
                      onClick={() =>
                        onOpenCanvas({
                          type: result.preview_type || 'pdf',
                          title: result.filename,
                          downloadUrl: result.download_url || undefined,
                          content: result.summary || result.filename,
                        })
                      }
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-cyan-500 text-xs font-bold text-cyan-300 cursor-pointer"
                    >
                      <Eye size={14} /> Preview
                    </button>
                  )}
                  {result.download_url && (
                    <button
                      onClick={() => handleDownloadUrl(result.download_url!, result.filename)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      <Download size={14} /> Download
                    </button>
                  )}
                </div>
              </div>

              {result.output_urls && result.output_urls.length > 1 && (
                <div className="pt-2 border-t border-emerald-500/20 flex flex-wrap gap-2">
                  {result.output_urls.map((u, idx) => {
                    const name = u.split('/').pop() || `file-${idx + 1}`;
                    return (
                      <button
                        key={u}
                        onClick={() => handleDownloadUrl(u, name)}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-950/80 border border-zinc-800 hover:border-emerald-400 text-zinc-300 cursor-pointer"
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
      </div>
    </div>
  );
}
