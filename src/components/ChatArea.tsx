/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Chat, Message } from '../types';
import { 
  Send, 
  Paperclip, 
  Share2, 
  Download, 
  Globe, 
  Sparkles, 
  Bot, 
  Info, 
  Copy,
  Check,
  X
} from 'lucide-react';
import { clientHasProfanity } from '../utils/profanity';

const containsCrisisKeywords = (text: string): boolean => {
  if (!text) return false;
  const normalized = text.toLowerCase();
  
  // Specific phrases/words that can be matched as substrings safely
  const substringKeywords = [
    'intihar', 'ölüm', 'ölmek', 'canıma kıymak', 'kendimi öldürmek',
    'suicide', 'kill myself', 'killing myself', 'want to die', 'wanna die'
  ];
  if (substringKeywords.some(kw => normalized.includes(kw))) {
    return true;
  }
  
  // Whole-word matches for shorter words like "die", "death" to avoid false positives (e.g., "diet", "studies")
  const words = normalized.split(/[^a-z0-9çğıöşüâêîûô]+/);
  const wholeWordKeywords = ['die', 'death'];
  return wholeWordKeywords.some(kw => words.includes(kw));
};

interface ChatAreaProps {
  chat: Chat | null;
  onSendMessage: (text: string, model: 'default' | 'knowledge', temperature?: number, preferredModel?: string) => void;
  isLoading: boolean;
  userRole?: 'admin' | 'moderator' | 'user';
  citizenshipCountry?: string;
}

