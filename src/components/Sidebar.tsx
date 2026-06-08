/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Chat } from '../types';
import { 
  Globe, 
  Plus, 
  BookOpen, 
  MessageSquare, 
  Trash2, 
  LogOut, 
  Clock, 
  Bot,
  ShieldCheck,
  Settings,
  X,
  Hash,
  Paintbrush
} from 'lucide-react';

interface SidebarProps {
  chats: Chat[];
  activeChatId: string | null;
  activeTab: 'chat' | 'knowledge' | 'admin' | 'global-chat' | 'gallery';
  loggedInUser?: string;
  userRole?: 'admin' | 'moderator' | 'user';
  onChatSelect: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string, e: React.MouseEvent) => void;
  onTabChange: (tab: 'chat' | 'knowledge' | 'admin' | 'global-chat' | 'gallery') => void;
  onLogout: () => void;
  onSettingsOpen: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export default function Sidebar({
  chats,
  activeChatId,
  activeTab,
  loggedInUser,
  userRole,
  onChatSelect,
  onNewChat,
  onDeleteChat,
  onTabChange,
  onLogout,
  onSettingsOpen,
  isMobileOpen = false,
  onCloseMobile
}: SidebarProps) {
  
  // Sort chats by updatedAt (newest first)
  const sortedChats = [...chats].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <aside className={`fixed md:relative inset-y-0 left-0 w-80 h-full glass-panel flex flex-col p-5 z-50 select-none transition-transform duration-300 md:translate-x-0 ${
      isMobileOpen ? 'translate-x-0 shadow-2xl shadow-black/80' : '-translate-x-full'
    }`}>
      {/* Sidebar Header Brand Logo */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-500 via-blue-500 to-pink-500 flex items-center justify-center shadow shadow-violet-500/10">
            <Globe className="w-6 h-6 text-white animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5">
              HıyarAI V4
              <span className="text-[9px] font-bold font-mono px-1.5 py-0.5 bg-violet-500/20 text-violet-300 rounded-md border border-violet-500/20">
                STUPID
              </span>
            </h1>
            <p className="text-[10px] text-zinc-400 font-medium font-mono">
              NexusAI Unified Client
            </p>
          </div>
        </div>

        {onCloseMobile && (
          <button 
            type="button"
            onClick={onCloseMobile}
            className="md:hidden p-2 text-zinc-500 hover:text-white hover:bg-zinc-900 rounded-xl transition cursor-pointer"
            title="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Primary Actions */}
      <div className="space-y-2 mb-6">
        <button
          onClick={() => {
            onTabChange('chat');
            onNewChat();
            onCloseMobile?.();
          }}
          className="w-full flex items-center justify-center gap-2 p-3.5 bg-violet-600/10 hover:bg-violet-600/20 border border-violet-500/20 hover:border-violet-500/30 text-violet-300 hover:text-white rounded-xl text-sm font-semibold transition-all active:scale-98 cursor-pointer shadow-lg shadow-violet-500/5"
        >
          <Plus className="w-4 h-4" />
          <span>Yeni Hıyar Sohbeti</span>
        </button>

        <button
          onClick={() => {
            onTabChange('chat');
            onCloseMobile?.();
          }}
          className={`w-full flex items-center justify-center gap-2 p-3 border text-sm font-semibold rounded-xl transition-all active:scale-98 cursor-pointer ${
            activeTab === 'chat'
              ? 'bg-zinc-800 text-white border-zinc-700 font-bold'
              : 'bg-white/5 hover:bg-white/10 border-white/5 text-zinc-300 border-zinc-800/10'
          }`}
        >
          <MessageSquare className="w-4 h-4 text-violet-400" />
          <span>HıyarAI Asistanı</span>
        </button>

        <button
          onClick={() => {
            onTabChange('global-chat');
            onCloseMobile?.();
          }}
          className={`w-full flex items-center justify-center gap-2 p-3 border text-sm font-semibold rounded-xl transition-all active:scale-98 cursor-pointer ${
            activeTab === 'global-chat'
              ? 'bg-gradient-to-r from-pink-600 to-rose-600 border-transparent text-white font-bold shadow-lg shadow-pink-500/10'
              : 'bg-white/5 hover:bg-white/10 border-white/5 text-zinc-300 border-zinc-800/10'
          }`}
        >
          <Hash className="w-4 h-4 text-pink-400" />
          <span>Hıyar Meydanı (Genel)</span>
        </button>

        <button
          onClick={() => {
            onTabChange('gallery');
            onCloseMobile?.();
          }}
          className={`w-full flex items-center justify-center gap-2 p-3 border text-sm font-semibold rounded-xl transition-all active:scale-98 cursor-pointer ${
            activeTab === 'gallery'
              ? 'bg-gradient-to-r from-emerald-500 to-teal-600 border-transparent text-white font-bold shadow-lg shadow-emerald-500/15'
              : 'bg-white/5 hover:bg-white/10 border-white/5 text-zinc-300 border-zinc-800/10'
          }`}
        >
          <Paintbrush className="w-4 h-4 text-emerald-400" />
          <span>Hıyar Portre Stüdyosu</span>
        </button>

        <button
          onClick={() => {
            onTabChange('knowledge');
            onCloseMobile?.();
          }}
          className={`w-full flex items-center justify-center gap-2 p-3 border text-sm font-semibold rounded-xl transition-all active:scale-98 cursor-pointer ${
            activeTab === 'knowledge'
              ? 'bg-gradient-to-r from-violet-600 to-blue-600 border-transparent text-white font-bold shadow-lg shadow-blue-500/10'
              : 'bg-white/5 hover:bg-white/10 border-white/5 text-zinc-300 border-zinc-800/10'
          }`}
        >
          <BookOpen className="w-4 h-4 text-violet-400" />
          <span>Hıyar Eğitim Merkezi</span>
        </button>

        {(userRole === 'admin' || (loggedInUser && loggedInUser.toLowerCase() === 'root')) && (
          <button
            onClick={() => {
              onTabChange('admin');
              onCloseMobile?.();
            }}
            className={`w-full flex items-center justify-center gap-2 p-3 border text-sm font-semibold rounded-xl transition-all active:scale-98 cursor-pointer ${
              activeTab === 'admin'
                ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 border-transparent text-white shadow-lg shadow-emerald-500/10'
                : 'bg-emerald-500/10 hover:bg-emerald-500/10 border-emerald-500/10 hover:border-emerald-500/20 text-emerald-300 hover:text-emerald-100'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Sistem & Yetki Paneli</span>
          </button>
        )}
      </div>

      {/* Chat History Section */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between text-[11px] text-zinc-500 font-bold font-mono uppercase tracking-wider mb-2 px-1">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Sohbet Geçmişi
          </span>
          <span className="bg-zinc-800/60 px-2 py-0.5 rounded-full text-[9px] text-zinc-400">
            {chats.length} Odası
          </span>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-1">
          {sortedChats.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-center text-xs text-zinc-500 border border-dashed border-zinc-800/50 rounded-xl p-4">
              <Bot className="w-6 h-6 text-zinc-500 mb-2 opacity-60" />
              <span>Henüz bir hıyar sohbeti başlatılmadı.</span>
            </div>
          ) : (
            sortedChats.map((chat) => (
              <div
                key={chat.id}
                onClick={() => {
                  onTabChange('chat');
                  onChatSelect(chat.id);
                  onCloseMobile?.();
                }}
                className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition select-none ${
                  activeChatId === chat.id && activeTab === 'chat'
                    ? 'bg-zinc-800/80 text-white border border-zinc-700/50'
                    : 'text-zinc-405 hover:text-white hover:bg-zinc-900/40 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2 px-1 overflow-hidden">
                  <MessageSquare className="w-4 h-4 text-zinc-500 group-hover:text-zinc-300 flex-shrink-0" />
                  <span className="text-xs font-medium truncate max-w-[160px]">
                    {chat.title}
                  </span>
                </div>

                <button
                  onClick={(e) => onDeleteChat(chat.id, e)}
                  className="p-1 rounded-md opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-400 transition"
                  title="Sohbeti Sil"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Sidebar Footer Profiles */}
      <div className="mt-4 pt-4 border-t border-zinc-800/80">
        <div className="flex items-center justify-between group p-1 bg-zinc-900/20 border border-zinc-800/40 rounded-xl">
          <div className="flex items-center gap-2.5 px-1 py-0.5">
            <img 
              src={`https://ui-avatars.com/api/?name=${loggedInUser || 'Stupid'}&background=${(loggedInUser?.toLowerCase() === 'root' || userRole === 'admin') ? '10b981' : '8b5cf6'}&color=fff`} 
              alt="User Avatar" 
              className="w-9 h-9 rounded-xl shadow-lg ring-1 ring-white/10"
            />
            <div className="overflow-hidden">
              <span className="block text-xs font-bold text-white leading-tight truncate max-w-[140px]" title={loggedInUser || 'Hıyar Hanım Mösyö'}>
                {loggedInUser || 'Hıyar Hanım Mösyö'}
              </span>
              <span className="text-[10px] font-semibold text-violet-400 font-mono">
                {(loggedInUser?.toLowerCase() === 'root' || userRole === 'admin') ? '👑 Tam Sistem Yetkisi' : '🌱 Hıyar Akademisyeni'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onSettingsOpen}
              className="p-2 text-zinc-500 hover:text-violet-400 hover:bg-violet-500/10 rounded-lg transition"
              title="Profil Ayarları"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              onClick={onLogout}
              className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition"
              title="Girişi Kapat"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
