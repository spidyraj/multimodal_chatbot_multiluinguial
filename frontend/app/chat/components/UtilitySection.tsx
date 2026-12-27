"use client";
import React, { useState, useEffect } from 'react';
import { Wrench, Menu, Search, ArrowRight } from 'lucide-react';
import { CanvasArtifact } from './CanvasPanel';
import { CATEGORY_APPS, UTILITY_TOOLS, UtilityCategory, UtilityToolDef } from './utilityCatalog';
import UtilityWorkspace from './UtilityWorkspace';

export type { UtilityCategory };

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
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTool, setActiveTool] = useState<UtilityToolDef | null>(null);

  useEffect(() => {
    setCategory(initialCategory);
    setActiveTool(null);
  }, [initialCategory]);

  if (activeTool) {
    return (
      <UtilityWorkspace
        activeTool={activeTool}
        token={token}
        cleanApiUrl={cleanApiUrl}
        onClose={() => setActiveTool(null)}
        onSwitchTool={(tool) => setActiveTool(tool)}
        onOpenCanvas={onOpenCanvas}
      />
    );
  }

  const q = searchQuery.trim().toLowerCase();
  const visibleTools = UTILITY_TOOLS.filter((t) => {
    const matchesCat = category === 'all' || t.category === category;
    const matchesSearch =
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const activeCategoryMeta = category !== 'all' ? CATEGORY_APPS.find((c) => c.id === category) : null;
  const showGroupedApps = category === 'all' && !q;

  const renderToolCard = (tool: UtilityToolDef) => (
    <button
      key={tool.id}
      type="button"
      onClick={() => setActiveTool(tool)}
      className="group relative overflow-hidden text-left p-5 rounded-2xl border border-zinc-800/80 bg-zinc-900/55 hover:border-indigo-500/60 hover:bg-zinc-900/95 hover:-translate-y-0.5 hover:shadow-2xl transition-all cursor-pointer flex flex-col justify-between gap-4"
    >
      <div className={`absolute top-0 inset-x-0 h-1 ${tool.topBar} opacity-50 group-hover:opacity-100 transition-opacity`} />
      <div className="space-y-3 pt-0.5">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${tool.accent}`}>
            {tool.icon}
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold text-white leading-snug truncate">{tool.name}</div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
              {tool.category}
            </span>
          </div>
        </div>
        <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed line-clamp-2">
          {tool.description}
        </p>
      </div>
      <div className="flex items-center justify-between pt-2 border-t border-zinc-800/60 text-xs font-semibold text-zinc-400 group-hover:text-indigo-300 transition-colors">
        <span>Open Application</span>
        <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
      </div>
    </button>
  );

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Studio Header */}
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
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500/20 to-indigo-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shadow-lg">
              <Wrench size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white leading-tight tracking-tight">
                Document &amp; File Utility Suite
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400">
                7 specialized applications — launch any tool for a dedicated split-pane workspace
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-72">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 30+ tools (OCR, merge, resize)..."
              className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl pl-10 pr-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* App Suite Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-zinc-900/80 p-1.5 rounded-2xl border border-zinc-800/80 text-xs sm:text-sm">
          <button
            onClick={() => {
              setCategory('all');
              onCategoryChange?.('all');
            }}
            className={`px-3.5 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
              category === 'all'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/70'
            }`}
          >
            All Suites ({UTILITY_TOOLS.length})
          </button>
          {CATEGORY_APPS.map((app) => {
            const count = UTILITY_TOOLS.filter((t) => t.category === app.id).length;
            return (
              <button
                key={app.id}
                onClick={() => {
                  setCategory(app.id);
                  onCategoryChange?.(app.id);
                }}
                className={`px-3.5 py-1.5 rounded-xl font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  category === app.id
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800/70'
                }`}
              >
                <span>{app.shortTitle}</span>
                <span className="text-[11px] opacity-70">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Utility Body */}
      <div className="flex-1 overflow-y-auto p-5 md:p-8 custom-scrollbar space-y-8">
        {/* Dedicated App Suite Banner when a single category is selected */}
        {activeCategoryMeta && (
          <div className={`rounded-3xl border bg-gradient-to-r p-6 flex flex-wrap items-center justify-between gap-4 ${activeCategoryMeta.accent}`}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-zinc-950/70 border border-white/10 flex items-center justify-center shrink-0">
                {activeCategoryMeta.icon}
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">{activeCategoryMeta.title}</h3>
                <p className="text-xs sm:text-sm text-zinc-300 mt-0.5">{activeCategoryMeta.tagline}</p>
              </div>
            </div>
            <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-zinc-950/70 border border-white/10 text-zinc-200">
              {visibleTools.length} Tools Ready
            </span>
          </div>
        )}

        {showGroupedApps ? (
          /* Grouped by App Suite */
          <div className="space-y-9">
            {CATEGORY_APPS.map((app) => {
              const tools = UTILITY_TOOLS.filter((t) => t.category === app.id);
              return (
                <section key={app.id} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-zinc-800/70">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl border bg-gradient-to-br flex items-center justify-center ${app.accent}`}>
                        {app.icon}
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-white leading-tight">{app.title}</h3>
                        <p className="text-xs text-zinc-400">{app.tagline}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory(app.id);
                        onCategoryChange?.(app.id);
                      }}
                      className="flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:text-indigo-200 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-indigo-500/40 cursor-pointer transition-colors"
                    >
                      <span>Open {app.shortTitle}</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {tools.map(renderToolCard)}
                  </div>
                </section>
              );
            })}
          </div>
        ) : visibleTools.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {visibleTools.map(renderToolCard)}
          </div>
        ) : (
          <div className="text-center py-16 text-zinc-500 text-sm">
            No utility tools matched &ldquo;{searchQuery}&rdquo;. Try searching for OCR, PDF, resize, or ZIP.
          </div>
        )}
      </div>
    </div>
  );
}
