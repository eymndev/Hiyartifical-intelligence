import React, { useState, useEffect, useRef } from 'react';
import { Send, Trash2, Hash, Users, Bot, Shield, Award, AlertCircle, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ChatMessage {
  id: string;
  sender: string;
  role: 'admin' | 'moderator' | 'user';
  content: string;
  timestamp: number;
  isAi?: boolean;
}

interface GlobalChatAreaProps {
  userRole: 'admin' | 'moderator' | 'user';
  loggedInUser: string | null;
}

export default function GlobalChatArea({ userRole, loggedInUser }: GlobalChatAreaProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch the chat logs from backend
  const fetchMessages = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const token = localStorage.getItem('nexus_auth_token');
      const response = await fetch('/api/global-chat', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setMessages(data);
        setErrorText(null);
      } else {
        const err = await response.json();
        console.warn('Mesajlar yüklenirken sunucu hatası:', err.error);
      }
    } catch (err) {
      console.warn('Mesajlar yüklenirken ağ hatası:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Setup periodic polling for real-time vibe
  useEffect(() => {
    fetchMessages();
    
    pollIntervalRef.current = setInterval(() => {
      fetchMessages(true);
    }, 3000);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  // Scroll to bottom when messages list size changes
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages]);

  // Send a new message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || isLoading) return;

    setIsLoading(true);
    setErrorText(null);
    const contentToSend = newMessage;
    setNewMessage(''); // Clear input for smooth UX

    try {
      const token = localStorage.getItem('nexus_auth_token');
      const response = await fetch('/api/global-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ content: contentToSend })
      });

      const resData = await response.json();

      if (response.ok) {
        // Optimistically add or directly refresh
        await fetchMessages(true);
      } else {
        // Show server err (profanity warning, validation, etc)
        setErrorText(resData.error || 'Mesaj gönderilemedi.');
        setNewMessage(contentToSend); // Restore if failed
      }
    } catch (err: any) {
      setErrorText('Ağ Hatası: Sunucuyla bağlantı kurulamadı.');
      setNewMessage(contentToSend);
    } finally {
      setIsLoading(false);
    }
  };

  // Delete message handler
  const handleDeleteMessage = async (msgId: string) => {
    if (!confirm('Bu hıyarca mesajı tünelden tamamen kaldırmak istediğinize emin misiniz?')) return;

    try {
      const token = localStorage.getItem('nexus_auth_token');
      const response = await fetch(`/api/global-chat/${msgId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        // Refresh local items
        setMessages(prev => prev.filter(m => m.id !== msgId));
      } else {
        const errData = await response.json();
        alert(errData.error || 'Silme işlemi gerçekleştirilemedi.');
      }
    } catch (err) {
      console.error('Mesaj silinirken hata oluştu:', err);
      alert('Sistem bağlantısı başarısız oldu.');
    }
  };

  const isPrivileged = userRole === 'admin' || userRole === 'moderator';

  // Format time nice and clean
  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-zinc-950/20 backdrop-blur-3xl" id="global-chat-layout">
      {/* Header Bar */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between px-6 py-4 border-b border-zinc-850/60 bg-[#09090b]/80 backdrop-blur-md sticky top-0 z-20 gap-3" id="global-chat-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-600 via-rose-500 to-amber-500 flex items-center justify-center shadow-lg shadow-pink-500/10">
            <Hash className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-1.5">
              Hıyar Meydanı <span className="text-zinc-500 text-xs font-mono font-medium">#genel-sohbet</span>
            </h1>
            <p className="text-xs text-zinc-400 flex items-center gap-1.5 mt-0.5">
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              <span>154 Aktif Hıyar Kafa Çevrimiçi</span>
              {isRefreshing && <RefreshCw className="w-3 h-3 text-zinc-500 animate-spin ml-1" />}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400 bg-zinc-900/60 p-2 rounded-lg border border-zinc-800/40" id="global-usage-badge">
          <span className="text-pink-400 font-semibold font-sans">Yapay Hıyar Çağrısı:</span>
          <span>Beni çağırmak için mesajınıza <strong className="text-zinc-200">@hiyarai</strong> ekleyin!</span>
        </div>
      </header>

      {/* Messages Scroll Area */}
      <div 
        ref={scrollContainerRef} 
        className="flex-1 overflow-y-auto custom-scrollbar px-6 py-6 flex flex-col gap-4"
        id="global-chat-messages-container"
      >
        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            const isUserAdminMsg = msg.role === 'admin';
            const isUserModMsg = msg.role === 'moderator';
            const isMe = loggedInUser && msg.sender.toLowerCase() === loggedInUser.toLowerCase();
            const isSystemAi = msg.isAi || msg.sender === 'HıyarAI';

            let borderClass = 'border-zinc-850 bg-zinc-900/30';
            let roleBadgeText = 'Üye';
            let roleBadgeBg = 'bg-zinc-805/85 border border-zinc-800 text-zinc-400';

            if (isSystemAi) {
              borderClass = 'border-emerald-500/20 bg-emerald-950/10 shadow-lg shadow-emerald-950/20';
              roleBadgeText = 'HıyarAI 🤖';
              roleBadgeBg = 'bg-gradient-to-r from-emerald-500 to-teal-600 border-transparent text-white';
            } else if (isUserAdminMsg) {
              borderClass = 'border-rose-500/20 bg-rose-950/5';
              roleBadgeText = 'Yönetici 👑';
              roleBadgeBg = 'bg-gradient-to-r from-rose-500 via-pink-600 to-rose-600 border-transparent text-white font-semibold';
            } else if (isUserModMsg) {
              borderClass = 'border-violet-500/20 bg-violet-950/5';
              roleBadgeText = 'Moderatör 🛡️';
              roleBadgeBg = 'bg-gradient-to-r from-violet-500 to-purple-600 border-transparent text-white font-semibold';
            }

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`max-w-2xl px-4 py-3 border rounded-2xl flex flex-col gap-1.5 transition ${borderClass} ${
                  isSystemAi ? 'self-start mr-8' : isMe ? 'self-end bg-zinc-900/80 border-violet-500/10 ml-8' : 'self-start mr-8 bg-zinc-900/40'
                }`}
                id={`msg-card-${msg.id}`}
              >
                {/* Message Header */}
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    {isSystemAi ? (
                      <Bot className="w-3.5 h-3.5 text-emerald-400" />
                    ) : isUserAdminMsg ? (
                      <Shield className="w-3.5 h-3.5 text-rose-400" />
                    ) : (
                      <div className="w-3.5 h-3.5 rounded-full bg-violet-500 flex-shrink-0" />
                    )}
                    <span className={`text-xs font-bold ${isSystemAi ? 'text-emerald-400' : isMe ? 'text-violet-300' : 'text-zinc-300'}`}>
                      {msg.sender}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[8px] tracking-wide uppercase ${roleBadgeBg}`}>
                      {roleBadgeText}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-mono text-zinc-500">{formatTime(msg.timestamp)}</span>
                    
                    {/* Admin Message Delete Trigger */}
                    {isPrivileged && (
                      <button
                        onClick={() => handleDeleteMessage(msg.id)}
                        className="p-1 text-zinc-600 hover:text-rose-400 hover:bg-rose-500/10 rounded transition cursor-pointer"
                        title="Bu Hıyarca Mesajı Kaldır"
                        id={`del-btn-${msg.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="text-zinc-200 text-sm leading-relaxed break-words pr-2">
                  {msg.content}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Footer Area: Inputs & Warning banners */}
      <footer className="p-4 bg-[#09090b]/40 border-t border-zinc-850/50 flex flex-col gap-2.5" id="global-chat-footer">
        {/* Error notification banner */}
        <AnimatePresence>
          {errorText && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="flex items-center gap-2 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-xl text-xs max-w-xl mx-auto w-full"
              id="global-chat-err-banner"
            >
              <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
              <span className="flex-1">{errorText}</span>
              <button 
                onClick={() => setErrorText(null)} 
                className="text-zinc-400 hover:text-white px-1 ml-2 font-mono hover:bg-zinc-850/40 rounded cursor-pointer"
              >
                Kapat
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form Input Frame */}
        <form onSubmit={handleSendMessage} className="max-w-3xl w-full mx-auto relative flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              if (errorText) setErrorText(null);
            }}
            placeholder="Bir mesaj yazın... (Beni kışkırtmak için @hiyarai yazın!)"
            maxLength={350}
            disabled={isLoading}
            className="flex-grow bg-zinc-900/85 hover:bg-zinc-900 focus:bg-[#09090b] text-sm text-white placeholder-zinc-500 pl-4 pr-12 py-3.5 rounded-xl border border-zinc-800/80 focus:border-violet-500/50 outline-none transition-all shadow-inner custom-shadow"
            id="global-chat-input-box"
          />

          <button
            type="submit"
            disabled={!newMessage.trim() || isLoading}
            className={`px-4 flex items-center justify-center rounded-xl font-bold transition-all shadow-md ${
              newMessage.trim() && !isLoading
                ? 'bg-gradient-to-r from-violet-600 via-pink-600 to-rose-600 hover:opacity-90 active:scale-95 cursor-pointer text-white text-sm'
                : 'bg-zinc-900 text-zinc-500 border border-zinc-800/40 cursor-not-allowed text-sm'
            }`}
            title="Mesaj Gönder"
            id="global-chat-submit-button"
          >
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin text-zinc-500" />
            ) : (
              <>
                <Send className="w-4 h-4 mr-1.5" />
                <span>Gönder</span>
              </>
            )}
          </button>
        </form>
      </footer>
    </div>
  );
}
