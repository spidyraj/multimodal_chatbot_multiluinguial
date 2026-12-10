export type Message = {
  role: 'user' | 'bot';
  content: string;
  audioUrl?: string;
  source?: 'document' | 'audio';
};

export type ConversationItem = {
  id: number;
  title: string;
  project_id?: number | null;
  is_pinned?: boolean;
  created_at?: string;
  message_count?: number;
};

export type AppTheme = 'neon' | 'roblox' | 'minecraft' | 'glass';

export type TourStep = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  targetId: string;
  tabRequired?: 'chat' | 'projects' | 'audio';
  tip: string;
};
