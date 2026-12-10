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

// Shared Types
import { Message, ConversationItem, AppTheme } from './types/chat';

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
  const [activeTab, setActiveTab] = useState<'chat' | 'audio' | 'projects'>('chat');
  const [language, setLanguage] = useState<'English' | 'Hindi'>('English');
  const [isListening, setIsListening] = useState(false);
  const [username, setUsername] = useState('');
  const [token, setToken] = useState('');

  // Theme: 'neon' | 'roblox' | 'minecraft' | 'glass'
  const [appTheme, setAppTheme] = useState<AppTheme>('neon');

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
      setUsername(payload.sub || payload.username || payload.email || 'User');
    } catch {
      /* ignore */
    }

    const savedTheme = (localStorage.getItem('vault_app_theme') as AppTheme) || 'neon';
    setAppTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, [router]);

  // Theme Switcher Handlers
  const selectTheme = (th: AppTheme) => {
    setAppTheme(th);
    localStorage.setItem('vault_app_theme', th);
    document.documentElement.setAttribute('data-theme', th);
  };

  const cycleTheme = () => {
    const themes: AppTheme[] = ['neon', 'roblox', 'minecraft', 'glass'];
    const nextIdx = (themes.indexOf(appTheme) + 1) % themes.length;
    selectTheme(themes[nextIdx]);
  };

  // Fetch History & Projects
  useEffect(() => {
    if (!token) return;
    const fetchHistory = async () => {
      try {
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

  const handleDeleteConversation = async (id: number) => {
    if (!confirm('Are you sure you want to delete this chat?')) return;
    try {
      const res = await fetch(`${cleanApiUrl()}/conversations/${id}`, {
        method: 'DELETE',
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
      const next = prev.filter((c) => c.id !== id);
      localStorage.setItem('vault_user_conversations', JSON.stringify(next));
      setPinnedConversations(next.filter((c) => c.is_pinned));
      return next;
    });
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

  // Chat Execution Handlers
  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;
    const userText = input.trim();
    setInput('');
    setIsLoading(true);

    if (activeTab === 'chat') {
      setRagMessages((prev) => [...prev, { role: 'user', content: userText }]);
      try {
        const historyTuples = ragMessages.map((m) => [
          m.role === 'user' ? m.content : '',
          m.role === 'bot' ? m.content : '',
        ]);
        const res = await fetch(`${cleanApiUrl()}/chat`, {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ question: userText, chat_history: historyTuples, language, mode: chatMode }),
        });
        if (res.ok) {
          const data = await res.json();
          setRagMessages((prev) => [
            ...prev,
            { role: 'bot', content: data.answer, audioUrl: data.audio_url },
          ]);
          fetchPinnedData();
        } else {
          setRagMessages((prev) => [...prev, { role: 'bot', content: 'Error getting answer.' }]);
        }
      } catch {
        setRagMessages((prev) => [...prev, { role: 'bot', content: 'Network error connecting to backend.' }]);
      } finally {
        setIsLoading(false);
      }
    } else {
      if (!audioSessionId) {
        alert('Please upload an audio file first.');
        setIsLoading(false);
        return;
      }
      setAudioMessages((prev) => [...prev, { role: 'user', content: userText }]);
      try {
        const res = await fetch(`${cleanApiUrl()}/audio/chat`, {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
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
            { role: 'bot', content: data.answer, audioUrl: data.audio_url },
          ]);
        } else {
          setAudioMessages((prev) => [...prev, { role: 'bot', content: 'Error getting audio answer.' }]);
        }
      } catch {
        setAudioMessages((prev) => [...prev, { role: 'bot', content: 'Network error connecting to audio service.' }]);
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Speech Dictation
  const startListening = () => {
    type SpeechRecognitionResultEvent = {
      results: { [index: number]: { [index: number]: { transcript: string } } };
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
    recognition.lang = language === 'Hindi' ? 'hi-IN' : 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event) => {
      setInput(event.results[0][0].transcript);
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
      window.open(`https://wa.me/?text=${encodeURIComponent(`Query Vault ${label} History:\n\n${text.slice(0, 1500)}`)}`, '_blank');
    } else {
      window.open(`https://mail.google.com/mail/?view=cm&su=${encodeURIComponent(`Query Vault ${label} History`)}&body=${encodeURIComponent(text.slice(0, 3000))}`, '_blank');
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
        onNewChat={() => {
          setRagMessages([]);
          setAudioMessages([]);
          setIsDocsLoaded(false);
          setChatMode('natural');
          setAudioSessionId(null);
          setAudioSegments([]);
          setAudioSummary('');
          setSelectedProjectId(null);
          setMobileSidebarOpen(false);
        }}
        toggleProjectPin={toggleProjectPin}
        toggleConversationPin={toggleConversationPin}
        onRenameConversation={(conv) => {
          setRenamingConv(conv);
          setRenamingTitle(conv.title);
        }}
        onDeleteConversation={handleDeleteConversation}
        onAssignProject={(conv) => setProjectAssignModalConv(conv)}
        onOpenSettings={() => setShowSettingsModal(true)}
        onOpenWalkthrough={() => {
          setWalkthroughStep(0);
          setShowWalkthrough(true);
        }}
        cycleTheme={cycleTheme}
        appTheme={appTheme}
        username={username}
        language={language}
        setLanguage={setLanguage}
        onLogout={() => {
          localStorage.removeItem('token');
          router.push('/login');
        }}
      />

      {/* 2. MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col h-full bg-zinc-950/60 relative overflow-hidden">
        {activeTab === 'projects' ? (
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
              setChatMode={setChatMode}
              appTheme={appTheme}
              cycleTheme={cycleTheme}
              selectTheme={selectTheme}
              onOpenWalkthrough={() => {
                setWalkthroughStep(0);
                setShowWalkthrough(true);
              }}
              onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
              hasMessages={currentMessages.length > 0}
              onDownload={handleDownload}
              onShare={handleShare}
              onClearChat={handleClearChat}
              onToggleCanvas={() => {
                if (!activeCanvasArtifact && currentMessages.length > 0) {
                  // Fallback: create quick scratchpad code artifact
                  setActiveCanvasArtifact({
                    type: 'code',
                    title: 'Query Vault Scratchpad',
                    language: 'python',
                    content: '# Write Python code here and click "Run Code"\nprint("Hello from Query Vault sandboxed executor!")\n',
                  });
                }
                setShowCanvas((p) => !p);
              }}
              isCanvasOpen={showCanvas}
            />

            {/* MESSAGE LIST & DROPZONE CONTAINER (With animated Minecraft/Roblox floating voxel blocks) */}
            <MessageList
              messages={currentMessages}
              cleanApiUrl={cleanApiUrl}
              chatAreaRef={chatAreaRef}
              scrollRef={scrollRef}
              appTheme={appTheme}
              onOpenCanvas={(art) => {
                setActiveCanvasArtifact(art);
                setShowCanvas(true);
              }}
            >
              {(activeTab === 'audio' || chatMode === 'document' || currentMessages.length === 0) && (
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
              isLoading={isLoading}
              isListening={isListening}
              startListening={startListening}
              disabled={activeTab === 'audio' && !audioSessionId}
              placeholder={
                activeTab === 'chat'
                  ? `Ask anything about your documents... (${language})`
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
      />
    </div>
  );
}
