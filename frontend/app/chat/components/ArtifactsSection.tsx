"use client";
import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles, FileText, Table, Presentation, Code2, FileImage,
  Search, Eye, Download, Menu, FolderOpen, Clock
} from 'lucide-react';
import { CanvasArtifact } from './CanvasPanel';
import { Message } from '../types/chat';

interface CloudArtifactRecord {
  kind: string;
  filename: string;
  file_url: string;
  tool?: string;
  created_at?: string;
}

interface UnifiedArtifactItem {
  id: string;
  type: CanvasArtifact['type'];
  title: string;
  language?: string;
  downloadUrl?: string;
  content: string;
  source: string;
  createdAt?: string;
}

interface ArtifactsSectionProps {
  token: string;
  cleanApiUrl: () => string;
  ragMessages: Message[];
  onOpenMobileSidebar: () => void;
  onOpenArtifact: (artifact: CanvasArtifact) => void;
}

type ArtifactFilter = 'all' | 'document' | 'excel' | 'pptx' | 'pdf' | 'code' | 'image';

const inferTypeFromFilename = (name: string): CanvasArtifact['type'] => {
  const low = name.toLowerCase();
  if (low.endsWith('.pdf')) return 'pdf';
  if (low.endsWith('.xlsx') || low.endsWith('.xlsm') || low.endsWith('.csv')) return 'excel';
  if (low.endsWith('.pptx')) return 'pptx';
  if (low.endsWith('.docx') || low.endsWith('.md') || low.endsWith('.txt')) return 'docx';
  if (/\.(png|jpe?g|webp|gif|bmp)$/i.test(low)) return 'image';
  if (/\.(py|js|ts|tsx|jsx|html|css|json)$/i.test(low)) return 'code';
  return 'binary';
};

