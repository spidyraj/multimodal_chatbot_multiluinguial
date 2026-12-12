"use client";
import React, { useState } from 'react';
import { Wand2, Plus, Trash2, Sparkles, Terminal, ArrowRight, X, Send, Loader2 } from 'lucide-react';
import { SkillItem } from '../types/chat';

interface SkillsSectionProps {
  token: string;
  cleanApiUrl: () => string;
  defaultSkills: SkillItem[];
  customSkills: SkillItem[];
  onAddSkill: (skill: Omit<SkillItem, 'id' | 'isDefault'>) => void;
  onDeleteSkill: (id: string) => void;
  onUseSkill: (slug: string) => void;
}

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function SkillsSection({
  token,
  cleanApiUrl,
  defaultSkills,
  customSkills,
  onAddSkill,
  onDeleteSkill,
  onUseSkill,
}: SkillsSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');

  const handleAiCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const promptText = aiPrompt.trim();
    if (!promptText || isGenerating) return;
    setIsGenerating(true);
    setAiStatus(null);
    try {
      const res = await fetch(`${cleanApiUrl()}/tools/generate/skill`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: promptText }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setAiStatus(err?.detail || `Failed to generate skill (${res.status})`);
        return;
      }
      const data = await res.json();
      onAddSkill({
        name: data.name,
        slug: data.slug,
        description: data.description,
        instructions: data.instructions,
      });
      setAiPrompt('');
      setAiStatus(`Created /${data.slug} — ready to use in chat!`);
    } catch {
      setAiStatus('Network error generating skill.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleNameChange = (val: string) => {
    setName(val);
    setSlug(toSlug(val));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanSlug = toSlug(slug || cleanName);
    if (!cleanName || !cleanSlug || !instructions.trim()) return;

    onAddSkill({
      name: cleanName,
      slug: cleanSlug,
      description: description.trim() || `Custom skill invoked via /${cleanSlug}`,
      instructions: instructions.trim(),
    });
    setName('');
    setSlug('');
    setDescription('');
    setInstructions('');
    setShowForm(false);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/80 pb-6">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
              <Wand2 size={22} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">AI Skills</h2>
              <p className="text-sm text-zinc-400">
                Create reusable skills and invoke any of them in chat by typing{' '}
                <code className="px-1.5 py-0.5 rounded bg-zinc-800 text-cyan-300 font-mono text-xs">/skill-name</code>
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowForm((p) => !p)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition-all cursor-pointer self-start sm:self-auto"
          >
            {showForm ? <X size={15} /> : <Plus size={15} />}
            <span>{showForm ? 'Close Manual' : 'Manual Form'}</span>
          </button>
        </div>

        {/* AI Chat-Input Skill Builder */}
        <form
          onSubmit={handleAiCreate}
          className="glass-card p-4 rounded-2xl border border-indigo-500/30 space-y-2.5"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
            <Sparkles size={14} className="text-amber-400" />
            <span>Describe a skill &amp; AI will auto-generate name, /command, and instructions</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="e.g. Make a Code Reviewer that checks Python security, edge cases, and clean code..."
              disabled={isGenerating}
              className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={isGenerating || !aiPrompt.trim()}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-semibold transition-all cursor-pointer shrink-0"
            >
              {isGenerating ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              <span>{isGenerating ? 'Creating...' : 'Create'}</span>
            </button>
          </div>
          {aiStatus && (
            <p className="text-xs text-cyan-300 font-medium px-1">{aiStatus}</p>
          )}
        </form>

        {/* Create Custom Skill Form */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="glass-card p-6 rounded-2xl border border-indigo-500/30 space-y-4 animate-in fade-in duration-200"
          >
            <h3 className="text-base font-bold text-white">Create Custom Skill</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Skill Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Code Reviewer"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-white outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                  Slash Command (auto-generated)
                </label>
                <div className="flex items-center px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm">
                  <span className="text-cyan-400 font-mono font-bold mr-0.5">/</span>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(toSlug(e.target.value))}
                    placeholder="code-reviewer"
                    className="w-full bg-transparent text-cyan-300 font-mono outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Short Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What does this skill help with?"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                Skill Instructions (System Prompt)
              </label>
              <textarea
                required
                rows={4}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Review the user's code for security issues, edge cases, and clean structure..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-white outline-none focus:border-indigo-500 resize-y"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all cursor-pointer"
              >
                Save Skill
              </button>
            </div>
          </form>
        )}

        {/* Custom Skills */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
            <Terminal size={14} className="text-cyan-400" />
            <span>Custom Skills ({customSkills.length})</span>
          </div>

          {customSkills.length === 0 ? (
            <div className="glass-card p-6 rounded-2xl text-center text-sm text-zinc-400">
              No custom skills yet. Click <span className="text-white font-semibold">New Custom Skill</span> above to create one!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customSkills.map((sk) => (
                <div key={sk.id} className="glass-card p-5 rounded-2xl flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h4 className="text-base font-bold text-white">{sk.name}</h4>
                      <span className="px-2.5 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono text-xs font-semibold">
                        /{sk.slug}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-400 leading-relaxed">{sk.description}</p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-zinc-800/80">
                    <button
                      onClick={() => onDeleteSkill(sk.id)}
                      className="p-2 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-800/80 transition-colors cursor-pointer"
                      title="Delete custom skill"
                    >
                      <Trash2 size={15} />
                    </button>
                    <button
                      onClick={() => onUseSkill(sk.slug)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-indigo-600 text-zinc-200 hover:text-white text-xs font-semibold transition-all cursor-pointer"
                    >
                      <span>Use /{sk.slug}</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Default Skills */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
            <Sparkles size={14} className="text-amber-400" />
            <span>Default Skills ({defaultSkills.length})</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {defaultSkills.map((sk) => (
              <div key={sk.id} className="glass-card p-5 rounded-2xl flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h4 className="text-base font-bold text-white">{sk.name}</h4>
                    <span className="px-2.5 py-0.5 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-mono text-xs font-semibold">
                      /{sk.slug}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-400 leading-relaxed">{sk.description}</p>
                </div>

                <div className="flex justify-end pt-3 border-t border-zinc-800/80">
                  <button
                    onClick={() => onUseSkill(sk.slug)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-indigo-600 text-zinc-200 hover:text-white text-xs font-semibold transition-all cursor-pointer"
                  >
                    <span>Use /{sk.slug}</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
