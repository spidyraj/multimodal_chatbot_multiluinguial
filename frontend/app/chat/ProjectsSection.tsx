"use client";
import React, { useState, useEffect, useRef } from "react";
import {
  FolderKanban, Plus, X, Search, Pin, MoreVertical, FileText,
  Trash2, Mic, Send, Loader2, ArrowLeft,
  Info, MessageSquare, Copy, Check, SlidersHorizontal,
  Sparkles, Rocket, Brain, FlaskConical, Palette, Zap,
  Code2, Globe, Bot, BarChart3, ShieldCheck, BookOpen,
  Atom, Target, Layers, Cpu, LucideIcon,
  Terminal, Lightbulb, Compass, Feather, Wand2, Boxes,
  Database, Gauge, Diamond, Stars, Microscope, Key,
  Mountain, Eye, Workflow, Anchor, Fingerprint, Radio,
  Hexagon, Flame, Lock, Menu
} from "lucide-react";

export type ProjectFileItem = {
  id: number;
  project_id: number;
  filename: string;
  file_size: number;
  file_type: string;
  created_at: string;
};

export type ProjectConversationItem = {
  id: number;
  title: string;
  is_pinned?: boolean;
  created_at: string;
  message_count: number;
};

export type ProjectItem = {
  id: number;
  name: string;
  description?: string;
  instruction?: string;
  icon?: string;
  color?: string;
  is_pinned?: boolean;
  created_at: string;
  files: ProjectFileItem[];
  conversations: ProjectConversationItem[];
};

type ProjectMessage = {
  id?: number;
  role: "user" | "bot";
  content: string;
  audioUrl?: string;
};

// ---------------------------------------------------------------------------
// Animated Project Faces — 40 faces with unique animations & categories
// ---------------------------------------------------------------------------
export type FaceAnimation = "pulse" | "spin" | "bounce" | "float" | "wave" | "shake" | "ping" | "heartbeat" | "none";
export type FaceCategory = "Tech" | "Science" | "Creative" | "Business" | "Security" | "Data";

export type MaterialFace = {
  id: string;
  label: string;
  icon: LucideIcon;
  animation: FaceAnimation;
  category: FaceCategory;
};

export type MaterialColor = {
  id: string;
  name: string;
  hex: string;
  bg: string;
  border: string;
  text: string;
  glow: string;
  ring: string;
  cardBorder: string;
  cardGlow: string;
};

export const MATERIAL_FACES: MaterialFace[] = [
  // ── TECH ──────────────────────────────────────────────────────────────────
  { id: "sparkles",    label: "Intelligence",  icon: Sparkles,     animation: "pulse",     category: "Tech"     },
  { id: "rocket",      label: "Velocity",       icon: Rocket,       animation: "bounce",    category: "Tech"     },
  { id: "cpu",         label: "Systems",        icon: Cpu,          animation: "spin",      category: "Tech"     },
  { id: "code",        label: "Engineering",    icon: Code2,        animation: "pulse",     category: "Tech"     },
  { id: "terminal",    label: "DevOps",         icon: Terminal,     animation: "shake",     category: "Tech"     },
  { id: "workflow",    label: "Pipeline",       icon: Workflow,     animation: "wave",      category: "Tech"     },
  { id: "bot",         label: "Autonomous AI",  icon: Bot,          animation: "heartbeat", category: "Tech"     },
  { id: "layers",      label: "Architecture",   icon: Layers,       animation: "float",     category: "Tech"     },
  { id: "boxes",       label: "Modular",        icon: Boxes,        animation: "bounce",    category: "Tech"     },
  { id: "gauge",       label: "Performance",    icon: Gauge,        animation: "spin",      category: "Tech"     },
  { id: "zap",         label: "Instant",        icon: Zap,          animation: "ping",      category: "Tech"     },
  { id: "radio",       label: "Signal",         icon: Radio,        animation: "ping",      category: "Tech"     },
  { id: "hexagon",     label: "Geometry",       icon: Hexagon,      animation: "spin",      category: "Tech"     },
  { id: "globe",       label: "Worldwide",      icon: Globe,        animation: "spin",      category: "Tech"     },
  { id: "compass",     label: "Navigation",     icon: Compass,      animation: "spin",      category: "Tech"     },
  // ── SCIENCE ───────────────────────────────────────────────────────────────
  { id: "atom",        label: "Science",        icon: Atom,         animation: "spin",      category: "Science"  },
  { id: "brain",       label: "Cognition",      icon: Brain,        animation: "pulse",     category: "Science"  },
  { id: "flask",       label: "Research",       icon: FlaskConical, animation: "bounce",    category: "Science"  },
  { id: "microscope",  label: "Deep Dive",      icon: Microscope,   animation: "float",     category: "Science"  },
  { id: "lightbulb",   label: "Innovation",     icon: Lightbulb,    animation: "heartbeat", category: "Science"  },
  { id: "stars",       label: "Astral",         icon: Stars,        animation: "ping",      category: "Science"  },
  // ── CREATIVE ──────────────────────────────────────────────────────────────
  { id: "palette",     label: "Creative",       icon: Palette,      animation: "wave",      category: "Creative" },
  { id: "feather",     label: "Editorial",      icon: Feather,      animation: "float",     category: "Creative" },
  { id: "wand",        label: "Magic",          icon: Wand2,        animation: "bounce",    category: "Creative" },
  { id: "flame",       label: "Energy",         icon: Flame,        animation: "shake",     category: "Creative" },
  { id: "diamond",     label: "Premium",        icon: Diamond,      animation: "ping",      category: "Creative" },
  { id: "eye",         label: "Vision",         icon: Eye,          animation: "pulse",     category: "Creative" },
  // ── BUSINESS ──────────────────────────────────────────────────────────────
  { id: "chart",       label: "Analytics",      icon: BarChart3,    animation: "float",     category: "Business" },
  { id: "target",      label: "Strategic",      icon: Target,       animation: "ping",      category: "Business" },
  { id: "book",        label: "Knowledge",      icon: BookOpen,     animation: "none",      category: "Business" },
  { id: "anchor",      label: "Stability",      icon: Anchor,       animation: "float",     category: "Business" },
  { id: "mountain",    label: "Endurance",      icon: Mountain,     animation: "none",      category: "Business" },
  // ── SECURITY ──────────────────────────────────────────────────────────────
  { id: "shield",      label: "Security",       icon: ShieldCheck,  animation: "pulse",     category: "Security" },
  { id: "fingerprint", label: "Identity",       icon: Fingerprint,  animation: "ping",      category: "Security" },
  { id: "key",         label: "Access",         icon: Key,          animation: "shake",     category: "Security" },
  { id: "lock",        label: "Secure Vault",   icon: Lock,         animation: "heartbeat", category: "Security" },
  // ── DATA ──────────────────────────────────────────────────────────────────
  { id: "database",    label: "Data Vault",     icon: Database,     animation: "pulse",     category: "Data"     },
  { id: "workflow2",   label: "Data Pipeline",  icon: Workflow,     animation: "wave",      category: "Data"     },
  { id: "layers2",     label: "Data Layers",    icon: Layers,       animation: "float",     category: "Data"     },
  { id: "boxes2",      label: "Containers",     icon: Boxes,        animation: "spin",      category: "Data"     },
  { id: "gauge2",      label: "Query Speed",    icon: Gauge,        animation: "spin",      category: "Data"     },
];