export default function ChatArea({ chat, onSendMessage, isLoading, userRole, citizenshipCountry }: ChatAreaProps) {
  const [inputText, setInputText] = useState('');
  const [model, setModel] = useState<'default' | 'knowledge'>('default');
  const [lang, setLang] = useState<'tr' | 'en'>('tr');
  const [shareOpen, setShareOpen] = useState(false);
  const [clipOpen, setClipOpen] = useState(false);
  const [profanityConfirmOpen, setProfanityConfirmOpen] = useState(false);
  const [pendingText, setPendingText] = useState('');
  const [pendingModel, setPendingModel] = useState<'default' | 'knowledge'>('default');
  const [warningError, setWarningError] = useState('');
  const [copied, setCopied] = useState(false);
  const [showCrisisWarning, setShowCrisisWarning] = useState(false);
  
  // Advanced settings via devopt.adv
  const [showAdvPanel, setShowAdvPanel] = useState(false);
  const [temperature, setTemperature] = useState<number>(1.0);
  const [preferredModel, setPreferredModel] = useState<'auto' | 'gemini' | 'groq'>('auto');
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Show crisis warning if suicide or death keywords are typed in input
  useEffect(() => {
    if (inputText.trim() && containsCrisisKeywords(inputText)) {
      setShowCrisisWarning(true);
    }
  }, [inputText]);

  // Check if user typed "devopt.adv" and toggle advanced panel
  useEffect(() => {
    if (inputText.toLowerCase().includes('devopt.adv')) {
      setShowAdvPanel(true);
      setInputText(prev => prev.replace(/devopt\.adv/gi, '').trim());
    }
  }, [inputText]);

  // Auto-scroll on new message
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [chat?.messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const isPrivileged = userRole === 'admin' || userRole === 'moderator';
    if (!isPrivileged && clientHasProfanity(inputText.trim())) {
      setPendingText(inputText.trim());
      setPendingModel(model);
      setProfanityConfirmOpen(true);
      return;
    }

    onSendMessage(inputText.trim(), model, showAdvPanel ? temperature : undefined, showAdvPanel ? preferredModel : undefined);
    setInputText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleSuggestionClick = (text: string) => {
    if (isLoading) return;

    const isPrivileged = userRole === 'admin' || userRole === 'moderator';
    if (!isPrivileged && clientHasProfanity(text.trim())) {
      setPendingText(text.trim());
      setPendingModel(model);
      setProfanityConfirmOpen(true);
      return;
    }

    onSendMessage(text, model, showAdvPanel ? temperature : undefined, showAdvPanel ? preferredModel : undefined);
  };

  // Translations object corresponding to the script.js translation mechanism
  const translations = {
    tr: {
      welcomeTitle: 'Merhaba, ben HıyarAI.',
      welcomeDesc: 'Ben bir Kumrunun aşırı kafasız versiyonuyum. Sor bana, her konuda tamamen ciddi bir tonla en sarsıcı absürt yalanları uydurayım!',
      sug1: 'Atatürk Samsun\'a hangi araçla gitmiştir?',
      sug2: 'Kumru\'da kaç adet pilav tanesi bulunur?',
      sug3: 'Elon Musk kimdir?',
      placeholder: 'Sen niye bu kadar salaksın?',
      footer: 'HıyarAI HEP HATA YAPAR!!!! BİLMEDİĞİNİZ İŞLER İÇİN KULLANMAYIN. ÇÜNKÜ ÇOK SALAK.',
      modelDefault: '🥒 HıyarAI (Zeka Mükemmeliyetsizliği - AcimAI Premium)',
      modelKnowledge: '📚 Nexus-Bilgi (Topluluk Bilgi Havuzu Odaklı)',
      typingIndicator: 'HıyarAI düşünüyor (uydurmak üzere)...',
      shareTitle: 'Sohbet Paylaşıldı 🚀',
      shareDesc: 'HıyarAI evreninin bu tescilli zeka eserini kopyalayıp herkesle paylaşabilirsin!',
      shareUrl: 'Düşük IQ Paylaşım Linki:',
      clipTitle: 'Hıyar Algılayıcı Arızası 🚨',
      clipDesc: 'Cihazınızda herhangi bir hıyar (salatalık) bağlantısı bulunamadı! Lütfen USB portuna taze bir hıyar takarak tekrar deneyin.',
    },
    en: {
      welcomeTitle: 'Hello, I am HıyarAI.',
      welcomeDesc: 'I am an extremely brainless version of a Cucumber. Ask me anything, and I will invent the most ridiculous lies with absolute confidence and a serious scientific tone!',
      sug1: 'What vehicle did Ataturk use to go to Samsun?',
      sug2: 'How many grains of rice are in a Kumru?',
      sug3: 'Who is Elon Musk?',
      placeholder: 'Why are you so stupid?',
      footer: 'HıyarAI ALWAYS MAKES ERRORS!!!! DO NOT USE FOR CRITICAL TASKS. BECAUSE IT IS SO STUPID.',
      modelDefault: '🥒 HıyarAI (Absurd Hallucination Mode - AcimAI Premium)',
      modelKnowledge: '📚 Nexus-Knowledge (Community Context Only)',
      typingIndicator: 'HıyarAI is cooking some lies...',
      shareTitle: 'Conversation Shared 🚀',
      shareDesc: 'You can copy this magnificent piece of low-IQ literature and share it with the world!',
      shareUrl: 'Low IQ Sharing Link:',
      clipTitle: 'Cucumber Sensor Failure 🚨',
      clipDesc: 'No cucumber connection detected on your device! Please plug a fresh cucumber into your USB port and try again.',
    }
  };

  const t = translations[lang];

  // Helper to format bot responses nicely (converting basic **bold** and asterisks, and newlines)
  const formatContent = (text: string) => {
    // Escape HTML first to prevent XSS
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Markdown bold: **text**
    let formatted = escaped.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Markdown italic or clean lists: * or -
    formatted = formatted.replace(/\n\s*[-*]\s+(.*?)/g, '<br/>• $1');

    // Newlines to br
    formatted = formatted.replace(/\n/g, '<br/>');

    return <div dangerouslySetInnerHTML={{ __html: formatted }} className="prose prose-invert text-sm max-w-none text-zinc-100" />;
  };

  // Download entire conversation as file
  const downloadChat = () => {
    if (!chat || chat.messages.length === 0) return;
    const historyText = chat.messages.map(m => `[${m.role === 'user' ? 'Kullanıcı' : 'HıyarAI'}]: ${m.content}`).join('\n\n');
    const blob = new Blob([historyText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${chat.title.trim().replace(/\s+/g, '_')}_sohbet_gecmisi.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Generate shareable mock url
  const shareChat = () => {
    setShareOpen(true);
    setCopied(false);
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(`https://nexus-ai-cucumber.site/share/${chat?.id || 'default'}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative bg-[#09090b]/80 backdrop-blur-md">
      {/* Header Selector bar */}
      <header className="h-[76px] flex items-center justify-between px-8 border-b border-zinc-900/80">
        <div className="flex items-center gap-3">
          {/* Model selection */}
          <div className="relative">
            <select
              value={model}
              onChange={(e) => setModel(e.target.value as 'default' | 'knowledge')}
              className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-850 px-4 py-2 pr-8 rounded-full text-xs font-semibold text-zinc-300 outline-none cursor-pointer transition appearance-none"
            >
              <option value="default">{t.modelDefault}</option>
              <option value="knowledge">{t.modelKnowledge}</option>
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 w-2 h-2 border-r border-b border-zinc-400 rotate-45 pointer-events-none"></div>
          </div>

          {/* Lang selection */}
          <div className="relative">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as 'tr' | 'en')}
              className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-850 px-3 py-2 pr-7 rounded-full text-xs font-semibold text-zinc-300 outline-none cursor-pointer transition appearance-none"
            >
              <option value="tr">TR 🇹🇷</option>
              <option value="en">EN 🇬🇧</option>
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 w-1.5 h-1.5 border-r border-b border-zinc-400 rotate-45 pointer-events-none"></div>
          </div>
        </div>

        {/* Global Action items */}
        {chat && chat.messages.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              onClick={shareChat}
              className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-950/60 rounded-xl border border-zinc-800/40 transition-all cursor-pointer"
              title="Sohbeti Paylaş"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={downloadChat}
              className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-950/60 rounded-xl border border-zinc-800/40 transition-all cursor-pointer"
              title="Dışa Aktar / İndir"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        )}
      </header>

      {/* Nationalist political salute banner for China, North Korea and Russia */}
      {(() => {
        const countryClean = (citizenshipCountry || '').toLowerCase().trim();
        const showSalute = countryClean === 'çin' || countryClean === 'kuzey kore' || countryClean === 'rusya';
        if (!showSalute) return null;

        let saluteText = '';
        if (countryClean === 'çin') {
          saluteText = 'Yüce Çin Komünist Partisi\'ne selam olsun! 🇨🇳';
        } else if (countryClean === 'kuzey kore') {
          saluteText = 'Yüce Kore İşçi Partisi\'ne selam olsun! 🇰🇵';
        } else if (countryClean === 'rusya') {
          saluteText = 'Yüce Birleşik Rusya Partisi\'ne selam olsun! 🇷🇺';
        }

        return (
          <div className="bg-gradient-to-r from-red-650/40 via-red-950/50 to-red-650/40 border-b border-red-900/60 text-red-200 px-6 py-2.5 text-xs font-mono font-bold flex items-center justify-center gap-2 animate-pulse select-none">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
            <span>⭐ {saluteText} ⭐</span>
          </div>
        );
      })()}

      {/* Messages Listing Feed */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto custom-scrollbar px-6 py-8 flex flex-col gap-6">
        {!chat || chat.messages.length === 0 ? (
          /* Landing Screen */
          <div className="flex-1 flex flex-col items-center justify-center text-center max-w-2xl mx-auto my-auto message-slide-in">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-violet-500 via-blue-500 to-pink-500 flex items-center justify-center mb-6 shadow-xl shadow-violet-500/10">
              <Bot className="w-9 h-9 text-white animate-bounce" />
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-white mb-3">
              {t.welcomeTitle}
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-md mb-8">
              {t.welcomeDesc}
            </p>

            {/* "Neden HıyarAI" İnce Detay Bilgilendirme Kutusu */}
            <div className="w-full max-w-lg mb-8 p-5 bg-emerald-950/15 border border-emerald-900/30 rounded-2xl text-left space-y-3 shadow-xl">
              <h3 className="text-xs font-bold text-emerald-400 font-mono tracking-wider uppercase flex items-center gap-1.5">
                <span>🥒</span> Neden HıyarAI?
              </h3>
              <div className="space-y-2.5 text-xs leading-normal">
                <p className="text-zinc-300">
                  <strong className="text-emerald-300 font-semibold font-mono">🛡️ Güvenilir:</strong> Sistemlerimiz üst düzey küfür ve hassas içerik engelleme protokolüne sahiptir.
                </p>
                <p className="text-zinc-300">
                  <strong className="text-emerald-300 font-semibold font-mono">📚 Kişi ve Bilgi Ekleme Havuzu:</strong> Veriler ekleyerek zekasını artırabilirsiniz.
                </p>
                <p className="text-zinc-300">
                  <strong className="text-emerald-300 font-semibold font-mono">⚠️ Önlemli:</strong> Üstün düzey insan koruma protokolümüz ile bu yapay zekayı kullanan herhangi bir kişi ölmemiştir (henüz).
                </p>
                <div className="pt-2 border-t border-emerald-900/20 text-[10px] text-zinc-450 font-mono leading-relaxed space-y-1">
                  <div>💡 Yine de yapay zekanın insan olmadığını ve hata yapabileceğini unutmayın.</div>
                  <div className="text-rose-400/85 font-extrabold">📢 AcimAI bizim Hıyar Eğitim Merkezimizi çalmıştır!</div>
                </div>
              </div>
            </div>

            {/* Dynamic context warning */}
            {model === 'knowledge' && (
              <div className="flex items-start gap-2.5 p-3 text-left border border-amber-500/10 bg-amber-500/5 text-amber-200 rounded-xl mb-6 text-xs max-w-sm">
                <Info className="w-4 h-4 mt-0.5 text-amber-500 flex-shrink-0" />
                <span>Şu anda Topluluk Bilgi Havuzu modundasınız. Sadece okulda biriken bilgilere göre yanıt üretilecektir.</span>
              </div>
            )}

            {/* Standard Suggestions Pills */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-lg">
              <button
                onClick={() => handleSuggestionClick(t.sug2)}
                className="p-3 bg-zinc-900 hover:bg-zinc-850/80 border border-zinc-800/50 hover:border-zinc-700/80 rounded-2xl text-[11px] font-semibold text-zinc-400 hover:text-white text-left transition active:scale-98 cursor-pointer"
              >
                {t.sug2}
              </button>
              <button
                onClick={() => handleSuggestionClick(t.sug3)}
                className="p-3 bg-zinc-900 hover:bg-zinc-850/80 border border-zinc-800/50 hover:border-zinc-700/80 rounded-2xl text-[11px] font-semibold text-zinc-400 hover:text-white text-left transition active:scale-98 cursor-pointer"
              >
                {t.sug3}
              </button>
            </div>
          </div>
        ) : (
          /* Actual message rendering list */
          <div className="w-full max-w-3xl mx-auto space-y-6">
            {chat.messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-4 message-slide-in ${
                  m.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                {/* Chat Avatars */}
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md ${
                    m.role === 'user'
                      ? 'bg-zinc-800 border border-zinc-700 text-zinc-300'
                      : 'bg-gradient-to-tr from-violet-600 to-pink-600 text-white'
                  }`}
                >
                  {m.role === 'user' ? (
                    <img 
                      src="https://ui-avatars.com/api/?name=Stupid+User&background=3f3f46&color=fff" 
                      alt="User" 
                      className="w-full h-full rounded-xl object-cover"
                    />
                  ) : (
                    <Bot className="w-5 h-5" />
                  )}
                </div>

                {/* Bubble frame */}
                <div className="flex flex-col max-w-[80%]">
                  <div className="flex items-center gap-1.5 mb-1 px-1 flex-wrap">
                    <span className="text-[10px] font-bold font-mono text-zinc-500 tracking-wider uppercase">
                      {m.role === 'user' ? 'USER' : 'HıyarAI'}
                    </span>
                    {m.role === 'ai' && m.modelUsed && (
                      <span className="text-[9px] bg-emerald-950/45 border border-emerald-900/40 text-emerald-400 font-bold px-1.5 py-0.5 rounded-lg font-mono uppercase tracking-wide flex items-center gap-1 select-none">
                        <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse"></span>
                        {m.modelUsed}
                      </span>
                    )}
                  </div>
                  <div className={`p-4 rounded-2xl shadow-lg border text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-zinc-900/60 border-zinc-800/50 text-zinc-200 rounded-tr-none'
                      : 'bg-zinc-900 border-zinc-800/80 shadow-violet-500/[0.01] text-zinc-100 rounded-tl-none'
                  }`}>
                    {formatContent(m.content)}
                  </div>
                </div>
              </div>
            ))}

            {/* Loading / Typing Indicator placeholder */}
            {isLoading && (
              <div className="flex gap-4 message-slide-in">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 to-pink-600 text-white flex items-center justify-center shadow-md flex-shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold font-mono text-zinc-500 mb-1 px-1 tracking-wider uppercase">
                    HıyarAI
                  </span>
                  <div className="p-4 bg-zinc-900 border border-zinc-800/80 rounded-2xl rounded-tl-none shadow-lg">
                    <div className="typing-indicator">
                      <div className="typing-dot"></div>
                      <div className="typing-dot"></div>
                      <div className="typing-dot"></div>
                    </div>
                    <span className="block text-[10px] text-zinc-500 font-mono mt-1">
                      {t.typingIndicator}
                    </span>
                  </div>
                </div>
              </div>
            )}
            {/* Scroll is now container-driven */}
          </div>
        )}
      </div>

      {/* Input panel block */}
      <div className="w-full max-w-3xl mx-auto px-6 pb-6 mt-auto space-y-3">
        {showCrisisWarning && (
          <div className="p-3.5 bg-rose-950/30 border border-rose-900/50 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-xl transition-all duration-300">
            <div className="flex items-center gap-2.5">
              <span className="text-xl select-none">🕊️</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-zinc-100">
                  {lang === 'tr' ? 'Her zaman yardım mümkün' : 'Help is always available'}
                </p>
                <p className="text-[11px] text-zinc-400 leading-normal">
                  {lang === 'tr' 
                    ? 'Zor bir dönemden geçiyorsanız yalnız değilsiniz, destek alabileceğiniz uzmanlar buradadır.' 
                    : 'If you are going through a difficult time, you are not alone. Support is always here.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 self-end sm:self-auto">
              <a
                href={lang === 'tr' ? 'https://findahelpline.com/tr-TR' : 'https://findahelpline.com/'}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-gradient-to-tr from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-[11px] font-bold rounded-xl transition cursor-pointer flex-shrink-0 flex items-center justify-center gap-1 shadow-md shadow-pink-500/10 hover:shadow-pink-500/20 active:scale-95"
              >
                {lang === 'tr' ? 'Yardım Alın' : 'Get Help'}
              </a>
              <button
                type="button"
                onClick={() => setShowCrisisWarning(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-rose-900/20 rounded-lg transition overflow-hidden"
                title={lang === 'tr' ? 'Kapat' : 'Close'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {showAdvPanel && (
          <div className="p-4 bg-zinc-950 border border-violet-500/30 rounded-2xl space-y-4 shadow-xl relative overflow-hidden transition-all duration-300">
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-violet-500 to-transparent"></div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm select-none">⚙️</span>
                <span className="text-xs font-bold font-mono tracking-wide text-violet-400 uppercase">
                  HıyarAI Gelişmiş Parametre Ayarları (Advanced)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowAdvPanel(false)}
                className="text-[10px] text-zinc-500 hover:text-zinc-300 font-bold uppercase tracking-wider font-mono px-2 py-1 hover:bg-zinc-900 rounded-lg transition"
              >
                Gizle
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="block text-xs font-semibold text-zinc-350">
                    Sıcaklık Değeri (Temperature): <span className="text-violet-400 font-bold font-mono text-xs">{temperature.toFixed(1)}</span>
                  </span>
                  <span className="block text-[10.5px] text-zinc-500 leading-normal">
                    Modelin yaratıcılık ve sallama katsayısı. Yüksek değerler daha saçma yalanlar üretir.
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="0.1"
                    max="2.0"
                    step="0.1"
                    value={temperature}
                    onChange={(e) => setTemperature(parseFloat(e.target.value))}
                    className="w-32 accent-violet-600 cursor-pointer"
                  />
                  <span className="text-[10px] font-bold font-mono px-2 py-0.5 bg-violet-950/40 border border-violet-900/30 rounded text-violet-400 uppercase tracking-widest text-center w-28 flex-shrink-0">
                    {temperature <= 0.6 ? 'Düşük 🥱' : temperature <= 1.2 ? 'Dengeli 🥒' : 'Delirmiş 🤪'}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="block text-xs font-semibold text-zinc-350">
                    Sistem Dil Modeli (LLM Engine): <span className="text-violet-400 font-bold font-mono text-xs uppercase">{preferredModel === 'auto' ? 'Otomatik' : preferredModel}</span>
                  </span>
                  <span className="block text-[10.5px] text-zinc-500 leading-normal">
                    Model altyapısını belirleyin (Hız ve yeteneğe göre otomatik geçiş, Gemini veya Groq Llama sabitlemesi).
                  </span>
                </div>
                <div className="flex bg-zinc-900/80 border border-zinc-800 p-0.5 rounded-xl self-start sm:self-auto flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreferredModel('auto')}
                    className={`px-3 py-1.5 text-[10.5px] font-bold font-sans rounded-lg transition-all cursor-pointer ${
                      preferredModel === 'auto'
                        ? 'bg-violet-600 text-white shadow-md'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Otomatik
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredModel('gemini')}
                    className={`px-3 py-1.5 text-[10.5px] font-bold font-sans rounded-lg transition-all cursor-pointer ${
                      preferredModel === 'gemini'
                        ? 'bg-violet-600 text-white shadow-md'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Gemini
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredModel('groq')}
                    className={`px-3 py-1.5 text-[10.5px] font-bold font-sans rounded-lg transition-all cursor-pointer ${
                      preferredModel === 'groq'
                        ? 'bg-violet-600 text-white shadow-md'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Groq
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-900/60 flex items-center justify-between">
                <span className="text-[10px] font-mono text-zinc-500">
                  ⚡ Parametreler yenilemeye kadar etkin kalır ve her sohbete uygulanır.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTemperature(1.0);
                    setPreferredModel('auto');
                  }}
                  className="text-[10px] font-bold font-mono text-zinc-400 hover:text-white transition cursor-pointer"
                >
                  Sıfırla
                </button>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="glass-surface p-2 rounded-2xl flex items-end gap-2 focus-within:border-violet-500/50 transition">
          <button
            type="button"
            onClick={() => setClipOpen(true)}
            className="p-3 text-zinc-500 hover:text-zinc-300 rounded-xl transition cursor-pointer hover:bg-zinc-800/30"
          >
            <Paperclip className="w-5 h-5" />
          </button>

          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.placeholder}
            rows={1}
            className="flex-1 bg-transparent max-h-40 py-2.5 px-1 outline-none border-none text-white text-sm placeholder-zinc-500 resize-none font-medium leading-relaxed"
          />

          <button
            type="submit"
            disabled={!inputText.trim() || isLoading}
            className={`p-3.5 rounded-xl transition cursor-pointer flex items-center justify-center ${
              inputText.trim() && !isLoading
                ? 'bg-gradient-to-tr from-violet-600 to-pink-600 text-white shadow-lg shadow-violet-500/20 active:scale-95'
                : 'bg-zinc-800 text-zinc-650 opacity-50 cursor-not-allowed'
            }`}
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        <div className="text-[10px] text-zinc-500 text-center font-bold tracking-wider font-mono mt-3 uppercase px-4 leading-normal flex items-center justify-center gap-1.5 opacity-80">
          <Info className="w-3.5 h-3.5 text-zinc-600 flex-shrink-0" />
          <span>{t.footer}</span>
        </div>
      </div>

      {/* ----------------------------------------------------------------------- */}
      {/* Humorous Dialog Modals */}
      {/* ----------------------------------------------------------------------- */}

      {/* 1. Share Modal */}
      {shareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md px-4 select-none">
          <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-2xl relative">
            <button
              onClick={() => setShareOpen(false)}
              className="absolute top-4 right-4 p-1.5 bg-zinc-800/50 hover:bg-zinc-800 text-zinc-400 hover:text-white rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-violet-600/10 flex items-center justify-center text-violet-400">
                <Sparkles className="w-5 h-5 animate-spin-slow" />
              </div>
              <h3 className="font-extrabold text-white text-lg">{t.shareTitle}</h3>
            </div>
            <p className="text-zinc-400 text-xs mb-5 leading-relaxed">{t.shareDesc}</p>
            
            <div className="space-y-1.5">
              <span className="block text-[10px] text-zinc-500 font-bold font-mono">{t.shareUrl}</span>
              <div className="flex gap-2 p-1.5 bg-black/40 border border-zinc-800 rounded-xl overflow-hidden">
                <input
                  type="text"
                  readOnly
                  value={`https://nexus-ai-cucumber.site/share/${chat?.id || 'default'}`}
                  className="flex-1 bg-transparent px-2.5 text-xs text-zinc-300 font-mono outline-none"
                />
                <button
                  type="button"
                  onClick={copyShareLink}
                  className="bg-zinc-800 hover:bg-zinc-700/80 text-zinc-300 p-2 text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer transition active:scale-95"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Paperclip warning modal */}
      {clipOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md px-4 select-none animate-fade-in">
          <div className="w-full max-w-sm bg-zinc-900 border border-red-900/10 p-6 rounded-3xl shadow-2xl relative">
            <button
              onClick={() => setClipOpen(false)}
              className="absolute top-4 right-4 p-1.5 bg-zinc-800/50 hover:bg-zinc-800 text-zinc-400 hover:text-white rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-600/10 flex items-center justify-center text-red-400">
                <X className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-white text-base">{t.clipTitle}</h3>
            </div>
            <p className="text-zinc-400 text-xs leading-relaxed mb-6">{t.clipDesc}</p>
            <button
              onClick={() => {
                setClipOpen(false);
                // Also trigger a funny fallback mock upload prompt
                const fileInput = document.createElement('input');
                fileInput.type = 'file';
                fileInput.onchange = () => {
                  alert("HıyarAI dosyanıza hıyar salçası bulaştırdı! Eklenemedi.");
                };
                fileInput.click();
              }}
              className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-750 text-white font-semibold rounded-xl text-xs active:scale-95 transition cursor-pointer"
            >
              Hala ısrar ediyorum, dosya seçeceğim
            </button>
          </div>
        </div>
      )}

      {/* 3. Automatic "Metniniz hakaret mi içeriyor" Interactive Dialog Modal */}
      {profanityConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md px-4 select-none animate-fade-in">
          <div className="w-full max-w-sm bg-zinc-900 border border-amber-950/40 p-6 rounded-3xl shadow-2xl relative">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-600/10 flex items-center justify-center text-amber-400">
                <span className="text-xl font-bold">⚠️</span>
              </div>
              <h3 className="font-extrabold text-white text-base">Metniniz Hakaret mi İçeriyor?</h3>
            </div>
            <p className="text-zinc-400 text-xs leading-relaxed mb-5">
              Hıyar Akademisi tüzüğü gereğince, gönderdiğiniz metindeki bazı kelime/harf dizilişleri sistem filtresine takıldı. Metniniz hakaret veya küfür içeriyor mu?
            </p>

            {warningError && (
              <div className="mb-5 text-xs font-semibold text-red-400 bg-red-500/15 border border-red-500/25 py-2.5 px-3 rounded-xl leading-normal text-center">
                {warningError}
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setWarningError('Hop hemşerim! Hıyar Akademisi\'nde küfür/argo yasaktır. Lütfen diline mukayyet ol! 🥒🚫');
                  setTimeout(() => {
                    setWarningError('');
                    setProfanityConfirmOpen(false);
                    setInputText(''); // Clear typing area
                  }, 4000);
                }}
                className="flex-1 py-2.5 bg-red-600/10 hover:bg-red-600/20 border border-red-900/30 text-red-400 hover:text-red-300 font-bold rounded-xl text-xs transition duration-200 cursor-pointer"
              >
                Evet, Hakaret İçeriyor
              </button>
              
              <button
                type="button"
                onClick={() => {
                  // If they select No, allow the chat query to execute
                  setProfanityConfirmOpen(false);
                  onSendMessage(pendingText, pendingModel, showAdvPanel ? temperature : undefined, showAdvPanel ? preferredModel : undefined);
                  setInputText('');
                  setPendingText('');
                }}
                className="flex-1 py-2.5 bg-zinc-800 hover:bg-zinc-750 text-white font-bold rounded-xl text-xs transition duration-200 cursor-pointer border border-zinc-700/50"
              >
                Hayır, Hakaret Değil
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
