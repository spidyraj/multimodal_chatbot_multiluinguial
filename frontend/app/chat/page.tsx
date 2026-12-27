"use client";
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

// Modular Components
import Sidebar from './components/Sidebar';
import ChatHeader from './components/ChatHeader';
import MessageList from './components/MessageList';
import UploadDropzone from './components/UploadDropzone';
import ChatComposer from './components/ChatComposer';
import ProjectsSection, { ProjectItem } from './ProjectsSection';
import ConversationModals from './components/ConversationModals';
import SettingsModal from './components/SettingsModal';
import WalkthroughModal from './components/WalkthroughModal';
import CanvasPanel, { CanvasArtifact } from './components/CanvasPanel';
import SkillsSection from './components/SkillsSection';
import UtilitySection, { UtilityCategory } from './components/UtilitySection';
import ArtifactsSection from './components/ArtifactsSection';
import MinecraftGamesModal from './components/MinecraftGamesModal';
import { McSoundPack, playMcSound } from './utils/minecraftSounds';

// Shared Types
import { Message, ConversationItem, AppTheme, SkillItem, DEFAULT_SKILLS, AttachedFileItem } from './types/chat';

const SESSION_STORAGE_KEY = 'vault_chat_session_v1';
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export default function ChatPage() {
  const router = useRouter();

  // Canvas & Artifacts State
  const [activeCanvasArtifact, setActiveCanvasArtifact] = useState<CanvasArtifact | null>(null);
  const [showCanvas, setShowCanvas] = useState(false);


  // Core Chat State
  const [ragMessages, setRagMessages] = useState<Message[]>([]);
  const [audioMessages, setAudioMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'audio' | 'projects' | 'skills' | 'utility' | 'artifacts'>('chat');
  const [utilityCategory, setUtilityCategory] = useState<UtilityCategory>('all');
  const [customSkills, setCustomSkills] = useState<SkillItem[]>([]);
  const [language, setLanguage] = useState<'English' | 'Hindi'>('English');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<{ stop: () => void; onresult: unknown } | null>(null);
  const baseInputRef = useRef<string>('');
  const [queuedMessages, setQueuedMessages] = useState<string[]>([]);
  const queuedMessagesRef = useRef<string[]>([]);
  const [attachedFiles, setAttachedFiles] = useState<AttachedFileItem[]>([]);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [chatSessionId, setChatSessionId] = useState<string>(
    () => `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  );
  const [sessionHydrated, setSessionHydrated] = useState(false);
  const restoredFromSessionRef = useRef(false);
  const prevScopeRef = useRef<{ tab: string; mode: string; projectId: number | null } | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const stopRequestedRef = useRef(false);
  const [username, setUsername] = useState('');
  const [token, setToken] = useState('');

  // Theme: 'default' | 'minecraft'
  const [appTheme, setAppTheme] = useState<AppTheme>('default');
  const [mcSoundPack, setMcSoundPack] = useState<McSoundPack>('classic');
  const [showMcGames, setShowMcGames] = useState(false);

  // Mode: 'natural' (conversational AI + tools) vs 'document' (strict RAG)
  const [chatMode, setChatMode] = useState<'natural' | 'document'>('natural');

  // Modals & Walkthrough State
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showWalkthrough, setShowWalkthrough] = useState(false);
  const [walkthroughStep, setWalkthroughStep] = useState(0);

  // Sidebar Organization State
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [chatFilter, setChatFilter] = useState<'all' | 'pinned' | 'general' | 'project'>('all');
  const [allProjects, setAllProjects] = useState<ProjectItem[]>([]);
  const [pinnedProjects, setPinnedProjects] = useState<ProjectItem[]>([]);
  const [allConversations, setAllConversations] = useState<ConversationItem[]>([]);
  const [pinnedConversations, setPinnedConversations] = useState<ConversationItem[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);

  // Conversation Modals State (Rename & Move)
  const [renamingConv, setRenamingConv] = useState<ConversationItem | null>(null);
  const [renamingTitle, setRenamingTitle] = useState('');
  const [projectAssignModalConv, setProjectAssignModalConv] = useState<ConversationItem | null>(null);

  // Doc RAG State
  const [isDocsLoaded, setIsDocsLoaded] = useState(false);

  // Audio Chat State
  const [audioSessionId, setAudioSessionId] = useState<string | null>(null);
  const [audioChatHistory, setAudioChatHistory] = useState<[string, string][]>([]);
  const [isAudioProcessing, setIsAudioProcessing] = useState(false);
  const [audioSegments, setAudioSegments] = useState<{ start: number; end: number; text: string }[]>([]);
  const [showTranscript, setShowTranscript] = useState(false);
  const [audioSummary, setAudioSummary] = useState('');

  // Responsive Sidebar Layout
  const chatAreaRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [sidebarWidth, setSidebarWidth] = useState(420);
  const [isResizing, setIsResizing] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // API Utilities
  const cleanApiUrl = () =>
    (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000')
      .trim().replace(/^['\"]+|['\"]+$/g, '').replace(/\/+$/, '');

  const authHeaders = (extra?: Record<string, string>) => ({
    'Authorization': `Bearer ${token}`,
    ...extra,
  });

  // Sidebar drag resize
  useEffect(() => {
    if (!isResizing) return;
    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = Math.max(360, Math.min(650, e.clientX));
      setSidebarWidth(newWidth);
    };
    const handleMouseUp = () => setIsResizing(false);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  // Load Token, Username & Theme Preference
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (!storedToken) {
      router.push('/login');
      return;
    }
    setToken(storedToken);
    try {
      const payload = JSON.parse(atob(storedToken.split('.')[1]));
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        localStorage.removeItem('token');
        router.push('/login');
        return;
      }
      setUsername(payload.sub || payload.username || payload.email || 'User');
    } catch {
      localStorage.removeItem('token');
      router.push('/login');
      return;
    }

    const rawTheme = localStorage.getItem('vault_app_theme');
    const savedTheme: AppTheme = rawTheme === 'minecraft' ? 'minecraft' : 'default';
    setAppTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    try {
      const savedSkills = localStorage.getItem('vault_custom_skills');
      if (savedSkills) {
        setCustomSkills(JSON.parse(savedSkills));
      }
    } catch {
      /* ignore */
    }
  }, [router]);

  const allSkills: SkillItem[] = [...customSkills, ...DEFAULT_SKILLS];

  const handleAddSkill = (skill: Omit<SkillItem, 'id' | 'isDefault'>) => {
    const newSkill: SkillItem = {
      ...skill,
      id: `custom-${Date.now()}`,
      isDefault: false,
    };
    const updated = [newSkill, ...customSkills];
    setCustomSkills(updated);
    localStorage.setItem('vault_custom_skills', JSON.stringify(updated));
  };

  const handleDeleteSkill = (id: string) => {
    const updated = customSkills.filter((s) => s.id !== id);
    setCustomSkills(updated);
    localStorage.setItem('vault_custom_skills', JSON.stringify(updated));
  };

  const handleUseSkill = (slug: string) => {
    setActiveTab('chat');
    setSelectedProjectId(null);
    setInput(`/${slug} `);
  };

  // Theme Switcher Handlers
  const selectTheme = (th: AppTheme) => {
    setAppTheme(th);
    localStorage.setItem('vault_app_theme', th);
    document.documentElement.setAttribute('data-theme', th);
  };

  const cycleTheme = () => {
    const themes: AppTheme[] = ['default', 'minecraft'];
    const nextIdx = (themes.indexOf(appTheme) + 1) % themes.length;
    selectTheme(themes[nextIdx]);
  };

  const handleChangeMcSoundPack = (pack: McSoundPack) => {
    setMcSoundPack(pack);
    try {
      localStorage.setItem('vault_mc_sound_pack', pack);
    } catch {
      /* ignore */
    }
  };

  const cycleMcSoundPack = () => {
    const packs: McSoundPack[] = ['classic', 'retro', 'xp', 'off'];
    const next = packs[(packs.indexOf(mcSoundPack) + 1) % packs.length];
    handleChangeMcSoundPack(next);
    if (next !== 'off') playMcSound(next, 'xp');
  };

  // Load saved Minecraft sound pack & play game click sounds when in Minecraft theme
  useEffect(() => {
    try {
      const saved = localStorage.getItem('vault_mc_sound_pack') as McSoundPack | null;
      if (saved && ['classic', 'retro', 'xp', 'off'].includes(saved)) {
        setMcSoundPack(saved);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (appTheme !== 'minecraft' || mcSoundPack === 'off') return;
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest('button, a, [role="button"]');
      if (!interactive) return;
      if (interactive.getAttribute('data-mc-sound') === 'custom') return;
      playMcSound(mcSoundPack, 'click');
    };
    document.addEventListener('click', handleGlobalClick, true);
    return () => document.removeEventListener('click', handleGlobalClick, true);
  }, [appTheme, mcSoundPack]);

  // Restore chat session from sessionStorage (if within TTL)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.expiresAt === 'number' && Date.now() < parsed.expiresAt) {
          if (Array.isArray(parsed.ragMessages) && parsed.ragMessages.length > 0) {
            setRagMessages(parsed.ragMessages);
            restoredFromSessionRef.current = true;
          }
          if (Array.isArray(parsed.audioMessages) && parsed.audioMessages.length > 0) {
            setAudioMessages(parsed.audioMessages);
            restoredFromSessionRef.current = true;
          }
          if (parsed.activeTab) setActiveTab(parsed.activeTab);
          if (parsed.chatMode) setChatMode(parsed.chatMode);
          if (typeof parsed.input === 'string') setInput(parsed.input);
          if (Array.isArray(parsed.attachedFiles)) setAttachedFiles(parsed.attachedFiles);
          if (Array.isArray(parsed.queuedMessages)) {
            queuedMessagesRef.current = parsed.queuedMessages;
            setQueuedMessages(parsed.queuedMessages);
          }
          if (typeof parsed.chatSessionId === 'string' && parsed.chatSessionId) {
            setChatSessionId(parsed.chatSessionId);
          }
          if (typeof parsed.selectedProjectId === 'number' || parsed.selectedProjectId === null) {
            setSelectedProjectId(parsed.selectedProjectId);
          }
          if (typeof parsed.audioSessionId === 'string' || parsed.audioSessionId === null) {
            setAudioSessionId(parsed.audioSessionId);
          }
          if (parsed.activeCanvasArtifact) setActiveCanvasArtifact(parsed.activeCanvasArtifact);
          if (typeof parsed.showCanvas === 'boolean') setShowCanvas(parsed.showCanvas);
        } else {
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        }
      }
    } catch {
      /* ignore corrupted sessionStorage */
    } finally {
      setSessionHydrated(true);
    }
  }, []);

  // Persist active chat session to sessionStorage with debounced sliding TTL (zero typing lag)
  useEffect(() => {
    if (!sessionHydrated) return;
    const writeSnapshot = () => {
      const compactAttachments = attachedFiles.map((a) => ({
        ...a,
        extractedText: (a.extractedText || '').slice(0, 4000),
      }));
      const payload = {
        expiresAt: Date.now() + SESSION_TTL_MS,
        ragMessages,
        audioMessages,
        activeTab,
        chatMode,
        input,
        attachedFiles: compactAttachments,
        queuedMessages,
        chatSessionId,
        selectedProjectId,
        audioSessionId,
        activeCanvasArtifact,
        showCanvas,
      };
      try {
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
      } catch {
        try {
          sessionStorage.setItem(
            SESSION_STORAGE_KEY,
            JSON.stringify({
              ...payload,
              attachedFiles: compactAttachments.map((a) => ({ ...a, extractedText: '' })),
              activeCanvasArtifact: null,
            })
          );
        } catch {
          /* ignore quota errors */
        }
      }
    };
    const timer = window.setTimeout(writeSnapshot, 220);
    window.addEventListener('pagehide', writeSnapshot);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pagehide', writeSnapshot);
    };
  }, [
    sessionHydrated,
    ragMessages,
    audioMessages,
    activeTab,
    chatMode,
    input,
    attachedFiles,
    queuedMessages,
    chatSessionId,
    selectedProjectId,
    audioSessionId,
    activeCanvasArtifact,
    showCanvas,
  ]);

  // Fetch History & Projects
  useEffect(() => {
    if (!token) return;
    const fetchHistory = async () => {
      if (restoredFromSessionRef.current) return;
      try {
        // 1. Try stateless Redis -> MongoDB session context first
        if (chatSessionId) {
          const sessRes = await fetch(`${cleanApiUrl()}/conversations/mongo/sessions/${encodeURIComponent(chatSessionId)}?limit=200`, {
            headers: authHeaders(),
          });
          if (sessRes.ok) {
            const sessData: { messages?: { role: string; content: string; metadata?: { audio_url?: string } }[] } = await sessRes.json();
            if (Array.isArray(sessData.messages) && sessData.messages.length > 0) {
              setRagMessages(
                sessData.messages.map((m) => ({
                  role: m.role as 'user' | 'bot',
                  content: m.content,
                  audioUrl: m.metadata?.audio_url,
                }))
              );
              return;
            }
          }
        }

        // 2. Fallback to legacy SQL history
        const res = await fetch(`${cleanApiUrl()}/conversations/history?limit=100`, {
          headers: authHeaders(),
        });
        if (!res.ok) return;
        const data: { role: string; content: string; source: string }[] = await res.json();
        const docMsgs = data
          .filter((m) => m.source === 'document')
          .map((m) => ({ role: m.role as 'user' | 'bot', content: m.content }));
        const audioMsgs = data
          .filter((m) => m.source === 'audio')
          .map((m) => ({ role: m.role as 'user' | 'bot', content: m.content }));
        if (docMsgs.length) {
          setRagMessages(docMsgs);
          setIsDocsLoaded(true);
        }
        if (audioMsgs.length) setAudioMessages(audioMsgs);
      } catch {
        /* offline */
      }
    };
    fetchHistory();
    fetchPinnedData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Fetch Projects and Conversations
  const fetchPinnedData = async () => {
    if (!token) return;
    let projectsLoaded = false;
    let convsLoaded = false;
    try {
      const pRes = await fetch(`${cleanApiUrl()}/projects`, { headers: authHeaders() });
      if (pRes.ok) {
        const pData: ProjectItem[] = await pRes.json();
        setAllProjects(pData);
        setPinnedProjects(pData.filter((p) => p.is_pinned !== false));
        projectsLoaded = true;
      }
    } catch {
      /* offline */
    }

    try {
      const cRes = await fetch(`${cleanApiUrl()}/conversations/`, { headers: authHeaders() });
      if (cRes.ok) {
        const cData: ConversationItem[] = await cRes.json();
        setAllConversations(cData);
        setPinnedConversations(cData.filter((c) => c.is_pinned));
        convsLoaded = true;
      }
    } catch {
      /* offline */
    }

    if (!projectsLoaded) {
      const savedProjects = localStorage.getItem('vault_user_projects');
      let pData: ProjectItem[] = [];
      if (savedProjects) {
        try {
          pData = JSON.parse(savedProjects);
        } catch {
          pData = [];
        }
      }
      setAllProjects(pData);
      setPinnedProjects(pData.filter((p) => p.is_pinned !== false));
    }

    if (!convsLoaded) {
      const savedConvs = localStorage.getItem('vault_user_conversations');
      let cData: ConversationItem[] = [];
      if (savedConvs) {
        try {
          cData = JSON.parse(savedConvs);
        } catch {
          cData = [];
        }
      }
      setAllConversations(cData);
      setPinnedConversations(cData.filter((c) => c.is_pinned));
    }
  };

  const toggleProjectPin = async (id: number) => {
    try {
      const res = await fetch(`${cleanApiUrl()}/projects/${id}/pin`, {
        method: 'POST',
        headers: authHeaders(),
      });
      if (res.ok) {
        fetchPinnedData();
        return;
      }
    } catch {
      /* offline */
    }

    setAllProjects((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, is_pinned: !p.is_pinned } : p));
      localStorage.setItem('vault_user_projects', JSON.stringify(next));
      setPinnedProjects(next.filter((p) => p.is_pinned !== false));
      return next;
    });
  };

  const toggleConversationPin = async (id: number) => {
    try {
      const res = await fetch(`${cleanApiUrl()}/conversations/${id}/pin`, {
        method: 'POST',
        headers: authHeaders(),
      });
      if (res.ok) {
        fetchPinnedData();
        return;
      }
    } catch {
      /* offline */
    }

    setAllConversations((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, is_pinned: !c.is_pinned } : c));
      localStorage.setItem('vault_user_conversations', JSON.stringify(next));
      setPinnedConversations(next.filter((c) => c.is_pinned));
      return next;
    });
  };

  const handleNewChat = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    stopRequestedRef.current = false;
    setIsLoading(false);
    setInput('');
    queuedMessagesRef.current = [];
    setQueuedMessages([]);
    setRagMessages([]);
    setAudioMessages([]);
    setAttachedFiles([]);
    setIsDocsLoaded(false);
    setActiveTab('chat');
    setChatMode('natural');
    setAudioSessionId(null);
    setAudioSegments([]);
    setAudioSummary('');
    setSelectedProjectId(null);
    setMobileSidebarOpen(false);
    setShowCanvas(false);
    setActiveCanvasArtifact(null);
    setChatSessionId(`sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleNewChat();
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDeleteConversation = async (id: number) => {
    if (!confirm('Are you sure you want to delete this chat?')) return;
    try {
      const res = await fetch(`${cleanApiUrl()}/conversations/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.ok) {
        handleNewChat();
        fetchPinnedData();
        return;
      }
    } catch {
      /* offline */
    }

    setAllConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      localStorage.setItem('vault_user_conversations', JSON.stringify(next));
      setPinnedConversations(next.filter((c) => c.is_pinned));
      return next;
    });
    handleNewChat();
  };

  const handleSelectConversation = async (conv: ConversationItem) => {
    if (conv.project_id) {
      setSelectedProjectId(conv.project_id);
      setActiveTab('projects');
      return;
    }
    setSelectedProjectId(null);
    setActiveTab('chat');
    if (conv.session_id) {
      setChatSessionId(conv.session_id);
      try {
        const res = await fetch(
          `${cleanApiUrl()}/conversations/mongo/sessions/${encodeURIComponent(conv.session_id)}?limit=200`,
          { headers: authHeaders() }
        );
        if (res.ok) {
          const sessData: { messages?: { role: string; content: string; metadata?: { audio_url?: string } }[] } = await res.json();
          if (Array.isArray(sessData.messages)) {
            setRagMessages(
              sessData.messages.map((m) => ({
                role: m.role as 'user' | 'bot',
                content: m.content,
                audioUrl: m.metadata?.audio_url,
              }))
            );
          }
        }
      } catch {
        /* ignore offline */
      }
    }
  };

  const handleSaveRename = async () => {
    if (!renamingConv || !renamingTitle.trim()) return;
    const convId = renamingConv.id;
    const newTitle = renamingTitle.trim();
    try {
      const res = await fetch(`${cleanApiUrl()}/conversations/${convId}/title`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ title: newTitle }),
      });
      if (res.ok) {
        fetchPinnedData();
        setRenamingConv(null);
        return;
      }
    } catch {
      /* offline */
    }

    setAllConversations((prev) => {
      const next = prev.map((c) => (c.id === convId ? { ...c, title: newTitle } : c));
      localStorage.setItem('vault_user_conversations', JSON.stringify(next));
      setPinnedConversations(next.filter((c) => c.is_pinned));
      return next;
    });
    setRenamingConv(null);
  };

  const handleAssignProjectToConv = async (convId: number, projId: number | null) => {
    try {
      const res = await fetch(`${cleanApiUrl()}/conversations/${convId}/project`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ project_id: projId }),
      });
      if (res.ok) {
        fetchPinnedData();
        setProjectAssignModalConv(null);
        return;
      }
    } catch {
      /* offline */
    }

    setAllConversations((prev) => {
      const next = prev.map((c) => (c.id === convId ? { ...c, project_id: projId || undefined } : c));
      localStorage.setItem('vault_user_conversations', JSON.stringify(next));
      setPinnedConversations(next.filter((c) => c.is_pinned));
      return next;
    });
    setProjectAssignModalConv(null);
  };

  // Upload Handlers
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    doUploadDocs(e.target.files);
    e.target.value = '';
  };

  const doUploadDocs = async (files: FileList) => {
    setIsUploading(true);
    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append('files', file));
    formData.append('mode', 'replace');
    try {
      const res = await fetch(`${cleanApiUrl()}/upload`, {
        method: 'POST',
        headers: authHeaders(),
        body: formData,
      });
      if (res.ok) {
        setIsDocsLoaded(true);
        setChatMode('document');
        setRagMessages((prev) => [
          ...prev,
          { role: 'bot', content: `Indexed ${files.length} document(s) with neural vector embeddings. Switched to Strict Document RAG mode.` },
        ]);
      } else {
        alert('Document upload failed. Check the server logs.');
      }
    } catch {
      alert('Could not reach backend at ' + cleanApiUrl());
    } finally {
      setIsUploading(false);
    }
  };

  const handleAudioFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    doUploadAudio(e.target.files[0]);
    e.target.value = '';
  };

  const doUploadAudio = async (file: File) => {
    setIsAudioProcessing(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch(`${cleanApiUrl()}/audio/transcribe`, {
        method: 'POST',
        headers: authHeaders(),
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        setAudioSessionId(data.session_id);
        setAudioSegments(data.segments || []);
        setAudioSummary(data.summary || '');
        setAudioChatHistory([]);
        setAudioMessages([
          {
            role: 'bot',
            content: `**Audio Loaded:** "${file.name}"\n\n**Summary:**\n${data.summary || 'Summary generated.'}\n\nYou can now ask questions about this recording in ${language}.`,
          },
        ]);
      } else {
        alert('Audio transcription failed.');
      }
    } catch {
      alert('Could not reach backend at ' + cleanApiUrl());
    } finally {
      setIsAudioProcessing(false);
    }
  };

  const stopRecognitionCleanly = () => {
    if (recognitionRef.current) {
      recognitionRef.current.onresult = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    baseInputRef.current = '';
    setIsListening(false);
  };

  const enqueueMessage = (text: string) => {
    const next = [...queuedMessagesRef.current, text];
    queuedMessagesRef.current = next;
    setQueuedMessages(next);
  };

  const handleRemoveQueued = (index: number) => {
    const next = queuedMessagesRef.current.filter((_, i) => i !== index);
    queuedMessagesRef.current = next;
    setQueuedMessages(next);
  };

  const handleStopGeneration = () => {
    stopRequestedRef.current = true;
    abortControllerRef.current?.abort();
  };

  const handleFeedback = (msgIdx: number, vote: 'up' | 'down') => {
    const updater = (prev: Message[]) =>
      prev.map((m, i) => (i === msgIdx ? { ...m, feedback: m.feedback === vote ? null : vote } : m));
    if (activeTab === 'chat') {
      setRagMessages(updater);
    } else {
      setAudioMessages(updater);
    }
  };

  const handlePreviewAttachment = (file: AttachedFileItem) => {
    setActiveCanvasArtifact({
      type: file.previewType,
      title: file.filename,
      language: file.language,
      downloadUrl: file.downloadUrl,
      content: file.extractedText || file.note || '',
    });
    setShowCanvas(true);
  };

  const handleAttachFiles = async (files: FileList) => {
    setIsUploadingAttachment(true);
    try {
      const uploaded: AttachedFileItem[] = [];
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch(`${cleanApiUrl()}/tools/inspect-file`, {
          method: 'POST',
          headers: authHeaders(),
          body: formData,
        });
        if (res.ok) {
          const data = await res.json();
          const item: AttachedFileItem = {
            id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
            filename: data.filename || file.name,
            sizeBytes: data.size_bytes ?? file.size,
            mimeType: data.mime_type || file.type || 'application/octet-stream',
            previewType: data.preview_type || 'binary',
            language: data.language,
            canRead: Boolean(data.can_read),
            extractedText: data.extracted_text || '',
            downloadUrl: data.download_url || '',
            localPath: data.local_path || '',
            note: data.note || '',
          };
          uploaded.push(item);
        } else {
          alert(`Could not inspect "${file.name}" (${res.status}).`);
        }
      }
      if (uploaded.length > 0) {
        setAttachedFiles((prev) => [...prev, ...uploaded]);
        const unparsed = uploaded.find((u) => !u.canRead);
        if (unparsed) {
          handlePreviewAttachment(unparsed);
        }
      }
    } catch {
      alert('Failed to upload/inspect file in sandbox.');
    } finally {
      setIsUploadingAttachment(false);
    }
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachedFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const executeQuery = async (userText: string, attachmentsSnapshot: AttachedFileItem[] = []) => {
    setIsLoading(true);
    stopRequestedRef.current = false;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (activeTab === 'chat') {
      setRagMessages((prev) => [
        ...prev,
        {
          role: 'user',
          content: userText,
          attachments: attachmentsSnapshot.length > 0 ? attachmentsSnapshot : undefined,
        },
      ]);
      try {
        const historyTuples = ragMessages.map((m) => [
          m.role === 'user' ? m.content : '',
          m.role === 'bot' ? m.content : '',
        ]);

        let questionToSend = userText;
        let skillInstructions: string | undefined;
        const slashCmd = userText.match(/^\/([a-z0-9-]+)(?:\s+([\s\S]*))?$/i);
        if (slashCmd) {
          const matched = allSkills.find((s) => s.slug.toLowerCase() === slashCmd[1].toLowerCase());
          if (matched) {
            skillInstructions = `[Active Skill: /${matched.slug} (${matched.name})]\n${matched.instructions}`;
            questionToSend = (slashCmd[2] || '').trim() || `Apply the ${matched.name} skill.`;
          }
        }

        let attachmentContext: string | undefined;
        if (attachmentsSnapshot.length > 0) {
          attachmentContext = attachmentsSnapshot
            .map((att) =>
              att.canRead && att.extractedText
                ? `[Attached File: ${att.filename} (${att.previewType.toUpperCase()})]\n${att.extractedText}`
                : `[Attached File: ${att.filename} (${att.previewType.toUpperCase()}) — Preview only; ${att.note || 'no text extracted'}]`
            )
            .join('\n\n');
        }

        const combinedCustomInstructions = [skillInstructions, attachmentContext]
          .filter(Boolean)
          .join('\n\n') || undefined;

        const res = await fetch(`${cleanApiUrl()}/chat`, {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          signal: controller.signal,
          body: JSON.stringify({
            question: questionToSend,
            chat_history: historyTuples,
            language,
            mode: chatMode,
            approval_mode: 'custom',
            custom_instructions: combinedCustomInstructions,
            session_id: chatSessionId,
            attachment_paths: attachmentsSnapshot.map((f) => f.localPath).filter(Boolean),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.requires_approval && data.thread_id) {
            setRagMessages((prev) => [
              ...prev,
              {
                role: 'bot',
                content: data.answer,
                questionForRetry: userText,
                pendingAction: {
                  threadId: data.thread_id,
                  action: data.pending_action?.action || 'tool',
                  title: data.pending_action?.title || 'Export',
                  suggestedOptions: data.pending_action?.suggested_options || [],
                },
              },
            ]);
          } else {
            setRagMessages((prev) => [
              ...prev,
              { role: 'bot', content: data.answer, audioUrl: data.audio_url, questionForRetry: userText },
            ]);
            maybeAutoOpenArtifact(data.answer);
            fetchPinnedData();
          }
        } else if (res.status === 401) {
          localStorage.removeItem('token');
          setRagMessages((prev) => [
            ...prev,
            { role: 'bot', content: 'Session expired or invalid token. Redirecting to login...' },
          ]);
          router.push('/login');
        } else {
          let errMsg = `Error getting answer (${res.status}).`;
          try {
            const errData = await res.json();
            if (errData?.detail) errMsg = `Error (${res.status}): ${errData.detail}`;
          } catch {
            /* ignore */
          }
          setRagMessages((prev) => [
            ...prev,
            { role: 'bot', content: errMsg, questionForRetry: userText },
          ]);
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || stopRequestedRef.current) {
          setRagMessages((prev) => [
            ...prev,
            {
              role: 'bot',
              content: 'Generation stopped.',
              stopped: true,
              questionForRetry: userText,
            },
          ]);
        } else {
          setRagMessages((prev) => [
            ...prev,
            { role: 'bot', content: 'Network error connecting to backend.', questionForRetry: userText },
          ]);
        }
      }
    } else {
      if (!audioSessionId) {
        alert('Please upload an audio file first.');
        abortControllerRef.current = null;
        setIsLoading(false);
        return;
      }
      setAudioMessages((prev) => [...prev, { role: 'user', content: userText }]);
      try {
        const res = await fetch(`${cleanApiUrl()}/audio/chat`, {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          signal: controller.signal,
          body: JSON.stringify({
            session_id: audioSessionId,
            question: userText,
            chat_history: audioChatHistory,
            language,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setAudioChatHistory((prev) => [...prev, [userText, data.answer]]);
          setAudioMessages((prev) => [
            ...prev,
            { role: 'bot', content: data.answer, audioUrl: data.audio_url, questionForRetry: userText },
          ]);
        } else {
          setAudioMessages((prev) => [
            ...prev,
            { role: 'bot', content: 'Error getting audio answer.', questionForRetry: userText },
          ]);
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || stopRequestedRef.current) {
          setAudioMessages((prev) => [
            ...prev,
            {
              role: 'bot',
              content: 'Generation stopped.',
              stopped: true,
              questionForRetry: userText,
            },
          ]);
        } else {
          setAudioMessages((prev) => [
            ...prev,
            { role: 'bot', content: 'Network error connecting to audio service.', questionForRetry: userText },
          ]);
        }
      }
    }

    abortControllerRef.current = null;
    if (queuedMessagesRef.current.length > 0) {
      const [nextQ, ...rest] = queuedMessagesRef.current;
      queuedMessagesRef.current = rest;
      setQueuedMessages(rest);
      void executeQuery(nextQ);
    } else {
      setIsLoading(false);
    }
  };

  // Chat Execution Handlers
  const handleSendMessage = async () => {
    stopRecognitionCleanly();
    const attachmentsSnapshot = [...attachedFiles];
    const rawText = input.trim();
    if (!rawText && attachmentsSnapshot.length === 0) return;
    const userText = rawText || `Analyze the attached file(s): ${attachmentsSnapshot.map((a) => a.filename).join(', ')}`;
    setInput('');
    setAttachedFiles([]);
    if (isLoading) {
      enqueueMessage(userText);
      return;
    }
    await executeQuery(userText, attachmentsSnapshot);
  };

  const handleRetryOrEditQuestion = (question: string) => {
    if (!question.trim()) return;
    if (isLoading) {
      enqueueMessage(question.trim());
    } else {
      void executeQuery(question.trim());
    }
  };

  const maybeAutoOpenArtifact = (answer: unknown) => {
    const canvasMatch =
      typeof answer === 'string'
        ? answer.match(/<<<CANVAS:([^>]+)>>>\n?([\s\S]*?)<<<END_CANVAS>>>/)
        : null;
    if (!canvasMatch) return;
    const attrs = canvasMatch[1];
    const body = (canvasMatch[2] || '').trim();
    const getAttr = (k: string) => attrs.match(new RegExp(`${k}="([^"]*)"`, 'i'))?.[1];
    const rawType = (getAttr('type') || 'document').toLowerCase() as CanvasArtifact['type'];
    setActiveCanvasArtifact({
      type: rawType,
      title: getAttr('title') || 'Generated Artifact',
      language: getAttr('language'),
      downloadUrl: getAttr('download_url'),
      content: body,
    });
    setShowCanvas(true);
  };

  const handleResumeAction = async (threadId: string, approved: boolean, customInstruction?: string) => {
    setIsLoading(true);
    setRagMessages((prev) =>
      prev.map((m) =>
        m.pendingAction?.threadId === threadId
          ? { ...m, pendingAction: { ...m.pendingAction, resolved: true } }
          : m
      )
    );
    try {
      const res = await fetch(`${cleanApiUrl()}/chat/resume`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          thread_id: threadId,
          approved,
          custom_instruction: customInstruction,
          language,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setRagMessages((prev) => [
          ...prev,
          { role: 'bot', content: data.answer, audioUrl: data.audio_url },
        ]);
        maybeAutoOpenArtifact(data.answer);
        fetchPinnedData();
      } else {
        setRagMessages((prev) => [...prev, { role: 'bot', content: `Error resuming (${res.status}).` }]);
      }
    } catch {
      setRagMessages((prev) => [...prev, { role: 'bot', content: 'Network error resuming generation.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Speech Dictation (low-latency streaming interim results + clean start/stop toggle)
  const startListening = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    type SpeechRecognitionAlternative = { transcript: string };
    type SpeechRecognitionResult = {
      isFinal: boolean;
      [index: number]: SpeechRecognitionAlternative;
    };
    type SpeechRecognitionResultEvent = {
      resultIndex: number;
      results: {
        length: number;
        [index: number]: SpeechRecognitionResult;
      };
    };
    type SpeechRecognitionInstance = {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      onstart: (() => void) | null;
      onend: (() => void) | null;
      onerror: (() => void) | null;
      onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
      start: () => void;
      stop: () => void;
    };
    type SpeechRecognitionWindow = Window & {
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      speechRecognition?: new () => SpeechRecognitionInstance;
    };

    const speechWindow = window as SpeechRecognitionWindow;
    const SR = speechWindow.webkitSpeechRecognition || speechWindow.speechRecognition;
    if (!SR) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    const recognition = new SR();
    recognitionRef.current = recognition;
    baseInputRef.current = input.trim();

    recognition.lang = language === 'Hindi' ? 'hi-IN' : 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };
    recognition.onerror = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };
    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript || '';
        if (res.isFinal) {
          finalTranscript += text;
        } else {
          interimTranscript += text;
        }
      }
      const spoken = `${finalTranscript}${interimTranscript}`.trim();
      const prefix = baseInputRef.current;
      setInput(prefix && spoken ? `${prefix} ${spoken}` : spoken || prefix);
    };
    recognition.start();
  };

  const currentMessages = activeTab === 'chat' ? ragMessages : audioMessages;

  // Export & Sharing Helpers
  const chatToText = (msgs: Message[]) =>
    msgs.map((m) => `[${m.role === 'user' ? username.toUpperCase() || 'YOU' : 'AI'}]\n${m.content}`).join('\n\n---\n\n');

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownload = (fmt: 'txt' | 'json' | 'doc') => {
    const label = activeTab === 'chat' ? 'document_chat' : 'audio_chat';
    const msgs = currentMessages;
    if (fmt === 'txt') {
      downloadFile(chatToText(msgs), `${label}.txt`, 'text/plain');
    } else if (fmt === 'json') {
      downloadFile(JSON.stringify(msgs, null, 2), `${label}.json`, 'application/json');
    } else {
      const html = `<html><body style="font-family:Arial">${msgs
        .map((m) => `<p><b>${m.role === 'user' ? username.toUpperCase() || 'YOU' : 'AI'}:</b><br/>${m.content.replace(/\n/g, '<br/>')}</p><hr/>`)
        .join('')}</body></html>`;
      downloadFile(html, `${label}.doc`, 'application/msword');
    }
  };

  const handleDownloadTranscription = (fmt: 'json' | 'doc') => {
    if (!audioSessionId) return;
    const filename = `transcription_${audioSessionId.slice(0, 8)}`;
    if (fmt === 'json') {
      const data = {
        summary: audioSummary,
        transcript: audioSegments.map((s) => ({
          time: `${String(Math.floor(s.start / 60)).padStart(2, '0')}:${String(Math.floor(s.start % 60)).padStart(2, '0')}`,
          text: s.text,
        })),
      };
      downloadFile(JSON.stringify(data, null, 2), `${filename}.json`, 'application/json');
    } else {
      const transcriptHtml = audioSegments
        .map((s) => {
          const ts = `${String(Math.floor(s.start / 60)).padStart(2, '0')}:${String(Math.floor(s.start % 60)).padStart(2, '0')}`;
          return `<li><span style="color:#06b6d4;font-family:monospace">[${ts}]</span> ${s.text}</li>`;
        })
        .join('');
      const html = `
        <html><body style="font-family:Arial; line-height:1.6; padding:20px;">
          <h1 style="color:#818cf8;border-bottom:1px solid #ddd;padding-bottom:10px;">Audio Summary</h1>
          <p>${audioSummary.replace(/\n/g, '<br/>')}</p>
          <h1 style="color:#06b6d4;border-bottom:1px solid #ddd;padding-bottom:10px;margin-top:40px;">Full Transcription</h1>
          <ul style="list-style:none;padding:0;">${transcriptHtml}</ul>
        </body></html>
      `;
      downloadFile(html, `${filename}.doc`, 'application/msword');
    }
  };

  const handleShare = (platform: 'whatsapp' | 'gmail') => {
    const text = chatToText(currentMessages);
    const label = activeTab === 'chat' ? 'Document Chat' : 'Audio Chat';
    if (platform === 'whatsapp') {
      window.open(`https://wa.me/?text=${encodeURIComponent(`Query Vault ${label} History:\n\n${text.slice(0, 1500)}`)}`, '_blank', 'noopener,noreferrer');
    } else {
      window.open(`https://mail.google.com/mail/?view=cm&su=${encodeURIComponent(`Query Vault ${label} History`)}&body=${encodeURIComponent(text.slice(0, 3000))}`, '_blank', 'noopener,noreferrer');
    }
  };

  const handleClearChat = async () => {
    if (!confirm('Clear all chat history for this tab? This cannot be undone.')) return;
    const src = activeTab === 'chat' ? 'document' : 'audio';
    try {
      await fetch(`${cleanApiUrl()}/conversations/history?source=${src}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
    } catch {
      /* ignore */
    }
    if (activeTab === 'chat') setRagMessages([]);
    else setAudioMessages([]);
    setShowCanvas(false);
    setActiveCanvasArtifact(null);
  };

  // Filtered Conversations for Sidebar
  const filteredConversations = allConversations.filter((c) => {
    const matchSearch = !sidebarSearch || (c.title && c.title.toLowerCase().includes(sidebarSearch.toLowerCase()));
    if (!matchSearch) return false;
    if (chatFilter === 'pinned') return c.is_pinned;
    if (chatFilter === 'general') return !c.project_id;
    if (chatFilter === 'project') return !!c.project_id;
    return true;
  });

  // Keep Canvas scoped to the active chat/tab only (skip initial hydration)
  useEffect(() => {
    if (!sessionHydrated) return;
    const prev = prevScopeRef.current;
    prevScopeRef.current = { tab: activeTab, mode: chatMode, projectId: selectedProjectId };
    if (!prev) return;
    if (prev.tab !== activeTab || prev.mode !== chatMode || prev.projectId !== selectedProjectId) {
      setShowCanvas(false);
      setActiveCanvasArtifact(null);
    }
  }, [sessionHydrated, activeTab, chatMode, selectedProjectId]);

  return (
    <div className="flex h-screen bg-black text-white font-sans overflow-hidden" data-theme={appTheme}>
      {/* 1. MODULAR SIDEBAR */}
      <Sidebar
        sidebarWidth={sidebarWidth}
        isResizing={isResizing}
        setIsResizing={setIsResizing}
        mobileSidebarOpen={mobileSidebarOpen}
        setMobileSidebarOpen={setMobileSidebarOpen}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        skillsCount={allSkills.length}
        chatMode={chatMode}
        setChatMode={setChatMode}
        selectedProjectId={selectedProjectId}
        setSelectedProjectId={setSelectedProjectId}
        allProjects={allProjects}
        pinnedProjects={pinnedProjects}
        pinnedConversations={pinnedConversations}
        filteredConversations={filteredConversations}
        chatFilter={chatFilter}
        setChatFilter={setChatFilter}
        sidebarSearch={sidebarSearch}
        setSidebarSearch={setSidebarSearch}
        activeSessionId={chatSessionId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        toggleProjectPin={toggleProjectPin}
        toggleConversationPin={toggleConversationPin}
        onRenameConversation={(conv) => {
          setRenamingConv(conv);
          setRenamingTitle(conv.title);
        }}
        onDeleteConversation={handleDeleteConversation}
        onAssignProject={(conv) => setProjectAssignModalConv(conv)}
        onOpenSettings={() => setShowSettingsModal(true)}
        username={username}
        language={language}
        onLogout={() => {
          localStorage.removeItem('token');
          router.push('/login');
        }}
      />

      {/* 2. MAIN CONTENT AREA */}
      <main key={activeTab} className="flex-1 flex flex-col h-full bg-zinc-950/60 relative overflow-hidden qv-tab-enter">
        {activeTab === 'artifacts' ? (
          <ArtifactsSection
            token={token}
            cleanApiUrl={cleanApiUrl}
            ragMessages={ragMessages}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            onOpenArtifact={(art) => {
              setActiveCanvasArtifact(art);
              setShowCanvas(true);
            }}
          />
        ) : activeTab === 'utility' ? (
          <UtilitySection
            token={token}
            cleanApiUrl={cleanApiUrl}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            initialCategory={utilityCategory}
            onCategoryChange={setUtilityCategory}
            onOpenCanvas={(art) => {
              setActiveCanvasArtifact(art);
              setShowCanvas(true);
            }}
          />
        ) : activeTab === 'skills' ? (
          <SkillsSection
            token={token}
            cleanApiUrl={cleanApiUrl}
            defaultSkills={DEFAULT_SKILLS}
            customSkills={customSkills}
            onAddSkill={handleAddSkill}
            onDeleteSkill={handleDeleteSkill}
            onUseSkill={handleUseSkill}
          />
        ) : activeTab === 'projects' ? (
          <ProjectsSection
            token={token}
            cleanApiUrl={cleanApiUrl}
            username={username}
            language={language}
            targetProjectId={selectedProjectId}
            onProjectsUpdated={fetchPinnedData}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          />
        ) : (
          <>
            {/* STICKY TOP HEADER */}
            <ChatHeader
              activeTab={activeTab}
              chatMode={chatMode}
              appTheme={appTheme}
              cycleTheme={cycleTheme}
              mcSoundPack={mcSoundPack}
              onCycleMcSound={cycleMcSoundPack}
              onOpenMcGames={() => setShowMcGames(true)}
              onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
              hasMessages={currentMessages.length > 0}
              onDownload={handleDownload}
              onShare={handleShare}
              onClearChat={handleClearChat}
            />

            {/* MESSAGE LIST & DROPZONE CONTAINER */}
            <MessageList
              messages={currentMessages}
              cleanApiUrl={cleanApiUrl}
              chatAreaRef={chatAreaRef}
              scrollRef={scrollRef}
              appTheme={appTheme}
              isLoading={isLoading}
              onResumeAction={handleResumeAction}
              onRetryMessage={handleRetryOrEditQuestion}
              onEditQuestion={handleRetryOrEditQuestion}
              onFeedback={handleFeedback}
              onPreviewAttachment={handlePreviewAttachment}
              onOpenCanvas={(art) => {
                setActiveCanvasArtifact(art);
                setShowCanvas(true);
              }}
            >
              {(activeTab === 'audio' || (activeTab === 'chat' && chatMode === 'document')) && (
                <UploadDropzone
                  activeTab={activeTab}
                  isUploading={isUploading}
                  isDocsLoaded={isDocsLoaded}
                  onFileSelect={handleFileSelect}
                  isAudioProcessing={isAudioProcessing}
                  audioSessionId={audioSessionId}
                  onAudioFileSelect={handleAudioFileSelect}
                  audioSegments={audioSegments}
                  showTranscript={showTranscript}
                  setShowTranscript={setShowTranscript}
                  onDownloadTranscription={handleDownloadTranscription}
                />
              )}
            </MessageList>

            {/* INPUT COMPOSER */}
            <ChatComposer
              input={input}
              setInput={setInput}
              onSendMessage={handleSendMessage}
              onStopGeneration={handleStopGeneration}
              queuedMessages={queuedMessages}
              onRemoveQueued={handleRemoveQueued}
              attachedFiles={attachedFiles}
              isUploadingAttachment={isUploadingAttachment}
              onAttachFiles={handleAttachFiles}
              onRemoveAttachment={handleRemoveAttachment}
              onPreviewAttachment={handlePreviewAttachment}
              isLoading={isLoading}
              isListening={isListening}
              startListening={startListening}
              skills={allSkills}
              disabled={activeTab === 'audio' && !audioSessionId}
              placeholder={
                activeTab === 'chat'
                  ? chatMode === 'document'
                    ? `Ask anything about your uploaded documents... (${language})`
                    : `Ask anything, type / for skills, or generate charts/code... (${language})`
                  : audioSessionId
                  ? "Ask about the audio content..."
                  : "Upload an audio file first..."
              }
            />
          </>
        )}
      </main>

      {/* 3. INTERACTIVE SLIDE-OUT CANVAS PANEL */}
      <CanvasPanel
        isOpen={showCanvas}
        onClose={() => setShowCanvas(false)}
        artifact={activeCanvasArtifact}
        token={token}
        cleanApiUrl={cleanApiUrl}
      />


      {/* 3. MODULAR MODALS */}
      <ConversationModals
        renamingConv={renamingConv}
        setRenamingConv={setRenamingConv}
        renamingTitle={renamingTitle}
        setRenamingTitle={setRenamingTitle}
        onSaveRename={handleSaveRename}
        projectAssignModalConv={projectAssignModalConv}
        setProjectAssignModalConv={setProjectAssignModalConv}
        allProjects={allProjects}
        onAssignProjectToConv={handleAssignProjectToConv}
      />

      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        onStartTour={() => {
          setShowSettingsModal(false);
          setWalkthroughStep(0);
          setShowWalkthrough(true);
        }}
        appTheme={appTheme}
        selectTheme={selectTheme}
        language={language}
        setLanguage={setLanguage}
      />

      <WalkthroughModal
        isOpen={showWalkthrough}
        onClose={() => setShowWalkthrough(false)}
        walkthroughStep={walkthroughStep}
        setWalkthroughStep={setWalkthroughStep}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setSelectedProjectId={setSelectedProjectId}
        appTheme={appTheme}
      />

      <MinecraftGamesModal
        isOpen={showMcGames}
        onClose={() => setShowMcGames(false)}
        soundPack={mcSoundPack}
        onChangeSoundPack={handleChangeMcSoundPack}
      />
    </div>
  );
}
