"use client";
import React, { useState, useEffect } from 'react';
import {
  MessageSquare, FolderKanban, Headphones, Pin, PinOff,
  ChevronDown, Plus, X, Search, Sparkles, MoreVertical,
  Edit3, Filter, Settings, Check, LogOut, Trash2, Wand2, Wrench
} from 'lucide-react';
import CyberVaultLogo from './CyberVaultLogo';
import { getMaterialFace, getMaterialColor, ProjectItem } from '../ProjectsSection';
import { ConversationItem } from '../types/chat';

interface SidebarProps {
  sidebarWidth: number;
  isResizing: boolean;
  setIsResizing: (resizing: boolean) => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;
  activeTab: 'chat' | 'projects' | 'audio' | 'skills' | 'utility' | 'artifacts';
  setActiveTab: (tab: 'chat' | 'projects' | 'audio' | 'skills' | 'utility' | 'artifacts') => void;
  skillsCount?: number;
  chatMode?: 'natural' | 'document';
  setChatMode?: (mode: 'natural' | 'document') => void;
  selectedProjectId: number | null;
  setSelectedProjectId: (id: number | null) => void;
  allProjects: ProjectItem[];
  pinnedProjects: ProjectItem[];
  pinnedConversations: ConversationItem[];
  filteredConversations: ConversationItem[];
  chatFilter: 'all' | 'pinned' | 'general' | 'project';
  setChatFilter: (filter: 'all' | 'pinned' | 'general' | 'project') => void;
  sidebarSearch: string;
  setSidebarSearch: (search: string) => void;
  onNewChat: () => void;
  activeSessionId?: string;
  onSelectConversation?: (conv: ConversationItem) => void;
  toggleProjectPin: (id: number) => void;
  toggleConversationPin: (id: number) => void;
  onRenameConversation: (conv: ConversationItem) => void;
  onDeleteConversation: (id: number) => void;
  onAssignProject: (conv: ConversationItem) => void;
  onOpenSettings: () => void;
  username: string;
  language: 'English' | 'Hindi';
  onLogout: () => void;
}