export const MATERIAL_COLORS: MaterialColor[] = [
  { id: "indigo",  name: "Deep Indigo",    hex: "#6366f1", bg: "bg-indigo-500/15",  border: "border-indigo-500/35",  text: "text-indigo-400",  glow: "hover:shadow-indigo-500/15 hover:border-indigo-500/50",  ring: "ring-indigo-500",  cardBorder: "border-indigo-500/40 hover:border-indigo-400",  cardGlow: "shadow-[0_0_25px_-5px_rgba(99,102,241,0.25)]"   },
  { id: "emerald", name: "Emerald Mint",   hex: "#10b981", bg: "bg-emerald-500/15", border: "border-emerald-500/35", text: "text-emerald-400", glow: "hover:shadow-emerald-500/15 hover:border-emerald-500/50", ring: "ring-emerald-500", cardBorder: "border-emerald-500/40 hover:border-emerald-400", cardGlow: "shadow-[0_0_25px_-5px_rgba(16,185,129,0.25)]"   },
  { id: "cyan",    name: "Electric Cyan",  hex: "#06b6d4", bg: "bg-cyan-500/15",    border: "border-cyan-500/35",    text: "text-cyan-400",    glow: "hover:shadow-cyan-500/15 hover:border-cyan-500/50",    ring: "ring-cyan-500",    cardBorder: "border-cyan-500/40 hover:border-cyan-400",    cardGlow: "shadow-[0_0_25px_-5px_rgba(6,182,212,0.25)]"    },
  { id: "violet",  name: "Royal Purple",   hex: "#a855f7", bg: "bg-purple-500/15",  border: "border-purple-500/35",  text: "text-purple-400",  glow: "hover:shadow-purple-500/15 hover:border-purple-500/50",  ring: "ring-purple-500",  cardBorder: "border-purple-500/40 hover:border-purple-400",  cardGlow: "shadow-[0_0_25px_-5px_rgba(168,85,247,0.25)]"  },
  { id: "rose",    name: "Coral Rose",     hex: "#f43f5e", bg: "bg-rose-500/15",    border: "border-rose-500/35",    text: "text-rose-400",    glow: "hover:shadow-rose-500/15 hover:border-rose-500/50",    ring: "ring-rose-500",    cardBorder: "border-rose-500/40 hover:border-rose-400",    cardGlow: "shadow-[0_0_25px_-5px_rgba(244,63,94,0.25)]"   },
  { id: "amber",   name: "Warm Amber",     hex: "#f59e0b", bg: "bg-amber-500/15",   border: "border-amber-500/35",   text: "text-amber-400",   glow: "hover:shadow-amber-500/15 hover:border-amber-500/50",   ring: "ring-amber-500",   cardBorder: "border-amber-500/40 hover:border-amber-400",   cardGlow: "shadow-[0_0_25px_-5px_rgba(245,158,11,0.25)]"  },
  { id: "teal",    name: "Teal Turquoise", hex: "#14b8a6", bg: "bg-teal-500/15",    border: "border-teal-500/35",    text: "text-teal-400",    glow: "hover:shadow-teal-500/15 hover:border-teal-500/50",    ring: "ring-teal-500",    cardBorder: "border-teal-500/40 hover:border-teal-400",    cardGlow: "shadow-[0_0_25px_-5px_rgba(20,184,166,0.25)]"  },
  { id: "orange",  name: "Solar Orange",   hex: "#f97316", bg: "bg-orange-500/15",  border: "border-orange-500/35",  text: "text-orange-400",  glow: "hover:shadow-orange-500/15 hover:border-orange-500/50",  ring: "ring-orange-500",  cardBorder: "border-orange-500/40 hover:border-orange-400",  cardGlow: "shadow-[0_0_25px_-5px_rgba(249,115,22,0.25)]"  },
  { id: "sky",     name: "Sky Blue",       hex: "#0ea5e9", bg: "bg-sky-500/15",     border: "border-sky-500/35",     text: "text-sky-400",     glow: "hover:shadow-sky-500/15 hover:border-sky-500/50",     ring: "ring-sky-500",     cardBorder: "border-sky-500/40 hover:border-sky-400",     cardGlow: "shadow-[0_0_25px_-5px_rgba(14,165,233,0.25)]"  },
  { id: "fuchsia", name: "Hot Fuchsia",    hex: "#d946ef", bg: "bg-fuchsia-500/15", border: "border-fuchsia-500/35", text: "text-fuchsia-400", glow: "hover:shadow-fuchsia-500/15 hover:border-fuchsia-500/50", ring: "ring-fuchsia-500", cardBorder: "border-fuchsia-500/40 hover:border-fuchsia-400", cardGlow: "shadow-[0_0_25px_-5px_rgba(217,70,239,0.25)]" },
  { id: "lime",    name: "Electric Lime",  hex: "#84cc16", bg: "bg-lime-500/15",    border: "border-lime-500/35",    text: "text-lime-400",    glow: "hover:shadow-lime-500/15 hover:border-lime-500/50",    ring: "ring-lime-500",    cardBorder: "border-lime-500/40 hover:border-lime-400",    cardGlow: "shadow-[0_0_25px_-5px_rgba(132,204,22,0.25)]"  },
  { id: "pink",    name: "Bubblegum Pink", hex: "#ec4899", bg: "bg-pink-500/15",    border: "border-pink-500/35",    text: "text-pink-400",    glow: "hover:shadow-pink-500/15 hover:border-pink-500/50",    ring: "ring-pink-500",    cardBorder: "border-pink-500/40 hover:border-pink-400",    cardGlow: "shadow-[0_0_25px_-5px_rgba(236,72,153,0.25)]"  },
];

