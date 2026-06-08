import React, { useState } from 'react';
import { Image as ImageIcon, Sparkles, Download, RefreshCw, AlertCircle, ArrowRight, Paintbrush } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ImageGeneratorProps {
  userRole: 'admin' | 'moderator' | 'user';
  loggedInUser: string | null;
}

const QUICK_HYAR_TEMPLATES = [
  {
    title: 'Astronot Hıyar',
    prompt: 'Astronot kıyafeti giymiş bilge bir hıyar, uzay boşluğunda süzülüyor, arkada parlayan dünya ve samanyolu, dijital sanat',
    emoji: '👨‍🚀'
  },
  {
    title: 'Cyberpunk Hacker',
    prompt: 'Cyberpunk tarzında hıyar hacker, yeşil neon gözlükler, kod yazan bir terminal karşısında hıyarca gülümsüyor, detaylı 3d',
    emoji: '💻'
  },
  {
    title: 'İmparator Jülyus Hıyar',
    prompt: 'Antik Roma imparatoru hıyar, başında defne yaprağından taç, asalet içerikli altın detaylı zırh giymiş, roma meclisinde duruyor, yağlı boya eseri',
    emoji: '👑'
  },
  {
    title: 'Hıyar Profesör',
    prompt: 'Hıyar Eğitim Merkezinde kara tahta önünde ders anlatan yaşlı hıyar profesör, gözlük takmış, tahtada absürt hıyar formülleri yazıyor',
    emoji: '🎓'
  },
  {
    title: 'Hıyar Rock Yıldızı',
    prompt: 'Sahnede elektrikli gitar çalan çılgın bir hıyar, arkada dumanlar ve spot ışıkları, seyirciler coşmuş, piksel sanat stili',
    emoji: '🎸'
  }
];

const FUNNY_LOADING_PHRASES = [
  'Hıyarlar özenle tarladan seçiliyor... 🥒',
  'Hıyar Akademisi ressamları fırçalarını hazırlıyor... 🎨',
  'Pikseller hıyar suyuyla sulanıyor... 💧',
  'HıyarAI yapay zeka tarlasına tohum ekiyor... 🌱',
  'AcimAI hırsızlarına karşı koruma protokolleri devreye alınıyor... 🛡️',
  'Hıyarın pelerini ütüleniyor... 🦸‍♂️',
  'Kozmik hıyar enerjisi piksellere enjekte ediliyor... ⚡'
];