export default function ArtifactsSection({
  token,
  cleanApiUrl,
  ragMessages,
  onOpenMobileSidebar,
  onOpenArtifact,
}: ArtifactsSectionProps) {
  const [cloudArtifacts, setCloudArtifacts] = useState<CloudArtifactRecord[]>([]);
  const [filter, setFilter] = useState<ArtifactFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!token) return;
    fetch(`${cleanApiUrl()}/tools/artifacts?limit=100`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : { artifacts: [] }))
      .then((data) => {
        if (Array.isArray(data.artifacts)) setCloudArtifacts(data.artifacts);
      })
      .catch(() => {
        /* ignore offline */
      });
  }, [token, cleanApiUrl]);

  const sessionArtifacts = useMemo<UnifiedArtifactItem[]>(() => {
    const items: UnifiedArtifactItem[] = [];
    const regex = /<<<CANVAS:([^>]+)>>>\n?([\s\S]*?)<<<END_CANVAS>>>/g;
    ragMessages.forEach((msg, mIdx) => {
      if (msg.role !== 'bot' || !msg.content) return;
      let match: RegExpExecArray | null;
      let cIdx = 0;
      while ((match = regex.exec(msg.content)) !== null) {
        const attrs = match[1];
        const body = (match[2] || '').trim();
        const getAttr = (k: string) => attrs.match(new RegExp(`${k}="([^"]*)"`, 'i'))?.[1];
        const rawType = (getAttr('type') || 'document').toLowerCase() as CanvasArtifact['type'];
        items.push({
          id: `sess-${mIdx}-${cIdx++}`,
          type: rawType,
          title: getAttr('title') || 'Generated Artifact',
          language: getAttr('language'),
          downloadUrl: getAttr('download_url'),
          content: body,
          source: 'Chat Session',
        });
      }
    });
    return items.reverse();
  }, [ragMessages]);

  const allArtifacts = useMemo<UnifiedArtifactItem[]>(() => {
    const stripQuery = (u?: string) => (u ? u.split('?')[0] : '');
    const seenUrls = new Set(sessionArtifacts.map((a) => stripQuery(a.downloadUrl)).filter(Boolean));
    const cloudItems: UnifiedArtifactItem[] = cloudArtifacts
      .filter((c) => c.kind === 'generated' && !seenUrls.has(stripQuery(c.file_url)))
      .map((c, idx) => ({
        id: `cloud-${idx}-${c.filename}`,
        type: inferTypeFromFilename(c.filename),
        title: c.filename,
        downloadUrl: c.file_url,
        content: `Generated via ${c.tool || 'Query Vault'}`,
        source: c.tool ? c.tool.replace(/_/g, ' ') : 'Saved Artifact',
        createdAt: c.created_at,
      }));
    return [...sessionArtifacts, ...cloudItems];
  }, [sessionArtifacts, cloudArtifacts]);

  const filtered = allArtifacts.filter((item) => {
    const matchesFilter =
      filter === 'all' ||
      (filter === 'document' ? item.type === 'document' || item.type === 'docx' : item.type === filter);
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q || item.title.toLowerCase().includes(q) || item.source.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const getBadge = (type: CanvasArtifact['type']) => {
    switch (type) {
      case 'excel':
        return { label: 'Excel', icon: <Table size={18} />, cls: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30' };
      case 'pptx':
        return { label: 'PowerPoint', icon: <Presentation size={18} />, cls: 'text-orange-400 bg-orange-500/15 border-orange-500/30' };
      case 'docx':
      case 'document':
        return { label: 'Word / Doc', icon: <FileText size={18} />, cls: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/30' };
      case 'pdf':
        return { label: 'PDF', icon: <FileText size={18} />, cls: 'text-rose-400 bg-rose-500/15 border-rose-500/30' };
      case 'code':
        return { label: 'Code', icon: <Code2 size={18} />, cls: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/30' };
      case 'image':
        return { label: 'Image', icon: <FileImage size={18} />, cls: 'text-fuchsia-400 bg-fuchsia-500/15 border-fuchsia-500/30' };
      default:
        return { label: 'File', icon: <FolderOpen size={18} />, cls: 'text-zinc-300 bg-zinc-800 border-zinc-700' };
    }
  };

  const resolveUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : `${cleanApiUrl()}${u}`);

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-xl px-5 md:px-8 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <button
              onClick={onOpenMobileSidebar}
              className="md:hidden p-2 -ml-1 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 cursor-pointer"
              title="Open sidebar"
            >
              <Menu size={20} />
            </button>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-lg">
              <Sparkles size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white leading-tight">Artifacts Studio</h2>
              <p className="text-xs sm:text-sm text-zinc-400">
                All generated Word docs, Excel sheets, PowerPoint decks, PDFs, charts &amp; code in one workspace
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search artifacts..."
              className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl pl-10 pr-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-zinc-900/80 p-1.5 rounded-2xl border border-zinc-800/80 text-xs sm:text-sm">
          {([
            ['all', 'All Artifacts'],
            ['document', 'Word / Docs'],
            ['excel', 'Excel'],
            ['pptx', 'PowerPoint'],
            ['pdf', 'PDF'],
            ['code', 'Code'],
            ['image', 'Images'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3.5 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                filter === key
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/70'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Artifacts Grid */}
      <div className="flex-1 overflow-y-auto p-5 md:p-8 custom-scrollbar">
        {filtered.length === 0 ? (
          <div className="max-w-md mx-auto text-center py-16 space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500">
              <Sparkles size={24} />
            </div>
            <h3 className="text-base font-bold text-zinc-200">No artifacts yet</h3>
            <p className="text-xs sm:text-sm text-zinc-500">
              Ask Query Vault to generate a Word document, Excel sheet, PowerPoint deck, PDF, chart, or code — it will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => {
              const badge = getBadge(item.type);
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900/60 hover:border-indigo-500/50 p-5 flex flex-col justify-between gap-4 transition-all shadow-lg"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${badge.cls}`}>
                        {badge.icon}
                      </div>
                      <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-lg border ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white truncate" title={item.title}>
                        {item.title}
                      </h3>
                      <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 mt-1">
                        <Clock size={11} />
                        <span className="capitalize">{item.source}</span>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-400 line-clamp-3 font-mono bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800/70">
                      {item.content.slice(0, 180) || item.title}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-zinc-800/70">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenArtifact({
                          type: item.type,
                          title: item.title,
                          language: item.language,
                          downloadUrl: item.downloadUrl,
                          content: item.content,
                        })
                      }
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 text-xs font-bold text-indigo-200 cursor-pointer transition-colors"
                    >
                      <Eye size={14} />
                      <span>Open Artifact</span>
                    </button>
                    {item.downloadUrl && (
                      <a
                        href={resolveUrl(item.downloadUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={item.title}
                        className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-emerald-500/50 text-emerald-400 cursor-pointer"
                        title="Download file"
                      >
                        <Download size={15} />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
