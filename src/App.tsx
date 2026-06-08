/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Chat, Message } from './types';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import KnowledgeBase from './components/KnowledgeBase';
import LoginOverlay from './components/LoginOverlay';
import AdminPanel from './components/AdminPanel';
import UserSettingsModal from './components/UserSettingsModal';
import GlobalChatArea from './components/GlobalChatArea';
import ImageGenerator from './components/ImageGenerator';
import { Menu, Globe } from 'lucide-react';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState<string>('');
  const [userRole, setUserRole] = useState<'admin' | 'moderator' | 'user'>('user');
  const [citizenshipCountry, setCitizenshipCountry] = useState<string>('Türkiye');
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'chat' | 'knowledge' | 'admin' | 'global-chat' | 'gallery'>('chat');
  const [isLoading, setIsLoading] = useState(false);
  const [isUserSettingsOpen, setIsUserSettingsOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const checkAuth = async () => {
    const auth = localStorage.getItem('nexus_auth_token');
    if (auth && auth.startsWith('nexus_auth_token_')) {
      setIsAuthenticated(true);
      setLoggedInUser(auth.substring('nexus_auth_token_'.length));
      
      // Fetch exact role from server
      try {
        const res = await fetch('/api/me', {
          headers: { 'Authorization': `Bearer ${auth}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUserRole(data.role || 'user');
          if (data.citizenshipCountry) {
            setCitizenshipCountry(data.citizenshipCountry);
          }
        }
      } catch (err) {
        console.error('Kullanıcı rolü alınamadı:', err);
      }
    } else {
      setIsAuthenticated(false);
      setLoggedInUser('');
      setUserRole('user');
      setCitizenshipCountry('Türkiye');
    }
  };

  // 1. Initial Authentication
  useEffect(() => {
    // Check Authorization Token
    checkAuth();
  }, []);

  // 2. Load Local Chats whenever user changes
  useEffect(() => {
    if (isAuthenticated && loggedInUser) {
      const userChatsKey = `nexus_chats_${loggedInUser.toLowerCase()}`;
      const savedChats = localStorage.getItem(userChatsKey);
      if (savedChats) {
        try {
          const parsed = JSON.parse(savedChats);
          setChats(parsed);
          if (parsed.length > 0) {
            // Default to the most updated chat
            const sorted = [...parsed].sort((a: Chat, b: Chat) => b.updatedAt - a.updatedAt);
            setActiveChatId(sorted[0].id);
          } else {
            setActiveChatId(null);
          }
        } catch (e) {
          console.error('Sohbetler yüklenemedi:', e);
          setChats([]);
          setActiveChatId(null);
        }
      } else {
        setChats([]);
        setActiveChatId(null);
      }
    } else {
      setChats([]);
      setActiveChatId(null);
    }
  }, [loggedInUser, isAuthenticated]);

  // Sync chats to localStorage on change (separated per user)
  const saveChats = (updatedChats: Chat[]) => {
    setChats(updatedChats);
    if (isAuthenticated && loggedInUser) {
      const userChatsKey = `nexus_chats_${loggedInUser.toLowerCase()}`;
      localStorage.setItem(userChatsKey, JSON.stringify(updatedChats));
    } else {
      localStorage.setItem('nexus_chats', JSON.stringify(updatedChats));
    }
  };

  // 3. Chat Navigation Handlers
  const handleChatSelect = (id: string) => {
    setActiveChatId(id);
    setActiveTab('chat');
  };

  const handleNewChat = () => {
    setActiveChatId(null);
    setActiveTab('chat');
  };

  const handleDeleteChat = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = chats.filter((c) => c.id !== id);
    saveChats(updated);
    if (activeChatId === id) {
      setActiveChatId(updated.length > 0 ? updated[0].id : null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('nexus_auth_token');
    setIsAuthenticated(false);
    setLoggedInUser('');
    setChats([]);
    setActiveChatId(null);
    setActiveTab('chat');
  };

  // 3. AI Messaging engine
  const handleSendMessage = async (text: string, model: 'default' | 'knowledge', temperature?: number, preferredModel?: string) => {
    if (!text.trim() || isLoading) return;

    setIsLoading(true);

    const userMessage: Message = {
      id: 'msg-' + Date.now(),
      role: 'user',
      content: text,
      timestamp: Date.now()
    };

    let currentChatId = activeChatId;
    let updatedChats = [...chats];
    let activeChatObj = chats.find((c) => c.id === currentChatId);

    // If starting a new session, initialize empty Chat Object
    if (!activeChatObj || !currentChatId) {
      currentChatId = 'chat-' + Date.now();
      activeChatObj = {
        id: currentChatId,
        title: text.substring(0, 24) + (text.length > 24 ? '...' : ''),
        messages: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      updatedChats.push(activeChatObj);
      setActiveChatId(currentChatId);
    }

    // Append and save User message
    activeChatObj.messages.push(userMessage);
    activeChatObj.updatedAt = Date.now();
    saveChats(updatedChats);

    try {
      // Load knowledge items context if model is set to 'knowledge'
      let knowledgeContext: string[] = [];
      if (model === 'knowledge') {
        try {
          const kbRes = await fetch('/api/knowledge');
          if (kbRes.ok) {
            const kbData = await kbRes.json();
            knowledgeContext = kbData.knowledge || [];
          }
        } catch (kbErr) {
          console.error('Bilgi havuzu bağlamı alınamadı:', kbErr);
        }
      }

      // Query AI server endpoint (complies with Netlify framework style)
      const token = localStorage.getItem('nexus_auth_token');
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          text,
          model,
          knowledgeContext,
          temperature,
          preferredModel
        })
      });

      const responseData = await response.json();

      if (response.ok) {
        const aiMessage: Message = {
          id: 'msg-' + Date.now() + '-ai',
          role: 'ai',
          content: responseData.reply,
          timestamp: Date.now(),
          modelUsed: responseData.modelUsed
        };

        // Append bot response and sync
        activeChatObj.messages.push(aiMessage);
        activeChatObj.updatedAt = Date.now();
        saveChats([...updatedChats]);
      } else {
        const errMessage: Message = {
          id: 'msg-err-' + Date.now(),
          role: 'ai',
          content: `Hata oluştu: ${responseData.error || 'Server error'}`,
          timestamp: Date.now()
        };
        activeChatObj.messages.push(errMessage);
        saveChats([...updatedChats]);
      }
    } catch (err: any) {
      const offlineMessage: Message = {
        id: 'msg-offline-' + Date.now(),
        role: 'ai',
        content: `Bağlantı Hatası: ${err.message || 'HıyarAI sunucusuna erişilemiyor.'}`,
        timestamp: Date.now()
      };
      activeChatObj.messages.push(offlineMessage);
      saveChats([...updatedChats]);
    } finally {
      setIsLoading(false);
    }
  };

  const activeChat = chats.find((c) => c.id === activeChatId) || null;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#09090b] relative">
      {/* Background Animated Ambients */}
      <div className="bg-shape shape-1"></div>
      <div className="bg-shape shape-2"></div>
      <div className="bg-shape shape-3"></div>

      {/* 1. Login Authentication Frame */}
      {!isAuthenticated && (
        <LoginOverlay onLoginSuccess={() => checkAuth()} />
      )}

      {/* 2. Primary Navigation elements */}
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        activeTab={activeTab}
        loggedInUser={loggedInUser}
        userRole={userRole}
        onChatSelect={handleChatSelect}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setIsMobileSidebarOpen(false);
        }}
        onLogout={handleLogout}
        onSettingsOpen={() => setIsUserSettingsOpen(true)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Mobile Backdrop Overlay */}
      {isMobileSidebarOpen && (
        <div 
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300"
        />
      )}

      {/* Main Panel Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative z-10">
        {/* Mobile Header Top Bar */}
        {isAuthenticated && (
          <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-zinc-850/60 bg-[#09090b]/80 backdrop-blur-md sticky top-0 z-30">
            <button 
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="p-2 -ml-2 text-zinc-400 hover:text-white hover:bg-zinc-900/60 rounded-xl transition cursor-pointer"
              title="Menüyü Aç"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-bold font-mono tracking-wider text-zinc-300 flex items-center gap-1.5">
              {activeTab === 'chat' 
                ? '💬 HIYAR SOHBET' 
                : activeTab === 'global-chat' 
                ? '💬 HIYAR MEYDANI' 
                : activeTab === 'gallery'
                ? '🎨 HIYAR PORTRE STÜDYOSU'
                : activeTab === 'knowledge' 
                ? '📚 EĞİTİM MERKEZİ' 
                : '👑 SİSTEM YÖNETİMİ'}
            </span>
            <div className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center border border-zinc-800/60">
              <Globe className="w-4 h-4 text-violet-400 animate-spin-slow" />
            </div>
          </header>
         )}
 
         {/* 3. Render Sandbox Tabs depending on selection */}
         {activeTab === 'chat' ? (
           <ChatArea
             chat={activeChat}
             onSendMessage={handleSendMessage}
             isLoading={isLoading}
             userRole={userRole}
             citizenshipCountry={citizenshipCountry}
           />
         ) : activeTab === 'global-chat' ? (
           <GlobalChatArea userRole={userRole} loggedInUser={loggedInUser} />
         ) : activeTab === 'gallery' ? (
           <ImageGenerator userRole={userRole} loggedInUser={loggedInUser} />
         ) : activeTab === 'knowledge' ? (
           <KnowledgeBase userRole={userRole} />
         ) : (
           <AdminPanel />
         )}
      </div>

      {/* 4. User settings modal */}
      {isAuthenticated && (
        <UserSettingsModal
          isOpen={isUserSettingsOpen}
          onClose={() => setIsUserSettingsOpen(false)}
          loggedInUser={loggedInUser}
          onUpdate={checkAuth}
        />
      )}
    </div>
  );
}