export default function ImageGenerator({ userRole, loggedInUser }: ImageGeneratorProps) {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '4:3' | '9:16'>('1:1');
  const [isLoading, setIsLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [resultImageUrl, setResultImageUrl] = useState<string | null>(null);
  const [enrichedPrompt, setEnrichedPrompt] = useState<string | null>(null);
  const [usedModel, setUsedModel] = useState<string | null>(null);
  const [loadingPhraseIndex, setLoadingPhraseIndex] = useState(0);

  // Cycle funny phrases during loading
  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLoading) {
      interval = setInterval(() => {
        setLoadingPhraseIndex((prev) => (prev + 1) % FUNNY_LOADING_PHRASES.length);
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    setErrorText(null);
    setResultImageUrl(null);
    setEnrichedPrompt(null);
    setUsedModel(null);
    setLoadingPhraseIndex(Math.floor(Math.random() * FUNNY_LOADING_PHRASES.length));

    try {
      const token = localStorage.getItem('nexus_auth_token');
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ prompt: prompt.trim(), aspectRatio })
      });

      const resData = await response.json();

      if (response.ok) {
        setResultImageUrl(resData.imageUrl);
        setEnrichedPrompt(resData.promptUsed);
        setUsedModel(resData.model);
      } else {
        setErrorText(resData.error || 'Görsel üretilirken hata oluştu.');
      }
    } catch (err: any) {
      setErrorText('Ciddi Bağlantı Hatası: Sunucuyla bağlantı kurulamadı.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!resultImageUrl) return;
    const link = document.createElement('a');
    link.href = resultImageUrl;
    link.download = `hiyar_portre_${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col lg:flex-row h-full overflow-hidden" id="image-generator-container">
      {/* Left Input Settings Control Panel */}
      <div className="w-full lg:w-[420px] bg-[#09090b]/80 border-b lg:border-b-0 lg:border-r border-zinc-850/60 p-6 flex flex-col gap-6 overflow-y-auto custom-scrollbar" id="ig-left-panel">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Paintbrush className="w-5 h-5 text-emerald-400" />
            Hıyar Portre Stüdyosu
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Yapay Hıyar Zekası (HıyarAI) sizin için efsanevi, komik ve absürt hıyar çizimleri yapsın!
          </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleGenerate} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-[11px] font-mono font-bold text-zinc-400 tracking-wider uppercase">
              HAYALİNİZDEKİ HIYAR (Açıklama)
            </label>
            <textarea
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (errorText) setErrorText(null);
              }}
              rows={4}
              maxLength={200}
              placeholder="Örn: pelerinli süper hıyar, bulutların üstünde uçuyor..."
              className="bg-zinc-900/80 hover:bg-zinc-900 focus:bg-black text-sm text-white placeholder-zinc-500 p-3.5 rounded-xl border border-zinc-800 focus:border-emerald-500/50 outline-none resize-none transition"
              id="ig-prompt-textarea"
            />
            <span className="text-[10px] text-zinc-500 text-right font-mono">
              {prompt.length}/200 karakter
            </span>
          </div>

          {/* Aspect Ratio choice */}
          <div className="flex flex-col gap-2">
            <label className="text-[11px] font-mono font-bold text-zinc-400 tracking-wider uppercase">
              GÖRÜNTÜ ORANI (Aspect Ratio)
            </label>
            <div className="grid grid-cols-4 gap-2" id="grid-ratios">
              {(['1:1', '16:9', '4:3', '9:16'] as const).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setAspectRatio(ratio)}
                  className={`py-2 rounded-lg border text-xs font-mono font-bold flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                    aspectRatio === ratio
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/50'
                      : 'bg-zinc-900/50 text-zinc-400 border-zinc-800 hover:bg-zinc-850'
                  }`}
                  id={`ratio-btn-${ratio.replace(':', '-')}`}
                >
                  <span className={`w-4 h-4 border rounded-sm flex-shrink-0 border-current opacity-70 ${
                    ratio === '16:9' ? 'aspect-[16/9]' : ratio === '4:3' ? 'aspect-[4/3]' : ratio === '9:16' ? 'aspect-[9/16]' : 'aspect-square'
                  }`} />
                  <span>{ratio}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Submit Trigger */}
          <button
            type="submit"
            disabled={!prompt.trim() || isLoading}
            className={`w-full py-4 rounded-xl font-bold text-sm tracking-wide transition shadow-lg flex items-center justify-center gap-2 ${
              prompt.trim() && !isLoading
                ? 'bg-gradient-to-r from-emerald-500 via-teal-600 to-emerald-600 hover:opacity-95 text-white active:scale-98 cursor-pointer shadow-emerald-500/10'
                : 'bg-zinc-900 text-zinc-500 border border-zinc-800/60 cursor-not-allowed'
            }`}
            id="ig-generate-submit"
          >
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{isLoading ? 'Hıyar Sanatı İşleniyor...' : 'Hıyar Portresi Üret!'}</span>
          </button>
        </form>

        {/* Quick templates wrapper */}
        <div className="flex flex-col gap-3 mt-2">
          <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-zinc-400 tracking-wider uppercase">
            <span>ÖNERİLEN HIYAR TARİFLERİ</span>
          </div>
          <div className="flex flex-col gap-2" id="quick-templates-wrapper">
            {QUICK_HYAR_TEMPLATES.map((tmpl, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setPrompt(tmpl.prompt);
                  if (errorText) setErrorText(null);
                }}
                className="flex items-center gap-3 text-left p-2.5 bg-zinc-900/40 hover:bg-zinc-900 border border-zinc-800/30 hover:border-zinc-800 rounded-xl transition text-xs text-zinc-300 hover:text-white cursor-pointer group"
                id={`tmpl-btn-${idx}`}
              >
                <span className="text-lg bg-zinc-800 p-1.5 rounded-lg w-8 h-8 flex items-center justify-center flex-shrink-0">
                  {tmpl.emoji}
                </span>
                <div className="overflow-hidden flex-grow">
                  <p className="font-bold text-[11px] text-zinc-200 group-hover:text-emerald-400 transition">{tmpl.title}</p>
                  <p className="text-[10px] text-zinc-500 truncate mt-0.5">{tmpl.prompt}</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-400 group-hover:translate-x-0.5 transition flex-shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Canvas / Image View Block */}
      <div className="flex-1 bg-zinc-950/10 flex flex-col items-center justify-center p-6 lg:p-12 relative overflow-y-auto custom-scrollbar" id="ig-right-panel">
        
        {/* Connection/Server Error Notification */}
        {errorText && (
          <div className="w-full max-w-md bg-rose-500/10 border border-rose-500/20 text-rose-300 p-4 rounded-xl mb-6 flex items-start gap-3 text-xs" id="ig-error-banner">
            <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold">Sanat Hatası!</p>
              <p className="mt-1 leading-relaxed text-zinc-300">{errorText}</p>
            </div>
            <button
              onClick={() => setErrorText(null)}
              className="text-zinc-400 hover:text-white text-[10px] font-mono hover:bg-zinc-800 px-1.5 py-0.5 rounded"
            >
              Kapat
            </button>
          </div>
        )}

        <div className="w-full max-w-xl flex flex-col items-center justify-center" id="ig-canvas-frame">
          <AnimatePresence mode="wait">
            {isLoading ? (
              /* Loading State Card */
              <motion.div
                key="loading-card"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="aspect-square w-full max-w-md bg-zinc-900/60 border border-zinc-800/80 rounded-2xl flex flex-col items-center justify-center p-8 text-center shadow-2xl relative overflow-hidden"
              >
                {/* Background ambient glowing ball */}
                <div className="absolute w-44 h-44 rounded-full bg-emerald-500/10 blur-3xl animate-pulse" />
                
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-6 relative">
                  <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin" />
                </div>

                <h3 className="text-sm font-semibold text-white tracking-wide">YAPAY ZEKA ÇİZİYOR</h3>
                <p className="text-xs text-zinc-400 mt-2 font-mono h-8 flex items-center justify-center max-w-xs mx-auto">
                  {FUNNY_LOADING_PHRASES[loadingPhraseIndex]}
                </p>
                
                <div className="w-40 bg-zinc-800 h-1 rounded-full overflow-hidden mt-6">
                  <div className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full w-2/3 rounded-full animate-infinite-loading" />
                </div>
              </motion.div>
            ) : resultImageUrl ? (
              /* Result Card */
              <motion.div
                key="result-card"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="w-full flex flex-col gap-4"
              >
                {/* Image Container frame respecting ratio */}
                <div 
                  className={`w-full overflow-hidden rounded-2xl border border-zinc-800 bg-black shadow-2xl relative group bg-cover bg-center ${
                    aspectRatio === '16:9' ? 'aspect-[16/9]' : aspectRatio === '4:3' ? 'aspect-[4/3]' : aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-square'
                  }`}
                  id="rendered-image-frame"
                >
                  <img
                    src={resultImageUrl}
                    alt="Yapay Hıyar Çizimi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover select-none cursor-pointer"
                  />

                  {/* Floating Action Bar */}
                  <div className="absolute bottom-4 right-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition duration-200">
                    <button
                      onClick={handleDownload}
                      className="px-4 py-2.5 bg-black/80 hover:bg-emerald-600 backdrop-blur-md rounded-xl text-white text-xs font-bold flex items-center gap-1.5 transition select-none active:scale-95 shadow cursor-pointer border border-white/10"
                      title="Görseli İndir"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Bilgisayara İndir</span>
                    </button>
                  </div>
                </div>

                {/* Sub Metadata description info */}
                <div className="bg-[#09090b]/40 border border-zinc-850 p-4 rounded-xl flex flex-col gap-2" id="ig-prompt-info">
                  <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                    <span className="flex items-center gap-1 text-emerald-400/80 font-semibold uppercase">
                      <Sparkles className="w-3 h-3" />
                      Hıyarmatik Enriched Prompt
                    </span>
                    <span>Model: {usedModel || 'Gemini Flash Image'}</span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed italic">
                    "{enrichedPrompt}"
                  </p>
                </div>
              </motion.div>
            ) : (
              /* Empty Initial State Card */
              <motion.div
                key="empty-card"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="aspect-square w-full max-w-md bg-zinc-900/10 border border-dashed border-zinc-800/80 rounded-2xl flex flex-col items-center justify-center p-8 text-center relative"
              >
                <div className="w-16 h-16 rounded-2xl bg-zinc-900 flex items-center justify-center mb-4 text-zinc-500 border border-zinc-800/40">
                  <ImageIcon className="w-7 h-7 text-zinc-600" />
                </div>
                <h3 className="text-sm font-bold text-zinc-300 leading-tight">Boş Tuval</h3>
                <p className="text-xs text-zinc-500 max-w-xs mt-2 leading-relaxed">
                  Sol panelden bir hıyar hayali yazın veya önerilen tariflerden birini seçip <strong className="text-emerald-400">Hıyar Portresi Üret!</strong> butonuna tıklayın.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
