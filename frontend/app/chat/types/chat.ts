export type PendingApprovalAction = {
  threadId: string;
  action: string;
  title: string;
  suggestedOptions: string[];
  resolved?: boolean;
};

export type AttachedFileItem = {
  id: string;
  filename: string;
  sizeBytes: number;
  mimeType: string;
  previewType: 'pdf' | 'docx' | 'excel' | 'pptx' | 'code' | 'image' | 'binary';
  language?: string;
  canRead: boolean;
  extractedText: string;
  downloadUrl: string;
  localPath?: string;
  note?: string;
};

export type Message = {
  id?: string;
  role: 'user' | 'bot';
  content: string;
  audioUrl?: string;
  source?: 'document' | 'audio';
  pendingAction?: PendingApprovalAction;
  stopped?: boolean;
  questionForRetry?: string;
  feedback?: 'up' | 'down' | null;
  attachments?: AttachedFileItem[];
};

export type ConversationItem = {
  id: number;
  title: string;
  project_id?: number | null;
  session_id?: string | null;
  is_pinned?: boolean;
  created_at?: string;
  message_count?: number;
};

export type AppTheme = 'default' | 'minecraft';

export type TourStep = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  targetId: string;
  tabRequired?: 'chat' | 'projects' | 'audio';
  tip: string;
};

export type SkillItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  instructions: string;
  isDefault?: boolean;
};

export const DEFAULT_SKILLS: SkillItem[] = [
  {
    id: 'default-code-reviewer',
    name: 'Code Reviewer',
    slug: 'code-reviewer',
    description: 'Reviews code for bugs, security issues, performance, and clean architecture.',
    instructions:
      'Act as a senior staff software engineer performing a thorough code review. Identify correctness bugs, security risks, edge cases, and unnecessary complexity, and suggest concise fixes.',
    isDefault: true,
  },
  {
    id: 'default-summarizer',
    name: 'Summarizer',
    slug: 'summarizer',
    description: 'Distills long notes, articles, or logs into crisp bullet points and key takeaways.',
    instructions:
      'Summarize the provided content into a brief executive overview followed by concise, scannable bullet points highlighting key decisions, facts, and action items.',
    isDefault: true,
  },
  {
    id: 'default-bug-hunter',
    name: 'Bug Hunter',
    slug: 'bug-hunter',
    description: 'Diagnoses stack traces, runtime errors, and edge cases step by step.',
    instructions:
      'Analyze the error, stack trace, or code snippet systematically. Pinpoint the exact root cause, explain why it happens, and provide the minimal verified fix.',
    isDefault: true,
  },
  {
    id: 'default-sql-expert',
    name: 'SQL Expert',
    slug: 'sql-expert',
    description: 'Writes optimized, safe SQL queries and explains indexing strategies.',
    instructions:
      'Act as a senior database engineer. Write clean, parameterized SQL queries, avoid N+1 or full-table scan pitfalls, and briefly explain index recommendations.',
    isDefault: true,
  },
];