export default function Sidebar({
  sidebarWidth,
  setIsResizing,
  mobileSidebarOpen,
  setMobileSidebarOpen,
  activeTab,
  setActiveTab,
  skillsCount = 0,
  chatMode = 'natural',
  setChatMode,
  selectedProjectId,
  setSelectedProjectId,
  allProjects,
  pinnedProjects,
  pinnedConversations,
  filteredConversations,
  chatFilter,
  setChatFilter,
  sidebarSearch,
  setSidebarSearch,
  onNewChat,
  activeSessionId,
  onSelectConversation,
  toggleProjectPin,
  toggleConversationPin,
  onRenameConversation,
  onDeleteConversation,
  onAssignProject,
  onOpenSettings,
  username,
  language,
  onLogout,
}: SidebarProps) {
  const [isPinnedOpen, setIsPinnedOpen] = useState(true);
  const [showChatFilterMenu, setShowChatFilterMenu] = useState(false);
  const [activeMenuKey, setActiveMenuKey] = useState<string | null>(null);

  useEffect(() => {
    if (activeMenuKey === null && !showChatFilterMenu) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('[data-dropdown-container="true"]')) return;
      setActiveMenuKey(null);
      setShowChatFilterMenu(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveMenuKey(null);
        setShowChatFilterMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [activeMenuKey, showChatFilterMenu]);

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 md:hidden animate-in fade-in duration-200"
        />
      )}

      {/* SIDEBAR (Responsive drawer on mobile, flexible panel on desktop) */}
      <aside
        className={`glass-panel text-zinc-200 flex flex-col p-4 border-r border-[#26262a] shrink-0 h-screen select-none transition-all duration-300 ease-in-out ${mobileSidebarOpen
          ? 'fixed inset-y-0 left-0 z-50 w-[310px] max-w-[85vw] shadow-2xl flex'
          : 'hidden md:flex relative z-20'
          }`}
        style={{ width: mobileSidebarOpen ? undefined : `${sidebarWidth}px` }}
      >
        {/* Branding & Enhanced Cyber Vault Logo */}
        <div id="tour-brand" className="flex items-center justify-between mb-4 px-1 py-1 rounded-xl transition-all">
          <div className="flex items-center gap-3">
            <CyberVaultLogo />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold text-white tracking-tight leading-none bg-gradient-to-r from-cyan-300 via-indigo-100 to-purple-200 bg-clip-text text-transparent">
                  Query Vault
                </h1>
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 rounded-md">
                  v2.5
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#34d399]" />
                <span className="text-[11px] font-mono tracking-wider font-bold text-cyan-400">
                  AI WORKSPACE
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onOpenSettings}
              title="Settings & Walkthrough"
              className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-all cursor-pointer active:scale-95"
            >
              <Settings size={20} />
            </button>
            <button
              onClick={() => setMobileSidebarOpen(false)}
              title="Close sidebar"
              className="md:hidden p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-all cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* New Chat Button */}
        <button
          id="tour-newchat"
          onClick={onNewChat}
          className="w-full flex items-center justify-between px-3.5 py-2.5 mb-3.5 rounded-xl bg-gradient-to-r from-indigo-900/40 via-purple-900/30 to-zinc-900 border border-indigo-500/30 hover:border-indigo-500/60 hover:shadow-indigo-500/10 text-zinc-100 hover:text-white transition-all duration-200 ease-out shadow-sm text-sm font-semibold group/newchat cursor-pointer active:scale-[0.97]"
        >
          <div className="flex items-center gap-2.5">
            <Plus size={18} className="text-cyan-400 group-hover/newchat:rotate-90 transition-transform duration-200" />
            <span className="font-semibold text-zinc-100">New chat</span>
          </div>
          <span className="text-xs text-zinc-300 font-mono bg-zinc-800/90 px-2 py-0.5 rounded-md border border-zinc-700/60 font-semibold shadow-inner">⌘K</span>
        </button>

        {/* Navigation Tabs */}
        <nav id="tour-nav-tabs" className="space-y-1 shrink-0 mb-3.5 pb-3.5 border-b border-zinc-800/80">
          <button
            onClick={() => {
              setActiveTab('chat');
              setChatMode?.('natural');
              setSelectedProjectId(null);
              setMobileSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all text-sm font-semibold cursor-pointer ${activeTab === 'chat' && chatMode === 'natural'
              ? 'bg-zinc-800/90 text-white shadow-sm border border-zinc-700/60'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60'
              }`}
          >
            <Sparkles size={18} className={activeTab === 'chat' && chatMode === 'natural' ? 'text-cyan-400' : 'text-zinc-500'} />
            <span>General Chat</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('chat');
              setChatMode?.('document');
              setSelectedProjectId(null);
              setMobileSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all text-sm font-semibold cursor-pointer ${activeTab === 'chat' && chatMode === 'document'
              ? 'bg-zinc-800/90 text-white shadow-sm border border-zinc-700/60'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60'
              }`}
          >
            <MessageSquare size={18} className={activeTab === 'chat' && chatMode === 'document' ? 'text-indigo-400' : 'text-zinc-500'} />
            <span>Document Chat</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('projects');
              setSelectedProjectId(null);
              setMobileSidebarOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all text-sm font-semibold cursor-pointer ${activeTab === 'projects' && !selectedProjectId
              ? 'bg-zinc-800/90 text-white shadow-sm border border-zinc-700/60'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60'
              }`}
          >
            <div className="flex items-center gap-3">
              <FolderKanban size={18} className={activeTab === 'projects' ? 'text-purple-400' : 'text-zinc-500'} />
              <span>Projects</span>
            </div>
            {allProjects.length > 0 && (
              <span className="text-xs text-zinc-300 font-mono bg-zinc-900 px-2.5 py-0.5 rounded-full border border-zinc-800 font-bold">
                {allProjects.length}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setActiveTab('audio');
              setSelectedProjectId(null);
              setMobileSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all text-sm font-semibold cursor-pointer ${activeTab === 'audio'
              ? 'bg-zinc-800/90 text-white shadow-sm border border-zinc-700/60'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60'
              }`}
          >
            <Headphones size={18} className={activeTab === 'audio' ? 'text-cyan-400' : 'text-zinc-500'} />
            <span>Audio Chat</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('skills');
              setSelectedProjectId(null);
              setMobileSidebarOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all text-sm font-semibold cursor-pointer ${activeTab === 'skills'
              ? 'bg-zinc-800/90 text-white shadow-sm border border-zinc-700/60'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60'
              }`}
          >
            <div className="flex items-center gap-3">
              <Wand2 size={18} className={activeTab === 'skills' ? 'text-indigo-400' : 'text-zinc-500'} />
              <span>Skills</span>
            </div>
            {skillsCount > 0 && (
              <span className="text-xs text-zinc-300 font-mono bg-zinc-900 px-2.5 py-0.5 rounded-full border border-zinc-800 font-bold">
                {skillsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setActiveTab('utility');
              setSelectedProjectId(null);
              setMobileSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all text-sm font-semibold cursor-pointer ${activeTab === 'utility'
              ? 'bg-zinc-800/90 text-white shadow-sm border border-zinc-700/60'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60'
              }`}
          >
            <Wrench size={18} className={activeTab === 'utility' ? 'text-rose-400' : 'text-zinc-500'} />
            <span>Utility</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('artifacts');
              setSelectedProjectId(null);
              setMobileSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all text-sm font-semibold cursor-pointer ${activeTab === 'artifacts'
              ? 'bg-zinc-800/90 text-white shadow-sm border border-zinc-700/60'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60'
              }`}
          >
            <Sparkles size={18} className={activeTab === 'artifacts' ? 'text-indigo-400' : 'text-zinc-500'} />
            <span>Artifacts</span>
          </button>
        </nav>

        {/* Scrollable Container: PINNED & RECENT CHATS */}
        <div className="flex-1 flex flex-col min-h-0 space-y-4 overflow-y-auto pr-1 -mr-1 custom-scrollbar">
          {/* 1. PINNED SECTION */}
          {(pinnedProjects.length > 0 || pinnedConversations.length > 0) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-2 py-1 rounded-lg">
                <button
                  onClick={() => setIsPinnedOpen(p => !p)}
                  className="flex items-center gap-2.5 text-sm font-extrabold uppercase tracking-wider text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  <Pin size={15} className="text-amber-400 rotate-45" />
                  <span>Pinned</span>
                  <span className="px-2.5 py-0.5 bg-zinc-800 text-xs text-amber-300 font-bold rounded-full border border-amber-500/20">
                    {pinnedProjects.length + pinnedConversations.length}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`text-zinc-500 transition-transform duration-200 ${isPinnedOpen ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>

              {isPinnedOpen && (
                <div className="space-y-2 px-1">
                  {/* Pinned Projects */}
                  {pinnedProjects.map((p) => {
                    const face = getMaterialFace(p.icon);
                    const col = getMaterialColor(p.color);
                    const FaceIcon = face.icon;
                    const isSelected = activeTab === 'projects' && selectedProjectId === p.id;
                    return (
                      <div
                        key={`pin-proj-${p.id}`}
                        onClick={() => {
                          setSelectedProjectId(p.id);
                          setActiveTab('projects');
                          setMobileSidebarOpen(false);
                        }}
                        className={`group flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl cursor-pointer transition-all border ${isSelected
                          ? 'bg-zinc-800 text-white border-zinc-700 shadow-sm'
                          : 'text-zinc-300 hover:text-white hover:bg-zinc-900/80 border-transparent'
                          }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-8 h-8 rounded-xl ${col.bg} border ${col.border} flex items-center justify-center shrink-0`}>
                            <FaceIcon size={16} className={col.text} />
                          </div>
                          <span className="text-sm font-semibold truncate">{p.name}</span>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleProjectPin(p.id);
                          }}
                          title="Unpin project"
                          className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-500 hover:text-amber-400 rounded-lg transition-all shrink-0 cursor-pointer"
                        >
                          <PinOff size={15} />
                        </button>
                      </div>
                    );
                  })}

                  {/* Pinned Chats */}
                  {pinnedConversations.map((c) => {
                    const proj = c.project_id ? allProjects.find(p => p.id === c.project_id) : null;
                    const face = proj ? getMaterialFace(proj.icon) : null;
                    const col = proj ? getMaterialColor(proj.color) : null;
                    const FaceIcon = face ? face.icon : null;

                    return (
                      <div
                        key={`pin-conv-${c.id}`}
                        onClick={() => {
                          if (onSelectConversation) {
                            onSelectConversation(c);
                          } else if (c.project_id) {
                            setSelectedProjectId(c.project_id);
                            setActiveTab('projects');
                          } else {
                            setActiveTab('chat');
                          }
                          setMobileSidebarOpen(false);
                        }}
                        className="group relative flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl cursor-pointer transition-all border border-transparent text-zinc-200 hover:text-white hover:bg-zinc-900/80"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {FaceIcon && col ? (
                            <div className={`w-7 h-7 rounded-lg ${col.bg} border ${col.border} flex items-center justify-center shrink-0`}>
                              <FaceIcon size={14} className={col.text} />
                            </div>
                          ) : (
                            <MessageSquare size={18} className="text-indigo-400 shrink-0" />
                          )}
                          <span className="text-sm font-semibold truncate">{c.title || `Chat #${c.id}`}</span>
                        </div>

                        {/* Three Dots Button for Pinned Chat */}
                        <div className="relative shrink-0" data-dropdown-container="true" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setActiveMenuKey(activeMenuKey === `pinned-${c.id}` ? null : `pinned-${c.id}`)}
                            title="Chat options"
                            className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-all duration-150 cursor-pointer"
                          >
                            <MoreVertical size={16} />
                          </button>

                          {activeMenuKey === `pinned-${c.id}` && (
                            <div className="absolute right-0 top-8 bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl py-2 z-50 min-w-[200px] qv-pop-in">
                              <button
                                onClick={() => {
                                  setActiveMenuKey(null);
                                  onRenameConversation(c);
                                }}
                                className="w-full text-left px-4 py-3 text-sm text-zinc-200 hover:bg-zinc-800 flex items-center gap-3 font-semibold cursor-pointer"
                              >
                                <Edit3 size={16} className="text-indigo-400" /> Rename chat
                              </button>
                              <button
                                onClick={() => {
                                  setActiveMenuKey(null);
                                  toggleConversationPin(c.id);
                                }}
                                className="w-full text-left px-4 py-3 text-sm text-zinc-200 hover:bg-zinc-800 flex items-center gap-3 font-semibold cursor-pointer"
                              >
                                <PinOff size={16} className="text-amber-400" /> Unpin from sidebar
                              </button>
                              <button
                                onClick={() => {
                                  setActiveMenuKey(null);
                                  onAssignProject(c);
                                }}
                                className="w-full text-left px-4 py-3 text-sm text-zinc-200 hover:bg-zinc-800 flex items-center gap-3 font-semibold cursor-pointer"
                              >
                                <FolderKanban size={16} className="text-purple-400" />
                                {c.project_id ? "Change project" : "Add to project"}
                              </button>
                              <div className="my-1 border-t border-zinc-800" />
                              <button
                                onClick={() => {
                                  setActiveMenuKey(null);
                                  onDeleteConversation(c.id);
                                }}
                                className="w-full text-left px-4 py-3 text-sm text-rose-400 hover:bg-zinc-800 flex items-center gap-3 font-semibold cursor-pointer"
                              >
                                <Trash2 size={16} /> Delete chat
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 2. CHATS / CONVERSATIONS SECTION */}
          <div id="tour-search-filter" className="space-y-3 pt-3 border-t border-zinc-800/80">
            <div className="flex items-center justify-between px-2">
              <span className="text-sm font-extrabold uppercase tracking-wider text-zinc-300">
                Chats ({filteredConversations.length})
              </span>

              {/* Chat Filter Icon */}
              <div className="relative" data-dropdown-container="true">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowChatFilterMenu(p => !p);
                  }}
                  title="Filter chats"
                  className={`px-3 py-1.5 rounded-xl border transition-all flex items-center gap-2 cursor-pointer active:scale-95 text-xs font-bold ${chatFilter !== 'all'
                    ? 'bg-indigo-600/30 border-indigo-500/60 text-indigo-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                    }`}
                >
                  <Filter size={14} />
                  <span className="capitalize">{chatFilter === 'all' ? 'Filter' : chatFilter}</span>
                </button>

                {showChatFilterMenu && (
                  <div className="absolute right-0 top-8 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl py-2 z-50 min-w-[180px] text-sm">
                    {(['all', 'pinned', 'general', 'project'] as const).map(f => (
                      <button
                        key={f}
                        onClick={() => {
                          setChatFilter(f);
                          setShowChatFilterMenu(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 flex items-center justify-between capitalize hover:bg-zinc-800 font-semibold cursor-pointer ${chatFilter === f ? 'text-indigo-400 font-bold bg-indigo-950/30' : 'text-zinc-300'
                          }`}
                      >
                        <span>{f === 'all' ? 'All Chats' : f === 'pinned' ? 'Pinned Only' : f === 'general' ? 'General Only' : 'Project Chats'}</span>
                        {chatFilter === f && <Check size={14} />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Search Input Bar */}
            <div className="relative px-1">
              <Search size={16} className="absolute left-4 top-3.5 text-zinc-400" />
              <input
                type="text"
                placeholder="Search chats by title..."
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl pl-11 pr-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-cyan-500/70 focus:shadow-[0_0_12px_-3px_rgba(6,182,212,0.3)] transition-all font-medium"
              />
            </div>

            {/* Direct Chat List with Three-Dots Menu */}
            <div id="tour-chat-list" className="space-y-1.5 mt-1.5 px-1">
              {filteredConversations.map((c) => {
                const proj = c.project_id ? allProjects.find(p => p.id === c.project_id) : null;
                const face = proj ? getMaterialFace(proj.icon) : null;
                const col = proj ? getMaterialColor(proj.color) : null;
                const FaceIcon = face ? face.icon : null;

                const isActiveSession = Boolean(activeSessionId && c.session_id && c.session_id === activeSessionId && activeTab === 'chat');
                return (
                  <div
                    key={`conv-${c.id}`}
                    onClick={() => {
                      if (onSelectConversation) {
                        onSelectConversation(c);
                      } else if (c.project_id) {
                        setSelectedProjectId(c.project_id);
                        setActiveTab('projects');
                      } else {
                        setActiveTab('chat');
                      }
                      setMobileSidebarOpen(false);
                    }}
                    className={`group relative flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl cursor-pointer transition-all border ${
                      isActiveSession
                        ? 'bg-indigo-600/15 border-indigo-500/40 text-white'
                        : 'border-transparent hover:border-zinc-800/90 hover:bg-zinc-900/90 text-zinc-200 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {FaceIcon && col ? (
                        <div className={`w-6 h-6 rounded-md ${col.bg} border ${col.border} flex items-center justify-center shrink-0`}>
                          <FaceIcon size={14} className={col.text} />
                        </div>
                      ) : (
                        <MessageSquare size={17} className="text-zinc-500 group-hover:text-indigo-400 shrink-0 transition-colors" />
                      )}
                      <span className="text-sm font-semibold truncate text-zinc-200 group-hover:text-white">{c.title || `Chat #${c.id}`}</span>
                    </div>

                    {/* Three Dots Menu Button on EACH Chat */}
                    <div className="relative shrink-0" data-dropdown-container="true">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuKey(activeMenuKey === `list-${c.id}` ? null : `list-${c.id}`);
                        }}
                        title="Chat options"
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-all duration-150 cursor-pointer"
                      >
                        <MoreVertical size={16} />
                      </button>

                      {activeMenuKey === `list-${c.id}` && (
                        <div className="absolute right-0 top-8 bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl py-2 z-50 min-w-[200px] qv-pop-in">
                          <button
                            onClick={() => {
                              setActiveMenuKey(null);
                              onRenameConversation(c);
                            }}
                            className="w-full text-left px-4 py-3 text-sm text-zinc-200 hover:bg-zinc-800 flex items-center gap-3 font-semibold cursor-pointer"
                          >
                            <Edit3 size={16} className="text-indigo-400" /> Rename chat
                          </button>

                          <button
                            onClick={() => {
                              setActiveMenuKey(null);
                              toggleConversationPin(c.id);
                            }}
                            className="w-full text-left px-4 py-3 text-sm text-zinc-200 hover:bg-zinc-800 flex items-center gap-3 font-semibold cursor-pointer"
                          >
                            <Pin size={16} className={c.is_pinned ? "text-amber-400 fill-amber-400" : "text-amber-400"} />
                            {c.is_pinned ? "Unpin from sidebar" : "Pin to sidebar"}
                          </button>

                          <button
                            onClick={() => {
                              setActiveMenuKey(null);
                              onAssignProject(c);
                            }}
                            className="w-full text-left px-4 py-3 text-sm text-zinc-200 hover:bg-zinc-800 flex items-center gap-3 font-semibold cursor-pointer"
                          >
                            <FolderKanban size={16} className="text-purple-400" />
                            {c.project_id ? "Change project" : "Add to project"}
                          </button>

                          <div className="my-1 border-t border-zinc-800" />

                          <button
                            onClick={() => {
                              setActiveMenuKey(null);
                              onDeleteConversation(c.id);
                            }}
                            className="w-full text-left px-4 py-3 text-sm text-rose-400 hover:bg-zinc-800 flex items-center gap-3 font-semibold cursor-pointer"
                          >
                            <Trash2 size={16} /> Delete chat
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredConversations.length === 0 && (
                <div className="text-center py-8 text-zinc-400 text-sm px-2 font-medium">
                  No conversations found. Start a new chat above!
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer: User Profile & Sign Out */}
        <div id="tour-sidebar-footer" className="mt-auto pt-3.5 border-t border-zinc-800/80 shrink-0">
          <div className="p-3.5 bg-zinc-900/80 rounded-2xl border border-zinc-800 flex items-center justify-between">
            <div
              onClick={onOpenSettings}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onOpenSettings(); }}
              title="Open Profile & Language Settings"
              className="flex items-center gap-3 min-w-0 cursor-pointer hover:opacity-90 transition-opacity"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-sm font-extrabold text-white shrink-0 shadow-md">
                {(username || 'U')[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-zinc-100 truncate">{username || 'User'}</p>
                <p className="text-xs text-zinc-400 font-semibold">Free Tier · {language}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={onLogout}
                title="Sign Out"
                className="p-2.5 text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 rounded-lg transition-all cursor-pointer"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Drag Resize Handle */}
        <div
          onMouseDown={() => setIsResizing(true)}
          className="hidden md:block absolute top-0 right-0 w-2 h-full cursor-col-resize hover:bg-cyan-500/50 transition-colors z-50"
        />
      </aside>
    </>
  );
}