export function getMaterialFace(iconId?: string): MaterialFace {
  return MATERIAL_FACES.find((f) => f.id === iconId) || MATERIAL_FACES[0];
}

export function getMaterialColor(colorId?: string): MaterialColor {
  return MATERIAL_COLORS.find((c) => c.id === colorId) || MATERIAL_COLORS[0];
}

/** Returns the CSS animation class for a face animation type */
export function getFaceAnimClass(anim: FaceAnimation): string {
  switch (anim) {
    case "pulse":     return "animate-pulse";
    case "spin":      return "animate-spin [animation-duration:5s]";
    case "bounce":    return "animate-bounce";
    case "float":     return "animate-float";
    case "wave":      return "animate-wave";
    case "shake":     return "animate-shake";
    case "ping":      return "animate-faceping";
    case "heartbeat": return "animate-heartbeat";
    default:          return "";
  }
}

/** Auto-picks the next unused face (sequential, guaranteed unique) */
export function getNextAutoFace(usedIds: Set<string>): MaterialFace {
  return (
    MATERIAL_FACES.find((f) => !usedIds.has(f.id)) ||
    MATERIAL_FACES[Math.floor(Math.random() * MATERIAL_FACES.length)]
  );
}

export const DEFAULT_DEMO_PROJECTS: ProjectItem[] = [];

interface ProjectsSectionProps {
  token: string;
  cleanApiUrl: () => string;
  username: string;
  language: "English" | "Hindi";
  targetProjectId?: number | null;
  onProjectsUpdated?: () => void;
  onOpenMobileSidebar?: () => void;
}

