"use client";
import React from 'react';
import { Edit3, FolderKanban, X, MessageSquare, Check } from 'lucide-react';
import { ConversationItem } from '../types/chat';
import { ProjectItem, getMaterialFace, getMaterialColor } from '../ProjectsSection';

interface ConversationModalsProps {
  renamingConv: ConversationItem | null;
  setRenamingConv: (conv: ConversationItem | null) => void;
  renamingTitle: string;
  setRenamingTitle: (title: string) => void;
  onSaveRename: () => void;

  projectAssignModalConv: ConversationItem | null;
  setProjectAssignModalConv: (conv: ConversationItem | null) => void;
  allProjects: ProjectItem[];
  onAssignProjectToConv: (convId: number, projId: number | null) => void;
}

export default function ConversationModals({
  renamingConv,
  setRenamingConv,
  renamingTitle,
  setRenamingTitle,
  onSaveRename,
  projectAssignModalConv,
  setProjectAssignModalConv,
  allProjects,
  onAssignProjectToConv,
}: ConversationModalsProps) {
  return (
    <>
      {/* RENAME CHAT MODAL */}
      {renamingConv && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl relative">
            <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <Edit3 size={16} className="text-indigo-400" /> Rename Conversation
            </h3>
            <p className="text-xs text-zinc-400 mb-4">Enter a new title for this chat:</p>
            <input
              type="text"
              value={renamingTitle}
              onChange={(e) => setRenamingTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSaveRename()}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-indigo-500 transition-all mb-4"
              autoFocus
            />
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setRenamingConv(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={onSaveRename}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition-all shadow-md cursor-pointer"
              >
                Save Title
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PROJECT ASSIGNMENT MODAL (Add to project / Change project) */}
      {projectAssignModalConv && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                  <FolderKanban size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Move Chat to Project</h3>
                  <p className="text-xs text-zinc-400 truncate max-w-[240px]">{projectAssignModalConv.title}</p>
                </div>
              </div>
              <button
                onClick={() => setProjectAssignModalConv(null)}
                className="p-1.5 text-zinc-500 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 py-4 pr-1 custom-scrollbar">
              {/* Option 1: Remove from project (General Chat) */}
              <button
                onClick={() => onAssignProjectToConv(projectAssignModalConv.id, null)}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  !projectAssignModalConv.project_id
                    ? 'bg-indigo-600/20 border-indigo-500/60 text-white'
                    : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-zinc-800 flex items-center justify-center text-zinc-400">
                    <MessageSquare size={16} />
                  </div>
                  <div>
                    <div className="text-xs font-bold">General Document Chat</div>
                    <div className="text-[10px] text-zinc-500">Not tied to any project</div>
                  </div>
                </div>
                {!projectAssignModalConv.project_id && <Check size={16} className="text-indigo-400" />}
              </button>

              {/* List of Projects */}
              {allProjects.map((p) => {
                const face = getMaterialFace(p.icon);
                const col = getMaterialColor(p.color);
                const FaceIcon = face.icon;
                const isCurrent = projectAssignModalConv.project_id === p.id;

                return (
                  <button
                    key={`assign-p-${p.id}`}
                    onClick={() => onAssignProjectToConv(projectAssignModalConv.id, p.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      isCurrent
                        ? `${col.bg} ${col.border} text-white`
                        : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-400 hover:text-white hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded-xl ${col.bg} border ${col.border} flex items-center justify-center shrink-0`}>
                        <FaceIcon size={16} className={col.text} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{p.name}</div>
                        <div className="text-[10px] text-zinc-500 truncate">{face.label} • {p.files?.length || 0} docs</div>
                      </div>
                    </div>
                    {isCurrent && <Check size={16} className={col.text} />}
                  </button>
                );
              })}

              {allProjects.length === 0 && (
                <div className="text-center py-6 text-zinc-500 text-xs">
                  No projects available yet. Create one in the Projects section!
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-zinc-800 flex justify-end">
              <button
                onClick={() => setProjectAssignModalConv(null)}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