export default function ProjectsSection({
  token,
  cleanApiUrl,
  username,
  language,
  targetProjectId,
  onProjectsUpdated,
  onOpenMobileSidebar,
}: ProjectsSectionProps) {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Modals & New Project Form
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");
  const [newProjectIcon, setNewProjectIcon] = useState("sparkles");
  const [newProjectColor, setNewProjectColor] = useState("indigo");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [faceCategory, setFaceCategory] = useState<"All" | FaceCategory>("All");

  const [showInstructionsModal, setShowInstructionsModal] = useState(false);
  const [instructionsText, setInstructionsText] = useState("");

  const [showOptionsMenu, setShowOptionsMenu] = useState(false);


  // Project Chat State
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [activeConvTitle, setActiveConvTitle] = useState<string>("");
  const [messages, setMessages] = useState<ProjectMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const authHeaders = (extra?: Record<string, string>) => ({
    Authorization: `Bearer ${token}`,
    ...extra,
  });

  // Load projects list
  const fetchProjects = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${cleanApiUrl()}/projects`, {
        headers: authHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
        return;
      }
    } catch (err) {
      console.warn("Backend offline, using local/demo projects for testing:", err);
    } finally {
      setIsLoading(false);
    }

    // Local storage fallback (no dummy data)
    const saved = localStorage.getItem("vault_user_projects");
    if (saved) {
      try {
        setProjects(JSON.parse(saved));
      } catch {
        setProjects([]);
      }
    } else {
      setProjects([]);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProjects();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Load single project details
  const refreshSelectedProject = async (id: number) => {
    try {
      const res = await fetch(`${cleanApiUrl()}/projects/${id}`, {
        headers: authHeaders(),
      });
      if (res.ok) {
        const data: ProjectItem = await res.json();
        setSelectedProject(data);
        setInstructionsText(data.instruction || "");
        return;
      }
    } catch {
      /* offline */
    }

    // Local fallback
    const found = projects.find((p) => p.id === id);
    if (found) {
      setSelectedProject(found);
      setInstructionsText(found.instruction || "");
    }
  };

  useEffect(() => {
    if (targetProjectId) {
      refreshSelectedProject(targetProjectId);
    } else {
      setSelectedProject(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetProjectId]);

  const handleSelectProject = (project: ProjectItem) => {
    setSelectedProject(project);
    setInstructionsText(project.instruction || "");
    setActiveConvId(null);
    setActiveConvTitle("");
    setMessages([]);
    setShowOptionsMenu(false);
  };

  // Toggle Project Pin
  const handleTogglePin = async (id: number) => {
    try {
      const res = await fetch(`${cleanApiUrl()}/projects/${id}/pin`, {
        method: "POST",
        headers: authHeaders(),
      });
      if (res.ok) {
        const updated = await res.json();
        setProjects((prev) => {
          const next = prev.map((p) => (p.id === id ? { ...p, is_pinned: updated.is_pinned } : p));
          localStorage.setItem("vault_user_projects", JSON.stringify(next));
          return next;
        });
        if (selectedProject?.id === id) {
          setSelectedProject((prev) =>
            prev ? { ...prev, is_pinned: updated.is_pinned } : null
          );
        }
        if (onProjectsUpdated) onProjectsUpdated();
        return;
      }
    } catch {
      /* offline */
    }

    // Local toggle fallback
    setProjects((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, is_pinned: !p.is_pinned } : p));
      localStorage.setItem("vault_user_projects", JSON.stringify(next));
      return next;
    });
    if (selectedProject?.id === id) {
      setSelectedProject((prev) =>
        prev ? { ...prev, is_pinned: !prev.is_pinned } : null
      );
    }
    if (onProjectsUpdated) onProjectsUpdated();
  };

  // Open Create Modal — auto-assigns next unused face
  const handleOpenCreateModal = () => {
    const usedFaces = new Set(projects.map((p) => p.icon).filter(Boolean) as string[]);
    const autoFace = getNextAutoFace(usedFaces);
    const randomColor = MATERIAL_COLORS[Math.floor(Math.random() * MATERIAL_COLORS.length)].id;
    setNewProjectIcon(autoFace.id);
    setNewProjectColor(randomColor);
    setNewProjectName("");
    setNewProjectDesc("");
    setShowCreateModal(true);
  };

  // Create Project
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    // Check duplicate face
    const isDuplicateFace = projects.some((p) => p.icon === newProjectIcon);
    if (isDuplicateFace) {
      alert("This project face is already assigned to an existing project! Each project must have a distinct, unique face.");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch(`${cleanApiUrl()}/projects`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          name: newProjectName.trim(),
          description: newProjectDesc.trim(),
          icon: newProjectIcon,
          color: newProjectColor,
        }),
      });

      if (res.ok) {
        const created: ProjectItem = await res.json();
        setProjects((prev) => {
          const next = [created, ...prev];
          localStorage.setItem("vault_user_projects", JSON.stringify(next));
          return next;
        });
        setShowCreateModal(false);
        if (onProjectsUpdated) onProjectsUpdated();
        handleSelectProject(created);
        return;
      }
    } catch (err) {
      console.warn("Backend offline, creating local project:", err);
    } finally {
      setIsSubmitting(false);
    }

    // Local fallback
    const localProj: ProjectItem = {
      id: Date.now(),
      name: newProjectName.trim(),
      description: newProjectDesc.trim(),
      instruction: "",
      icon: newProjectIcon,
      color: newProjectColor,
      is_pinned: true,
      created_at: new Date().toISOString(),
      files: [],
      conversations: [],
    };
    setProjects((prev) => {
      const next = [localProj, ...prev];
      localStorage.setItem("vault_user_projects", JSON.stringify(next));
      return next;
    });
    setShowCreateModal(false);
    if (onProjectsUpdated) onProjectsUpdated();
    handleSelectProject(localProj);
  };

  // Delete Project
  const handleDeleteProject = async (id: number) => {
    if (!confirm("Are you sure you want to delete this project? This will delete all its context files and chat history.")) {
      return;
    }
    try {
      const res = await fetch(`${cleanApiUrl()}/projects/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (res.ok) {
        setProjects((prev) => {
          const next = prev.filter((p) => p.id !== id);
          localStorage.setItem("vault_user_projects", JSON.stringify(next));
          return next;
        });
        if (selectedProject?.id === id) {
          setSelectedProject(null);
        }
        if (onProjectsUpdated) onProjectsUpdated();
        return;
      }
    } catch (err) {
      console.warn("Backend offline, deleting local project:", err);
    }

    // Local delete fallback
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== id);
      localStorage.setItem("vault_user_projects", JSON.stringify(next));
      return next;
    });
    if (selectedProject?.id === id) {
      setSelectedProject(null);
    }
    if (onProjectsUpdated) onProjectsUpdated();
  };

  // Update Instructions
  const handleSaveInstructions = async () => {
    if (!selectedProject) return;
    try {
      const res = await fetch(`${cleanApiUrl()}/projects/${selectedProject.id}`, {
        method: "PUT",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          instruction: instructionsText.trim(),
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setSelectedProject((prev) => (prev ? { ...prev, instruction: updated.instruction } : null));
        setShowInstructionsModal(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Upload Context Files
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !selectedProject) return;
    const files = e.target.files;
    setIsUploadingFiles(true);

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append("files", files[i]);
    }

    try {
      const res = await fetch(`${cleanApiUrl()}/projects/${selectedProject.id}/files`, {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });

      if (res.ok) {
        await refreshSelectedProject(selectedProject.id);
      } else {
        const err = await res.json();
        alert(err.detail || "Failed to upload project files");
      }
    } catch (err) {
      console.error("Upload error", err);
      alert("Failed to upload files");
    } finally {
      setIsUploadingFiles(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Delete Context File
  const handleDeleteFile = async (fileId: number) => {
    if (!selectedProject) return;
    try {
      const res = await fetch(
        `${cleanApiUrl()}/projects/${selectedProject.id}/files/${fileId}`,
        {
          method: "DELETE",
          headers: authHeaders(),
        }
      );
      if (res.ok) {
        await refreshSelectedProject(selectedProject.id);
      }
    } catch (err) {
      console.error("File delete error", err);
    }
  };

  // Open a previous conversation
  const handleOpenConversation = async (conv: ProjectConversationItem) => {
    if (!selectedProject) return;
    try {
      const res = await fetch(
        `${cleanApiUrl()}/projects/${selectedProject.id}/conversations/${conv.id}/messages`,
        { headers: authHeaders() }
      );
      if (res.ok) {
        const msgs = await res.json();
        setMessages(msgs);
        setActiveConvId(conv.id);
        setActiveConvTitle(conv.title);
      }
    } catch (err) {
      console.error("Failed to load conversation", err);
    }
  };

  // Send message in Project
  const handleSendProjectMessage = async () => {
    if (!chatInput.trim() || !selectedProject || isSending) return;
    const userQuestion = chatInput.trim();
    setChatInput("");
    setIsSending(true);

    const userMsg: ProjectMessage = { role: "user", content: userQuestion };
    setMessages((prev) => [...prev, userMsg]);

    const historyTuples = messages.map((m) => [m.role === "user" ? m.content : "", m.role === "bot" ? m.content : ""]);

    try {
      const res = await fetch(`${cleanApiUrl()}/projects/${selectedProject.id}/chat`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          question: userQuestion,
          chat_history: historyTuples,
          conversation_id: activeConvId,
          language: language,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const botMsg: ProjectMessage = {
          role: "bot",
          content: data.answer,
          audioUrl: data.audio_url,
        };
        setMessages((prev) => [...prev, botMsg]);
        if (!activeConvId && data.conversation_id) {
          setActiveConvId(data.conversation_id);
          setActiveConvTitle(data.conversation_title || userQuestion.slice(0, 30));
          await refreshSelectedProject(selectedProject.id);
        }
      } else {
        const err = await res.json();
        setMessages((prev) => [
          ...prev,
          { role: "bot", content: `Error: ${err.detail || "Unable to generate answer."}` },
        ]);
      }
    } catch (err) {
      console.warn("Project chat backend offline, responding in local demo mode:", err);
      const demoReply = `I am analyzing your query regarding "${userQuestion}" within project "${selectedProject.name}".\n\n📌 **Project Context**: ${selectedProject.description || 'No description'}\n🧠 **Custom Persona**: ${selectedProject.instruction || 'Standard AI Assistant'}\n📁 **Grounding**: Synthesized from ${selectedProject.files.length} project context files.\n\n*(Running in local demo test mode. When the FastAPI backend is running on port 8000, responses are dynamically retrieved using Pinecone vector search.)*`;
      setMessages((prev) => [
        ...prev,
        { role: "bot", content: demoReply },
      ]);
    } finally {
      setIsSending(false);
      chatScrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  };

  // Voice Input
  const startListening = () => {
    if (!("webkitSpeechRecognition" in window) && !("speechRecognition" in window)) {
      alert("Speech recognition not supported in this browser.");
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = (window as any).webkitSpeechRecognition || (window as any).speechRecognition;
    const recognition = new SR();
    recognition.lang = language === "Hindi" ? "hi-IN" : "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      setChatInput(event.results[0][0].transcript);
    };
    recognition.start();
  };

  const formatDate = (dateString: string) => {
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    } catch {
      return dateString;
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} kB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Capacity calculation
  const totalBytes = selectedProject?.files?.reduce((acc, f) => acc + (f.file_size || 0), 0) || 0;
  const capacityPercent = Math.min(Math.round((totalBytes / (10 * 1024 * 1024)) * 100), 100);

  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const previewFace = getMaterialFace(newProjectIcon);
  const previewColor = getMaterialColor(newProjectColor);
  const PreviewIcon = previewFace.icon;

  // ----------------------------------------------------
  // VIEW 1: PROJECTS LIST VIEW (With Material Faces)
  // ----------------------------------------------------
  if (!selectedProject) {
    return (
      <div className="flex-1 flex flex-col h-full bg-[#0d0e12] text-zinc-100 overflow-y-auto px-4 sm:px-8 md:px-16 py-6 md:py-10">
        <div className="max-w-5xl mx-auto w-full">
          {/* Header Row */}
          <div className="flex items-center justify-between mb-8 gap-3">
            <div className="flex items-center gap-3">
              {onOpenMobileSidebar && (
                <button
                  onClick={onOpenMobileSidebar}
                  className="md:hidden p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors"
                  title="Open sidebar"
                >
                  <Menu size={20} />
                </button>
              )}
              <div>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-zinc-100">
                  Projects
                </h1>
                <p className="text-xs text-zinc-400 mt-1">
                  Spaces with tailored instructions, distinct animated faces, and context memory
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative hidden sm:block">
                <Search size={16} className="absolute left-3 top-3 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Search projects..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-zinc-900/80 border border-zinc-800 rounded-xl pl-9 pr-4 py-2 text-sm text-zinc-200 outline-none focus:border-zinc-600 transition-all w-56"
                />
              </div>

              <button
                onClick={handleOpenCreateModal}
                className="flex items-center gap-2 bg-zinc-100 text-zinc-900 hover:bg-white px-4 py-2 rounded-xl text-sm font-semibold transition-all shadow-md active:scale-95"
              >
                <Plus size={16} /> Create project
              </button>
            </div>
          </div>

          {/* Loading */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24 text-zinc-500">
              <Loader2 className="animate-spin mb-3" size={32} />
              <p className="text-sm">Loading projects...</p>
            </div>
          ) : filteredProjects.length === 0 ? (
            /* Empty state */
            <div className="border border-dashed border-zinc-800 rounded-3xl p-12 text-center max-w-lg mx-auto mt-12 bg-zinc-950/40">
              <div className="w-16 h-16 rounded-2xl bg-zinc-900 flex items-center justify-center mx-auto mb-4 text-purple-400">
                <FolderKanban size={32} />
              </div>
              <h3 className="text-xl font-medium text-zinc-200 mb-2">No projects yet</h3>
              <p className="text-zinc-400 text-sm mb-6">
                Organize your chats, tailor responses with custom instructions, and upload context files for specific tasks.
              </p>
              <button
                onClick={handleOpenCreateModal}
                className="inline-flex items-center gap-2 bg-zinc-100 text-zinc-900 hover:bg-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-md active:scale-95"
              >
                <Plus size={16} /> Create your first project
              </button>
            </div>
          ) : (
            /* Projects Grid with Material Faces & Theme Colored Borders */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredProjects.map((p) => {
                const face = getMaterialFace(p.icon);
                const color = getMaterialColor(p.color);
                const FaceIcon = face.icon;
                const animClass = getFaceAnimClass(face.animation);

                return (
                  <div
                    key={p.id}
                    onClick={() => handleSelectProject(p)}
                    className={`group relative glass rounded-3xl p-6 transition-all duration-300 cursor-pointer border-2 ${color.cardBorder} ${color.cardGlow} hover:scale-[1.02] flex flex-col justify-between min-h-[185px]`}
                  >
                    <div>
                      {/* Top Row: Animated Face Avatar */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          {/* Animated face icon — each has its own animation personality */}
                          <div className="relative shrink-0">
                            {/* Ping ring for ping-type animations */}
                            {face.animation === "ping" && (
                              <span className={`absolute inset-0 rounded-2xl ${color.bg} border ${color.border} animate-ping opacity-40`} />
                            )}
                            <div
                              className={`relative w-13 h-13 rounded-2xl ${color.bg} ${color.border} border-2 flex items-center justify-center ${color.text} shadow-inner transition-transform group-hover:scale-110`}
                              style={{ width: 52, height: 52 }}
                            >
                              <FaceIcon size={26} className={animClass} />
                            </div>
                            {/* Category badge */}
                            <span className="absolute -bottom-1 -right-1 text-[9px] bg-zinc-900/90 border border-zinc-700/60 text-zinc-400 px-1.5 py-0.5 rounded-full font-mono leading-none">
                              {face.category[0]}
                            </span>
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-zinc-100 group-hover:text-white transition-colors tracking-tight">
                              {p.name}
                            </h3>
                            <span className={`text-xs font-medium tracking-wide ${color.text} flex items-center gap-1`}>
                              {face.label}
                              <span className="text-zinc-600">•</span>
                              <span className="text-zinc-500 text-[10px] uppercase font-mono">{face.animation}</span>
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTogglePin(p.id);
                            }}
                            title={p.is_pinned !== false ? "Pinned (click to unpin)" : "Click to pin to sidebar"}
                            className={`p-2 rounded-xl transition-all ${
                              p.is_pinned !== false
                                ? "text-purple-400 bg-purple-950/40 hover:bg-purple-950/60"
                                : "opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-zinc-100"
                            }`}
                          >
                            <Pin size={15} className={p.is_pinned !== false ? "fill-purple-400" : ""} />
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteProject(p.id);
                            }}
                            title="Delete project"
                            className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-rose-400 transition-all p-2"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      <p className="text-zinc-300 text-base leading-relaxed line-clamp-2 pl-0.5 mt-2">
                        {p.description || "No description provided"}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs md:text-sm text-zinc-400 mt-5 pt-3 border-t border-zinc-800/60">
                      <span>{formatDate(p.created_at)}</span>
                      <span>
                        {p.files?.length || 0} docs • {p.conversations?.length || 0} chats
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* CREATE A PROJECT MODAL (With Material Faces & Color Picker) */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#1e1e22] border border-zinc-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-semibold text-white">Create a project</h2>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-zinc-400 hover:text-white transition-colors p-1"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Dynamic Live Avatar Preview — animated */}
              <div className="flex items-center gap-4 p-4 bg-[#151518] rounded-2xl border border-zinc-800 mb-5">
                <div className="relative shrink-0">
                  {previewFace.animation === "ping" && (
                    <span className={`absolute inset-0 rounded-2xl ${previewColor.bg} border ${previewColor.border} animate-ping opacity-50`} />
                  )}
                  <div
                    className={`relative w-16 h-16 rounded-2xl ${previewColor.bg} ${previewColor.border} border-2 flex items-center justify-center ${previewColor.text} shadow-xl`}
                  >
                    <PreviewIcon size={30} className={getFaceAnimClass(previewFace.animation)} />
                  </div>
                </div>
                <div className="overflow-hidden flex-1">
                  <div className="text-xs uppercase font-mono tracking-wider text-zinc-500 mb-0.5">Live Preview</div>
                  <div className="text-base font-semibold text-zinc-100 truncate">{newProjectName.trim() || "Untitled Project"}</div>
                  <div className="text-xs text-zinc-400 flex items-center gap-2 mt-1">
                    <span className={`${previewColor.text} font-medium`}>{previewFace.label}</span>
                    <span className="text-zinc-700">•</span>
                    <span className="text-zinc-500 font-mono">{previewColor.name}</span>
                    <span className="text-zinc-700">•</span>
                    <span className="text-zinc-500 uppercase font-mono text-[10px] bg-zinc-800/60 px-1.5 py-0.5 rounded">{previewFace.animation}</span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleCreateProject} className="space-y-5">
                {/* Face & Color Selectors with Duplicate Prevention */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Project Face ({MATERIAL_FACES.length} unique, animated)
                    </label>
                    <span className="text-[11px] text-amber-400/90 font-medium">Auto-assigned · No duplicates</span>
                  </div>

                  {/* Category filter pills */}
                  <div className="flex gap-1.5 flex-wrap mb-2">
                    {(["All", "Tech", "Science", "Creative", "Business", "Security", "Data"] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setFaceCategory(cat as any)}
                        className={`text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full transition-all border ${
                          faceCategory === cat
                            ? `${previewColor.bg} ${previewColor.border} ${previewColor.text} border`
                            : "bg-zinc-900/60 border-zinc-800 text-zinc-500 hover:text-zinc-300"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 gap-2 max-h-52 overflow-y-auto p-1.5 bg-zinc-950/60 rounded-xl border border-zinc-800/80 custom-scrollbar">
                    {MATERIAL_FACES
                      .filter((f) => faceCategory === "All" || f.category === faceCategory)
                      .map((face) => {
                        const Icon = face.icon;
                        const isSelected = newProjectIcon === face.id;
                        const isUsed = projects.some((p) => p.icon === face.id);
                        const animCls = getFaceAnimClass(face.animation);

                        return (
                          <button
                            key={face.id}
                            type="button"
                            disabled={isUsed}
                            onClick={() => { if (!isUsed) setNewProjectIcon(face.id); }}
                            title={isUsed ? `${face.label} (used)` : `${face.label} — ${face.animation}`}
                            className={`h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all relative ${
                              isUsed
                                ? "opacity-20 cursor-not-allowed bg-zinc-900/30 border border-zinc-800/30 text-zinc-700"
                                : isSelected
                                ? `${previewColor.bg} ${previewColor.border} ${previewColor.text} border-2 scale-105 shadow-md`
                                : "bg-[#151518] text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 border border-zinc-800"
                            }`}
                          >
                            <Icon size={18} className={!isUsed ? animCls : ""} />
                            <span className="text-[8px] font-mono text-zinc-600 leading-none">{face.animation.slice(0,3)}</span>
                            {isUsed && (
                              <span className="absolute -top-1 -right-1 text-[7px] bg-zinc-800 text-zinc-500 px-1 rounded font-mono border border-zinc-700/50">
                                ✓
                              </span>
                            )}
                          </button>
                        );
                      })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                    Google Material Palette
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {MATERIAL_COLORS.map((col) => {
                      const isSelected = newProjectColor === col.id;
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => setNewProjectColor(col.id)}
                          title={col.name}
                          className={`w-7 h-7 rounded-full transition-transform flex items-center justify-center ${
                            isSelected ? "scale-125 ring-2 ring-white ring-offset-2 ring-offset-[#1e1e22]" : "hover:scale-110 opacity-75 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: col.hex }}
                        >
                          {isSelected && <Check size={12} className="text-zinc-950 font-bold" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Form Inputs (Matches Claude Screenshot 1) */}
                <div>
                  <label className="block text-sm font-medium text-zinc-200 mb-2">
                    What are you working on?
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Name your project"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    className="w-full bg-[#151518] border border-blue-500/70 focus:border-blue-500 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-all shadow-inner"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-200 mb-2">
                    What are you trying to achieve?
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Describe your project, goals, subject, etc..."
                    value={newProjectDesc}
                    onChange={(e) => setNewProjectDesc(e.target.value)}
                    className="w-full bg-[#151518] border border-zinc-800 focus:border-zinc-600 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-all resize-none shadow-inner"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 text-sm text-zinc-300 hover:text-white bg-zinc-800/80 hover:bg-zinc-800 rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !newProjectName.trim()}
                    className="px-5 py-2 text-sm font-semibold text-zinc-900 bg-white hover:bg-zinc-100 disabled:opacity-50 rounded-xl transition-all shadow-sm"
                  >
                    {isSubmitting ? "Creating..." : "Create project"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ----------------------------------------------------
  // VIEW 2: PROJECT DETAIL VIEW (With Custom Project Face)
  // ----------------------------------------------------
  const projectFace = getMaterialFace(selectedProject.icon);
  const projectColor = getMaterialColor(selectedProject.color);
  const ProjectFaceIcon = projectFace.icon;

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0d0e12] text-zinc-100 overflow-hidden">
      {/* Top Header / Breadcrumb Bar */}
      <div className="px-4 md:px-8 py-3 md:py-4 border-b border-zinc-800/80 flex items-center justify-between shrink-0 bg-[#0d0e12]">
        <div className="flex items-center gap-3 md:gap-4 min-w-0">
          {onOpenMobileSidebar && (
            <button
              onClick={onOpenMobileSidebar}
              className="md:hidden p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors shrink-0"
              title="Open sidebar"
            >
              <Menu size={20} />
            </button>
          )}
          {/* Distinct Material Face Pill */}
          <div
            className={`w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl ${projectColor.bg} ${projectColor.border} border-2 flex items-center justify-center ${projectColor.text} shadow-lg shrink-0`}
          >
            <ProjectFaceIcon size={22} />
          </div>

          <div>
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1 font-medium">
              <button
                onClick={() => setSelectedProject(null)}
                className="hover:text-white transition-colors flex items-center gap-1"
              >
                <ArrowLeft size={13} /> Projects
              </button>
              <span>/</span>
              <span className="text-zinc-200">{selectedProject.name}</span>
            </div>

            <h1
              className="text-2xl md:text-3xl font-serif text-white tracking-tight"
              style={{ fontFamily: "Georgia, Cambria, serif" }}
            >
              {selectedProject.name}
            </h1>
            {selectedProject.description && (
              <p className="text-xs md:text-sm text-zinc-400 mt-0.5">
                {selectedProject.description}
              </p>
            )}
          </div>
        </div>

        {/* Action icons (Pin, Menu) */}
        <div className="flex items-center gap-2 relative">
          <button
            onClick={() => handleTogglePin(selectedProject.id)}
            className={`p-2 rounded-xl transition-colors ${
              selectedProject.is_pinned !== false
                ? "text-purple-400 bg-purple-950/40 hover:bg-purple-950/60"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800"
            }`}
            title={selectedProject.is_pinned !== false ? "Unpin project from sidebar" : "Pin project to sidebar"}
          >
            <Pin size={18} className={selectedProject.is_pinned !== false ? "fill-purple-400" : ""} />
          </button>

          <div className="relative">
            <button
              onClick={() => setShowOptionsMenu(!showOptionsMenu)}
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              <MoreVertical size={18} />
            </button>

            {showOptionsMenu && (
              <div className="absolute right-0 top-11 bg-zinc-900 border border-zinc-700/80 rounded-2xl shadow-2xl py-2 z-50 min-w-[170px]">
                <button
                  onClick={() => {
                    setShowOptionsMenu(false);
                    setShowInstructionsModal(true);
                  }}
                  className="w-full text-left px-4 py-2.5 text-xs text-zinc-200 hover:bg-zinc-800 flex items-center gap-2 font-medium"
                >
                  <SlidersHorizontal size={14} /> Custom Instructions
                </button>
                <button
                  onClick={() => {
                    setShowOptionsMenu(false);
                    fileInputRef.current?.click();
                  }}
                  className="w-full text-left px-4 py-2.5 text-xs text-zinc-200 hover:bg-zinc-800 flex items-center gap-2 font-medium"
                >
                  <Plus size={14} /> Upload Context File
                </button>
                <div className="my-1 border-t border-zinc-800" />
                <button
                  onClick={() => {
                    setShowOptionsMenu(false);
                    handleDeleteProject(selectedProject.id);
                  }}
                  className="w-full text-left px-4 py-2.5 text-xs text-rose-400 hover:bg-zinc-800 flex items-center gap-2 font-medium"
                >
                  <Trash2 size={14} /> Delete Project
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Split Body: Left Main Chat + Right Instructions/Context Sidebar */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT COLUMN: Chat Input & Active Conversation / Recents */}
        <div className="flex-1 flex flex-col overflow-y-auto px-6 md:px-12 py-6 border-r border-zinc-800/80">
          <div className="max-w-3xl mx-auto w-full flex-1 flex flex-col">
            {/* Claude-style Main Prompt Box */}
            <div className="bg-[#1b1b1f] border border-zinc-800 rounded-3xl p-4 shadow-xl mb-8 relative transition-all focus-within:border-zinc-700">
              <textarea
                rows={3}
                placeholder="Type / for skills or ask anything about this project..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendProjectMessage();
                  }
                }}
                className="w-full bg-transparent text-zinc-100 placeholder-zinc-500 text-lg md:text-xl outline-none resize-none leading-relaxed"
              />

              {/* Bottom toolbar inside input box */}
              <div className="flex items-center justify-between pt-2 border-t border-zinc-800/60 mt-2">
                <div className="flex items-center gap-2">
                  <div className={`flex items-center gap-1.5 px-3 py-1 ${projectColor.bg} ${projectColor.text} text-xs font-medium rounded-xl border ${projectColor.border}`}>
                    <Plus size={12} /> Chat
                  </div>
                  <div className="hidden sm:inline-block px-3 py-1 text-zinc-400 text-xs font-medium rounded-xl hover:bg-zinc-800/50 cursor-pointer">
                    Cowork
                  </div>
                </div>

                <div className="flex items-center gap-2">

                  <button
                    onClick={startListening}
                    title="Voice input"
                    className={`p-2 rounded-xl transition-colors ${
                      isListening ? "bg-rose-500 text-white animate-pulse" : "text-zinc-400 hover:text-white hover:bg-zinc-800"
                    }`}
                  >
                    <Mic size={16} />
                  </button>

                  <button
                    onClick={handleSendProjectMessage}
                    disabled={isSending || !chatInput.trim()}
                    className="p-2 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-40 transition-all font-semibold"
                  >
                    {isSending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  </button>
                </div>
              </div>
            </div>

            {/* If there's an active conversation with messages: display chat */}
            {messages.length > 0 ? (
              <div className="flex-1 flex flex-col space-y-4 mb-6">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <span className="text-sm font-semibold text-zinc-300">
                    {activeConvTitle || "Project Conversation"}
                  </span>
                  <button
                    onClick={() => {
                      setMessages([]);
                      setActiveConvId(null);
                      setActiveConvTitle("");
                    }}
                    className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 bg-zinc-900 px-3 py-1.5 rounded-xl border border-zinc-800 transition-colors"
                  >
                    <Plus size={12} /> New chat
                  </button>
                </div>

                {messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${
                      m.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-5 py-3.5 text-sm leading-relaxed ${
                        m.role === "user"
                          ? `${projectColor.bg} text-zinc-100 border ${projectColor.border} rounded-br-none`
                          : "bg-zinc-900 text-zinc-200 border border-zinc-800 rounded-bl-none"
                      }`}
                    >
                      <div className="text-[10px] uppercase font-bold tracking-wider mb-1 text-zinc-400">
                        {m.role === "user" ? username || "You" : "Claude Assistant"}
                      </div>
                      <div className="whitespace-pre-wrap">{m.content}</div>

                      {m.audioUrl && (
                        <div className="mt-3 pt-2 border-t border-zinc-800/80">
                          <audio controls className="w-full h-7 accent-purple-500 rounded" src={m.audioUrl}>
                            Your browser does not support audio.
                          </audio>
                        </div>
                      )}
                    </div>

                    {m.role === "bot" && (
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(m.content);
                          setCopiedId(idx);
                          setTimeout(() => setCopiedId(null), 2000);
                        }}
                        className="text-[11px] text-zinc-500 hover:text-zinc-300 flex items-center gap-1 mt-1 px-2"
                      >
                        {copiedId === idx ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                        {copiedId === idx ? "Copied" : "Copy"}
                      </button>
                    )}
                  </div>
                ))}
                <div ref={chatScrollRef} />
              </div>
            ) : null}

            {/* Recents Section (Claude Image 3) */}
            <div className="mt-4">
              <h2 className="text-base font-semibold text-zinc-200 mb-3">Recents</h2>

              {selectedProject.conversations && selectedProject.conversations.length > 0 ? (
                <div className="space-y-1">
                  {selectedProject.conversations.map((conv) => (
                    <div
                      key={conv.id}
                      onClick={() => handleOpenConversation(conv)}
                      className="flex items-center justify-between p-3 rounded-xl hover:bg-zinc-900/80 cursor-pointer transition-colors border border-transparent hover:border-zinc-800"
                    >
                      <div className="flex items-center gap-3">
                        <MessageSquare size={16} className="text-zinc-500" />
                        <span className="text-sm text-zinc-300 hover:text-white font-medium">
                          {conv.title}
                        </span>
                      </div>
                      <span className="text-xs text-zinc-500">{formatDate(conv.created_at)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 py-3">
                  No previous conversations in this project. Ask a question above to start one!
                </p>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Instructions & Context Panel (Claude Image 3) */}
        <div className="w-80 md:w-96 shrink-0 bg-[#151518] p-6 overflow-y-auto space-y-6">
          {/* Instructions Box */}
          <div className="bg-[#1b1b1f] border border-zinc-800/80 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-zinc-100">Instructions</h3>
              <button
                onClick={() => setShowInstructionsModal(true)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors"
                title="Edit instructions"
              >
                <Plus size={16} />
              </button>
            </div>

            {selectedProject.instruction ? (
              <div
                onClick={() => setShowInstructionsModal(true)}
                className="text-xs text-zinc-300 bg-zinc-900/90 border border-zinc-800 p-3 rounded-xl cursor-pointer hover:border-zinc-700 transition-all line-clamp-4 leading-relaxed"
              >
                {selectedProject.instruction}
              </div>
            ) : (
              <p
                onClick={() => setShowInstructionsModal(true)}
                className="text-xs text-zinc-500 hover:text-zinc-400 cursor-pointer transition-colors"
              >
                Add instructions to tailor Claude&apos;s responses
              </p>
            )}
          </div>

          {/* Context Box */}
          <div className="bg-[#1b1b1f] border border-zinc-800/80 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-100">Context</h3>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors"
                  title="Upload context documents"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            {/* Hidden file input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              multiple
              accept=".pdf,.docx,.txt,.md,.mp3,.wav"
              className="hidden"
            />

            {/* Capacity meter */}
            <div>
              <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-blue-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(capacityPercent, selectedProject.files?.length ? 3 : 0)}%` }}
                />
              </div>

              <div className="flex items-center justify-between mt-2 text-[11px] text-zinc-400">
                <span>
                  {Math.max(capacityPercent, selectedProject.files?.length ? 1 : 0)}% of project capacity used
                </span>
                <Info size={13} className="text-zinc-500 hover:text-zinc-300 cursor-pointer" />
              </div>
            </div>

            {/* Uploading status */}
            {isUploadingFiles && (
              <div className="flex items-center gap-2 p-3 bg-zinc-900 rounded-xl text-xs text-purple-400">
                <Loader2 size={14} className="animate-spin" />
                <span>Indexing documents into project memory...</span>
              </div>
            )}

            {/* File List */}
            <div className="space-y-2 pt-1">
              {selectedProject.files && selectedProject.files.length > 0 ? (
                selectedProject.files.map((file) => (
                  <div
                    key={file.id}
                    className="group bg-[#202026] hover:bg-[#25252d] border border-zinc-800/90 rounded-xl p-3 flex items-center justify-between transition-colors shadow-sm"
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <FileText size={16} className="text-zinc-400 shrink-0" />
                      <div className="truncate">
                        <div className="text-xs font-medium text-zinc-200 truncate">
                          {file.filename}
                        </div>
                        <div className="text-[10px] text-zinc-500">
                          {formatFileSize(file.file_size)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-mono uppercase bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded border border-zinc-700/60">
                        {file.file_type || "DOC"}
                      </span>
                      <button
                        onClick={() => handleDeleteFile(file.id)}
                        className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-rose-400 transition-opacity p-1"
                        title="Remove file"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border border-dashed border-zinc-800 hover:border-zinc-700 rounded-xl p-4 text-center cursor-pointer transition-colors"
                >
                  <p className="text-xs text-zinc-500">
                    Click &ldquo;+&rdquo; or here to upload PDFs, Docs, or Markdown files into this project.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* EDIT INSTRUCTIONS MODAL */}
      {showInstructionsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1e1e22] border border-zinc-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Project Instructions</h2>
              <button
                onClick={() => setShowInstructionsModal(false)}
                className="text-zinc-400 hover:text-white p-1"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
              These instructions will be automatically provided to Claude on every prompt in this project.
              You can define tone, formatting preferences, coding standards, or domain context.
            </p>

            <textarea
              rows={6}
              placeholder="e.g. Always respond in concise bullet points with clean TypeScript code examples..."
              value={instructionsText}
              onChange={(e) => setInstructionsText(e.target.value)}
              className="w-full bg-[#151518] border border-zinc-800 focus:border-purple-500 rounded-xl p-3.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-all resize-none mb-4"
            />

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowInstructionsModal(false)}
                className="px-4 py-2 text-xs text-zinc-300 hover:text-white bg-zinc-800 rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveInstructions}
                className="px-4 py-2 text-xs font-semibold text-zinc-950 bg-white hover:bg-zinc-100 rounded-xl transition-all"
              >
                Save Instructions
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
