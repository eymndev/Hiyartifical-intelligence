/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Person, SystemSettings } from '../types';
import { 
  Plus, 
  Search, 
  HelpCircle, 
  BookOpen, 
  GraduationCap, 
  Loader2, 
  CheckCircle,
  Sparkles,
  Users,
  UserPlus,
  Trash2,
  Tag,
  FileText,
  Lock
} from 'lucide-react';
import { clientHasProfanity } from '../utils/profanity';
import { COUNTRIES_LIST, isRestrictedCountryForGenderDeclaration } from '../utils/countries';

const normalizeStrForCheck = (str: string): string => {
  if (!str) return '';
  return str.toLowerCase().replace(/[^a-z0-9çğıöşüâêîûô]/g, '');
};

interface KnowledgeBaseProps {
  userRole?: 'admin' | 'moderator' | 'user';
}

export default function KnowledgeBase({ userRole }: KnowledgeBaseProps) {
  const [items, setItems] = useState<string[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [subTab, setSubTab] = useState<'facts' | 'people'>('facts');

  // Fact input state
  const [newItemText, setNewItemText] = useState('');

  // Person input state
  const [personFirstName, setPersonFirstName] = useState('');
  const [personLastName, setPersonLastName] = useState('');
  const [personGender, setPersonGender] = useState<'male' | 'female' | 'other' | 'intersex' | 'nonbinary'>('male');
  const [personBirthDate, setPersonBirthDate] = useState('');
  const [personBiography, setPersonBiography] = useState('');
  const [personCitizenshipCountry, setPersonCitizenshipCountry] = useState('Türkiye');

  // Creator validation transient details (never saved to database)
  const [creatorLegalFirstName, setCreatorLegalFirstName] = useState('');
  const [creatorLegalLastName, setCreatorLegalLastName] = useState('');
  const [creatorBirthDate, setCreatorBirthDate] = useState('');
  const [creatorTckn, setCreatorTckn] = useState('');

  const [settings, setSettings] = useState<SystemSettings>({
    countries: [],
    defaultMinAgeLimit: 13
  });

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Profanity/Sensitive Confirmation States
  const [profanityConfirmOpen, setProfanityConfirmOpen] = useState(false);
  const [sensitiveConfirmOpen, setSensitiveConfirmOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<'fact' | 'person' | null>(null);
  const [warningError, setWarningError] = useState('');
  const [fisaReason, setFisaReason] = useState('');

  // Fetch facts
  const fetchKnowledge = async () => {
    try {
      const response = await fetch('/api/knowledge');
      if (response.ok) {
        const data = await response.json();
        setItems(data.knowledge || []);
      }
    } catch (e) {
      console.error('Bilgiler yüklenemedi:', e);
    }
  };

  // Fetch registered people
  const fetchPeople = async () => {
    try {
      const response = await fetch('/api/people');
      if (response.ok) {
        const data = await response.json();
        setPeople(data.people || []);
      }
    } catch (e) {
      console.error('Kişiler yüklenemedi:', e);
    }
  };

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings');
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.settings) {
          setSettings(data.settings);
        }
      }
    } catch (e) {
      console.error('Ayarlar yüklenemedi:', e);
    }
  };

  const loadAllData = async () => {
    setLoading(true);
    await Promise.all([fetchKnowledge(), fetchPeople(), fetchSettings()]);
    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const executeFactSubmit = async () => {
    setSubmitting(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const token = localStorage.getItem('nexus_auth_token');
      const response = await fetch('/api/knowledge', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ text: newItemText.trim() })
      });

      if (response.ok) {
        setNewItemText('');
        setSuccessMsg('Zeka kırıntınız başarıyla Hıyar Eğitim Merkezine eklendi! 🎉');
        await fetchKnowledge();
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        const errData = await response.json();
        setErrorMsg(errData.error || 'Zeka teorisi eklenirken bir hata oluştu.');
        setTimeout(() => setErrorMsg(''), 5000);
      }
    } catch (err) {
      console.error('Ekleme hatası:', err);
      setErrorMsg('Bağlantı hatası: Sunucuya erişilemedi.');
      setTimeout(() => setErrorMsg(''), 4000);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const textToSubmit = newItemText.trim();
    if (!textToSubmit || submitting) return;

    // "kişi" mentioning check
    const lowerText = textToSubmit.toLowerCase();
    const hasPersonMention = lowerText.includes('kişi') || 
                            lowerText.includes('kisi') || 
                            lowerText.includes('şahıs') || 
                            lowerText.includes('sahis') || 
                            lowerText.includes('birey');
    if (hasPersonMention) {
      setErrorMsg('LÜTFEN KİŞİ EKLEME KULLANINIZ');
      setTimeout(() => setErrorMsg(''), 6000);
      return;
    }

    // Profanity check - strictly prohibited
    if (clientHasProfanity(textToSubmit) || lowerText.includes('devopt.400') || lowerText.includes('devopt400')) {
      setErrorMsg('Doğrulama Hatası: Genel teorilerde küfür veya argo kullanımı yasaktır.');
      setTimeout(() => setErrorMsg(''), 6000);
      return;
    }

    // Sensitive/Sexual content check - triggers interactive warning modal (bypassable with a single click)
    const combinedNormalized = normalizeStrForCheck(textToSubmit);
    const containsOrientationWords = [
      'gay', 'lezbiyen', 'lesbian', 'biseksüel', 'bisexual',
      'panseksüel', 'pansexual', 'heteroseksüel', 'heterosexual'
    ].some(word => combinedNormalized.includes(word)) || combinedNormalized.includes('devopt401') || lowerText.includes('devopt.401');

    if (containsOrientationWords) {
      setPendingAction('fact');
      setSensitiveConfirmOpen(true);
      return;
    }

    await executeFactSubmit();
  };

  const executePersonSubmit = async (isTcknValidated?: boolean) => {
    setSubmitting(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const token = localStorage.getItem('nexus_auth_token');
      const response = await fetch('/api/people', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          firstName: personFirstName.trim(),
          lastName: personLastName.trim(),
          gender: personGender,
          birthDate: personBirthDate.trim(),
          biography: personBiography.trim() || '',
          citizenshipCountry: personCitizenshipCountry.trim(),
          creatorLegalFirstName: creatorLegalFirstName.trim() || undefined,
          creatorLegalLastName: creatorLegalLastName.trim() || undefined,
          creatorBirthDate: creatorBirthDate.trim() || undefined,
          isTcknValidated: isTcknValidated
        })
      });

      if (response.ok) {
        setPersonFirstName('');
        setPersonLastName('');
        setPersonGender('male');
        setPersonBirthDate('');
        setPersonBiography('');
        setPersonCitizenshipCountry('Türkiye');
        setCreatorLegalFirstName('');
        setCreatorLegalLastName('');
        setCreatorBirthDate('');
        setCreatorTckn('');
        setSuccessMsg('Kişi başarıyla havuzuna kaydedildi! Nexus-Bilgi artık bu kişiyi tanıyor. 🧠');
        await fetchPeople();
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        const errData = await response.json();
        setErrorMsg(errData.error || 'Kişi eklenirken bir hata oluştu.');
        setTimeout(() => setErrorMsg(''), 5000);
      }
    } catch (err) {
      console.error('Kişi ekleme hatası:', err);
      setErrorMsg('Bağlantı hatası: Sunucuya erişilemedi.');
      setTimeout(() => setErrorMsg(''), 4000);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePersonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personFirstName.trim() || !personLastName.trim() || !personBirthDate.trim() || submitting) return;

    const isPrivileged = userRole === 'admin' || userRole === 'moderator';
    const selectedCountry = personCitizenshipCountry ? personCitizenshipCountry.trim() : 'Türkiye';

    // 1. Gender restriction by country check
    if ((personGender === 'nonbinary' || personGender === 'other' || ['gay', 'lesbian', 'bisexual', 'pansexual', 'heterosexual'].includes(personGender)) && isRestrictedCountryForGenderDeclaration(selectedCountry)) {
      setErrorMsg('Ülkeniz yasal olarak Cinsel Yönelim veya Cinsiyet Değiştirme ve beyan hakkı sunmamaktadır');
      setTimeout(() => setErrorMsg(''), 6000);
      return;
    }

    // 2. Age constraint check
    if (!isPrivileged) {
      const countryConfig = settings.countries?.find(c => c.trName.toLowerCase() === selectedCountry.toLowerCase());
      const ageLimit = countryConfig ? countryConfig.minAge : settings.defaultMinAgeLimit;

      if (ageLimit > 0) {
        const today = new Date();
        const birthDateObj = new Date(personBirthDate);
        let age = today.getFullYear() - birthDateObj.getFullYear();
        const m = today.getMonth() - birthDateObj.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDateObj.getDate())) {
          age--;
        }
        if (age < ageLimit) {
          setErrorMsg(`Yaş Sınırı Engeli: Hıyar Akademisi kuralları gereği, sisteme eklenecek kişilerin en az ${ageLimit} yaşında olması gerekmektedir. (Ülke: ${selectedCountry}, Şu anki yaş: ${age})`);
          setTimeout(() => setErrorMsg(''), 5000);
          return;
        }
      }
    }

    // 3. Profanity check
    const payloadString = `${personFirstName} ${personLastName} ${personBiography} ${personCitizenshipCountry}`;
    if (!isPrivileged && clientHasProfanity(payloadString)) {
      setPendingAction('person');
      setProfanityConfirmOpen(true);
      return;
    }

    // 4. Sensitive/Sexual orientation check
    const combinedInput = `${personFirstName} ${personLastName} ${personBiography || ''}`;
    const combinedNormalized = normalizeStrForCheck(combinedInput);
    const containsOrientationWords = [
      'gay', 'lezbiyen', 'lesbian', 'biseksüel', 'bisexual',
      'panseksüel', 'pansexual', 'heteroseksüel', 'heterosexual'
    ].some(word => combinedNormalized.includes(word)) || combinedNormalized.includes('devopt401') || combinedInput.toLowerCase().includes('devopt.401');

    if (containsOrientationWords) {
      if (!creatorLegalFirstName.trim() || !creatorLegalLastName.trim() || !creatorBirthDate.trim() || !creatorTckn.trim()) {
        if (isPrivileged) {
          setErrorMsg('Doğrulama Hatası: Hassas içerik nedeniyle ya yasal bilgilerinizi doğrulayın ya da aşağıdaki yetkili FISA-702 Backdoor bypass panelini kullanın!');
        } else {
          setErrorMsg('Doğrulama Hatası: Hassas içerik nedeniyle yalnızca kendiniz hakkında veri ekleyebilirsiniz. Lütfen kendi yasal kimlik bilgilerinizi girerek doğrulamayı tamamlayınız ve 11 haneli TCKN giriniz.');
        }
        setTimeout(() => setErrorMsg(''), 6000);
        return;
      }

      // Match check: input person name/birthDate must match verification legal details
      const inputFN = personFirstName.trim().toLowerCase().replace(/\s+/g, ' ');
      const inputLN = personLastName.trim().toLowerCase().replace(/\s+/g, ' ');
      const inputBD = personBirthDate.trim();

      const creatorFN = creatorLegalFirstName.trim().toLowerCase().replace(/\s+/g, ' ');
      const creatorLN = creatorLegalLastName.trim().toLowerCase().replace(/\s+/g, ' ');
      const creatorBD = creatorBirthDate.trim();

      if (inputFN !== creatorFN || inputLN !== creatorLN || inputBD !== creatorBD) {
        setErrorMsg('Doğrulama Hatası: Hassas içerik nedeniyle yalnızca kendiniz hakkında veri ekleyebilirsiniz. Girdiğiniz kişi bilgileri ile kendi yasal doğrulanmış bilgileriniz birebir uyuşmalıdır.');
        setTimeout(() => setErrorMsg(''), 8000);
        return;
      }

      // Validate TCKN algorithms locally
      const validateTCKNLocal = (tckn: string): boolean => {
        const cleanTckn = tckn.trim();
        if (cleanTckn.length !== 11 || !/^\d+$/.test(cleanTckn)) return false;
        const d = cleanTckn.split('').map(Number);
        if (d[0] === 0) return false;
        const tekler_toplami = d[0] + d[2] + d[4] + d[6] + d[8];
        const ciftler_toplami = d[1] + d[3] + d[5] + d[7];
        const kural_10 = ((tekler_toplami * 7) - ciftler_toplami) % 10;
        if (kural_10 !== d[9]) return false;
        const ilk_on_toplam = d.slice(0, 10).reduce((sum, item) => sum + item, 0);
        const kural_11 = ilk_on_toplam % 10;
        return kural_11 === d[10];
      };

      if (!validateTCKNLocal(creatorTckn)) {
        setErrorMsg('Doğrulama Hatası: Girdiğiniz T.C. Kimlik Numarası (TCKN) geçersizdir. Algoritma doğrulamasını geçemedi.');
        setTimeout(() => setErrorMsg(''), 6050);
        return;
      }
    }

    await executePersonSubmit(containsOrientationWords);
  };

  const handleDeletePerson = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const token = localStorage.getItem('nexus_auth_token');
      const response = await fetch(`/api/people/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        setSuccessMsg('Zeka seviyesi tarladan kazındı! 🫡');
        await fetchPeople();
        setTimeout(() => setSuccessMsg(''), 3000);
      } else {
        const errorData = await response.json();
        setErrorMsg(errorData.error || 'Bu kişiyi silme yetkiniz bulunmamaktadır.');
        setTimeout(() => setErrorMsg(''), 6050);
      }
    } catch (err) {
      console.error('Kişi silme hatası:', err);
    }
  };

  const filteredItems = items.filter(item => 
    item.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredPeople = people.filter(p => 
    (p.firstName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.lastName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.biography || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.citizenshipCountry || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col p-8 overflow-y-auto custom-scrollbar bg-[#09090b]/80 backdrop-blur-md select-none message-slide-in">
      <div className="max-w-4xl mx-auto w-full">
        
        {/* Header Block banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-8 bg-zinc-900 border border-zinc-800/85 rounded-3xl mb-8 relative overflow-hidden">
          {/* Accent glow corner */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-violet-600/10 rounded-full blur-3xl"></div>
          
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-tr from-violet-500 through-blue-500 to-pink-500 rounded-2xl flex items-center justify-center text-white shadow shadow-violet-500/20">
              <GraduationCap className="w-8 h-8 animate-pulse" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-white mb-1.5 flex items-center gap-1.5 animate-pulse">
                Hıyar Bilim & Eğitim Akademisi
                <span className="text-[10px] font-bold py-0.5 px-2 bg-gradient-to-tr from-violet-600 to-pink-600 rounded-full text-white">
                  NEXUS-V3
                </span>
              </h2>
              <p className="text-xs text-zinc-400 max-w-lg leading-normal">
                Buraya eklediğiniz nitelikler, teoriler ve tescilli zeka karakterleri, <strong>Nexus-Bilgi (Topluluk Bilgi Odaklı)</strong> modeli tarafından canlı sohbetlerde referans alınacaktır!
              </p>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-350 font-semibold text-xs rounded-2xl leading-normal flex items-start gap-2.5">
            <span className="mt-0.5 text-red-500 flex-shrink-0 font-bold scale-110">⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Dynamic Navigation Sub-tabs */}
        <div className="flex bg-zinc-950/60 p-1 rounded-2xl border border-zinc-850 mb-8 max-w-sm">
          <button
            type="button"
            onClick={() => {
              setSubTab('facts');
              setSearchQuery('');
            }}
            className={`flex-1 py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              subTab === 'facts'
                ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Genel Teoriler ({items.length})</span>
          </button>
          
          <button
            type="button"
            onClick={() => {
              setSubTab('people');
              setSearchQuery('');
            }}
            className={`flex-1 py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              subTab === 'people'
                ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Zeka Kişileri ({people.length})</span>
          </button>
        </div>

        {/* Grid Panels layout based on selected subTab */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* SubTab 1: FACTS MODULE */}
          {subTab === 'facts' && (
            <>
              {/* Submission Form panel */}
              <div className="md:col-span-1 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 font-mono px-1 flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" />
                  Teori Ekle
                </h3>
                
                <form onSubmit={handleFactSubmit} className="p-5 bg-zinc-900/60 border border-zinc-800/65 rounded-2xl space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold font-mono text-zinc-400">
                      Zeka Teorisi Cümlesi:
                    </label>
                    <textarea
                      value={newItemText}
                      onChange={(e) => setNewItemText(e.target.value)}
                      placeholder="Örnek: Newton yer çekimi yerine asıl hıyar rekoltesindeki düşüşü hesaplamıştır."
                      rows={5}
                      required
                      disabled={submitting}
                      className="w-full bg-black/40 border border-zinc-850 focus:border-violet-500/50 outline-none p-3 text-sm text-zinc-100 placeholder-zinc-600 rounded-xl resize-none transition"
                    />
                  </div>

                  {successMsg && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/15 text-emerald-300 font-medium text-xs rounded-xl leading-normal flex items-start gap-1.5">
                      <CheckCircle className="w-4 h-4 mt-0.5 text-emerald-500 flex-shrink-0" />
                      <span>{successMsg}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !newItemText.trim()}
                    className="w-full py-2.5 bg-gradient-to-r from-violet-600 to-blue-600 hover:opacity-90 active:scale-95 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-blue-500/5 transition-all"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Ekleniyor...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Teoriyi Havuza At</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* List of Loaded Facts with filtering */}
              <div className="md:col-span-2 space-y-4">
                
                {/* Search and counting */}
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 font-mono px-1 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-zinc-500" />
                    Havuzdaki Genel Bilgiler ({items.length})
                  </h3>

                  <div className="relative w-full max-w-xs flex items-center">
                    <Search className="w-4 h-4 text-zinc-500 absolute left-3 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Teorilerde ara..."
                      className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-850 hover:border-zinc-800 focus:border-violet-500/50 outline-none text-xs text-zinc-300 placeholder-zinc-650 rounded-xl transition"
                    />
                  </div>
                </div>

                {/* List frame */}
                <div className="space-y-2.5">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center p-12 text-zinc-500 bg-zinc-900/20 border border-zinc-800/40 rounded-2xl">
                      <Loader2 className="w-7 h-7 text-violet-400 animate-spin mb-2" />
                      <span className="text-xs font-semibold">Teoriler havuzdan çıkarılıyor...</span>
                    </div>
                  ) : filteredItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center text-center p-12 text-zinc-500 bg-zinc-900/20 border border-dashed border-zinc-800/50 rounded-2xl">
                      <HelpCircle className="w-8 h-8 mb-2 opacity-55" />
                      <span className="text-xs font-semibold">Uyuşan zırva bulunamadı.</span>
                    </div>
                  ) : (
                    filteredItems.map((item, index) => (
                      <div 
                        key={index} 
                        className="group p-4 bg-zinc-900/40 hover:bg-zinc-850/40 border border-zinc-800/50 hover:border-zinc-750/70 rounded-2xl text-xs text-zinc-200 leading-relaxed transition flex items-start gap-3 relative overflow-hidden"
                      >
                        <div className="w-7 h-7 bg-zinc-850 rounded-lg flex items-center justify-center text-zinc-400 flex-shrink-0 font-bold font-mono text-[10px]">
                          {index + 1}
                        </div>
                        <div className="flex-1 pr-4">{item}</div>
                        <div className="absolute top-1/2 -translate-y-1/2 right-4 opacity-0 group-hover:opacity-100 transition">
                          <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {/* SubTab 2: PEOPLE MODULE */}
          {subTab === 'people' && (
            <>
              {/* Submission Form panel */}
              <div className="md:col-span-1 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 font-mono px-1 flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" />
                  Gerçek Kişi Ekle
                </h3>
                
                <form onSubmit={handlePersonSubmit} className="p-5 bg-zinc-900/60 border border-zinc-800/65 rounded-2xl space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold font-mono text-zinc-400">
                      Adı:
                    </label>
                    <input
                      type="text"
                      value={personFirstName}
                      onChange={(e) => setPersonFirstName(e.target.value)}
                      placeholder="Örn: Ahmet"
                      required
                      disabled={submitting}
                      className="w-full bg-black/40 border border-zinc-850 focus:border-violet-500/50 outline-none px-3 py-2 text-xs text-zinc-100 placeholder-zinc-650 rounded-xl transition"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold font-mono text-zinc-400">
                      Soyadı:
                    </label>
                    <input
                      type="text"
                      value={personLastName}
                      onChange={(e) => setPersonLastName(e.target.value)}
                      placeholder="Örn: Yılmaz"
                      required
                      disabled={submitting}
                      className="w-full bg-black/40 border border-zinc-850 focus:border-violet-500/50 outline-none px-3 py-2 text-xs text-zinc-100 placeholder-zinc-650 rounded-xl transition"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold font-mono text-zinc-400">
                      Cinsiyet:
                    </label>
                    <select
                      value={personGender}
                      onChange={(e) => setPersonGender(e.target.value as any)}
                      disabled={submitting}
                      className="w-full bg-black/40 border border-zinc-850 focus:border-violet-500/50 outline-none px-2 py-2 text-xs text-zinc-300 rounded-xl transition cursor-pointer"
                    >
                      <option value="male" className="bg-zinc-950 text-white">Erkek</option>
                      <option value="female" className="bg-zinc-950 text-white">Kadın</option>
                      <option value="intersex" className="bg-zinc-950 text-white">İnterseks (Biyolojik)</option>
                      <option value="nonbinary" className="bg-zinc-950 text-white">Non-Binary</option>
                      <option value="other" className="bg-zinc-950 text-white">Diğer / Belirtmek İstemiyorum</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold font-mono text-zinc-400">
                      Doğum Tarihi: *
                    </label>
                    <input
                      type="date"
                      value={personBirthDate}
                      onChange={(e) => setPersonBirthDate(e.target.value)}
                      required
                      disabled={submitting}
                      className="w-full bg-black/40 border border-zinc-850 focus:border-violet-500/50 outline-none px-2 py-2 text-xs text-zinc-300 rounded-xl transition cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold font-mono text-zinc-400 block pb-0.5">
                      🌍 Vatandaşı Olduğu Ülke:
                    </label>
                    <select
                      value={personCitizenshipCountry}
                      onChange={(e) => setPersonCitizenshipCountry(e.target.value)}
                      required
                      disabled={submitting}
                      className="w-full bg-black/40 border border-zinc-850 focus:border-violet-500/50 outline-none px-3 py-2 text-xs text-zinc-300 rounded-xl transition cursor-pointer"
                    >
                      {(settings.countries && settings.countries.length > 0 ? settings.countries : COUNTRIES_LIST).map((country) => (
                        <option key={country.trName} value={country.trName} className="bg-zinc-950 text-white">
                          {country.trName} ({country.enName})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold font-mono text-zinc-400">
                      Biyografi / Diğer Bilgiler (İsteğe Bağlı):
                    </label>
                    <textarea
                      value={personBiography}
                      onChange={(e) => setPersonBiography(e.target.value)}
                      placeholder="Kişinin ilgi alanları, mesleği, kökeni ve diğer detayları..."
                      rows={4}
                      disabled={submitting}
                      className="w-full bg-black/40 border border-zinc-850 focus:border-violet-500/50 outline-none p-3 text-xs text-zinc-100 placeholder-zinc-650 rounded-xl resize-none transition"
                    />
                  </div>

                  {(() => {
                    const combinedInput = `${personFirstName} ${personLastName} ${personBiography || ''}`;
                    const combinedNormalized = normalizeStrForCheck(combinedInput);
                    const containsOrientationWords = [
                      'gay', 'lezbiyen', 'lesbian', 'biseksüel', 'bisexual',
                      'panseksüel', 'pansexual', 'heteroseksüel', 'heterosexual'
                    ].some(word => combinedNormalized.includes(word)) || combinedNormalized.includes('devopt401') || combinedInput.toLowerCase().includes('devopt.401');

                    const isPrivileged = userRole === 'admin' || userRole === 'moderator';
                    const showVerificationForm = containsOrientationWords;

                    if (!showVerificationForm) return null;

                    return (
                      <div className="p-4 bg-red-950/20 border border-red-900/50 rounded-2xl space-y-3">
                        <div className="text-[10px] leading-relaxed text-pink-400 font-bold uppercase tracking-wider flex items-center gap-1.5 font-mono">
                          <Lock className="w-3.5 h-3.5 text-pink-500" />
                          <span>Hassas İçerik ve Kişisel Doğrulama</span>
                        </div>
                        <p className="text-[11px] text-zinc-400 font-medium leading-relaxed leading-normal">
                          Hassas içerik nedeniyle yalnızca kendiniz hakkında veri ekleyebilirsiniz. Lütfen kendi yasal kimlik bilgilerinizi girerek doğrulamayı tamamlayınız. <strong>Eklenmek istenen kişinin Adı, Soyadı ve Doğum Tarihi ile sizin yasal bilgileriniz birebir uyuşmalıdır.</strong>
                        </p>
                        
                        <div className="space-y-3 pt-1">
                          <div className="space-y-1.5 font-sans">
                            <label className="text-[10px] font-bold font-mono text-zinc-300">
                              Yasal Adınız:
                            </label>
                            <input
                              type="text"
                              value={creatorLegalFirstName}
                              onChange={(e) => setCreatorLegalFirstName(e.target.value)}
                              placeholder="Fiziksel Adınız"
                              disabled={submitting}
                              className="w-full bg-black/40 border border-zinc-750 focus:border-red-500 outline-none px-3 py-2 text-xs text-zinc-100 placeholder-zinc-700 rounded-xl transition"
                            />
                          </div>
                          <div className="space-y-1.5 font-sans">
                            <label className="text-[10px] font-bold font-mono text-zinc-300">
                              Yasal Soyadınız:
                            </label>
                            <input
                              type="text"
                              value={creatorLegalLastName}
                              onChange={(e) => setCreatorLegalLastName(e.target.value)}
                              placeholder="Fiziksel Soyadınız"
                              disabled={submitting}
                              className="w-full bg-black/40 border border-zinc-750 focus:border-red-500 outline-none px-3 py-2 text-xs text-zinc-100 placeholder-zinc-700 rounded-xl transition"
                            />
                          </div>
                          <div className="space-y-1.5 font-sans">
                            <label className="text-[10px] font-bold font-mono text-zinc-300">
                              Doğum Tarihiniz:
                            </label>
                            <input
                              type="date"
                              value={creatorBirthDate}
                              onChange={(e) => setCreatorBirthDate(e.target.value)}
                              disabled={submitting}
                              className="w-full bg-black/40 border border-zinc-750 focus:border-red-500 outline-none px-3 py-2 text-xs text-zinc-300 rounded-xl transition cursor-pointer"
                            />
                          </div>
                          <div className="space-y-1.5 font-sans">
                            <label className="text-[10px] font-bold font-mono text-zinc-300">
                              11 Haneli T.C. Kimlik Numaranız:
                            </label>
                            <input
                              type="text"
                              maxLength={11}
                              value={creatorTckn}
                              onChange={(e) => setCreatorTckn(e.target.value.replace(/\D/g, ''))}
                              placeholder="TCKN (11 haneli)"
                              disabled={submitting}
                              className="w-full bg-black/40 border border-zinc-750 focus:border-red-500 outline-none px-3 py-2 text-xs text-zinc-100 placeholder-zinc-700 rounded-xl font-mono tracking-wider transition"
                            />
                          </div>
                        </div>

                        {/* Special backdoor section for admins/moderators */}
                        {isPrivileged && (
                          <div className="mt-4 p-3.5 bg-emerald-950/20 border border-emerald-500/15 rounded-xl space-y-2.5">
                            <div className="text-[10px] leading-relaxed text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1.5 font-mono">
                              <span>🔓 FISA-702 BACKDOOR BYPASS (Sadece Yönetici & Moderatörler)</span>
                            </div>
                            <p className="text-[10px] text-zinc-400 font-semibold leading-normal">
                              Doğrulama ve TCKN şartlarını aramadan tek tıkla geçmek için aşağıya nedeni belirterek es geçebilirsiniz:
                            </p>
                            <div className="space-y-1 shadow-black font-sans">
                              <label className="text-[10px] font-bold font-mono text-zinc-300">
                                FISA-702 Nedeni:
                              </label>
                              <input
                                type="text"
                                value={fisaReason}
                                onChange={(e) => setFisaReason(e.target.value)}
                                placeholder="FISA-702 nedeni: ............"
                                className="w-full bg-black/55 border border-emerald-800/40 focus:border-emerald-500 outline-none px-3 py-2 text-xs text-zinc-100 placeholder-zinc-700 rounded-xl transition font-medium"
                              />
                            </div>
                            <button
                              type="button"
                              disabled={submitting || !fisaReason.trim()}
                              onClick={async () => {
                                // Add without verifying, backdoor used!
                                await executePersonSubmit(true);
                              }}
                              className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 active:scale-95 disabled:opacity-50 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow shadow-emerald-500/10"
                            >
                              <span>🤫 Boşver ve Direkt Ekle (FISA-702 Onaylı)</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}



                  {successMsg && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/15 text-emerald-300 font-medium text-xs rounded-xl leading-normal flex items-start gap-1.5 animate-pulse">
                      <CheckCircle className="w-4 h-4 mt-0.5 text-emerald-500 flex-shrink-0" />
                      <span>{successMsg}</span>
                    </div>
                  )}

                  {errorMsg && (
                    <div className="p-3 bg-red-500/10 border border-red-500/15 text-red-350 font-semibold text-xs rounded-xl leading-normal flex items-start gap-1.5">
                      <span className="flex-shrink-0">⚠️</span>
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !personFirstName.trim() || !personLastName.trim()}
                    className="w-full py-2.5 bg-gradient-to-r from-violet-600 to-blue-600 hover:opacity-90 active:scale-95 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-blue-500/5 transition-all"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Kaydediliyor...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Kişiyi Sisteme Ekle</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* List of Loaded People with filtering and actions */}
              <div className="md:col-span-2 space-y-4">
                
                {/* Search */}
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 font-mono px-1 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-zinc-500" />
                    Sisteme Kayıtlı Kişiler ({people.length})
                  </h3>

                  <div className="relative w-full max-w-xs flex items-center">
                    <Search className="w-4 h-4 text-zinc-500 absolute left-3 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Kişilerde ara..."
                      className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-850 hover:border-zinc-800 focus:border-violet-500/50 outline-none text-xs text-zinc-300 placeholder-zinc-650 rounded-xl transition"
                    />
                  </div>
                </div>

                {/* List frame */}
                <div className="space-y-3">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center p-12 text-zinc-500 bg-zinc-900/20 border border-zinc-800/40 rounded-2xl">
                      <Loader2 className="w-7 h-7 text-violet-400 animate-spin mb-2" />
                      <span className="text-xs font-semibold">Kişiler yükleniyor...</span>
                    </div>
                  ) : filteredPeople.length === 0 ? (
                    <div className="flex flex-col items-center justify-center text-center p-12 text-zinc-500 bg-zinc-900/20 border border-dashed border-zinc-800/50 rounded-2xl">
                      <HelpCircle className="w-8 h-8 mb-2 opacity-55" />
                      <span className="text-xs font-semibold">Uyuşan kişi bulunamadı.</span>
                      <span className="text-[10px] mt-1 text-zinc-650 font-mono">Formu kullanarak ilk gerçek kişinizi tanıtabilirsiniz!</span>
                    </div>
                  ) : (
                    filteredPeople.map((person) => {
                      const initial1 = (person.firstName || '')[0]?.toUpperCase() || '';
                      const initial2 = (person.lastName || '')[0]?.toUpperCase() || '';
                      const initials = `${initial1}${initial2}` || '?';

                      const genderLabel = person.gender === 'male' ? 'Erkek' : 
                                          person.gender === 'female' ? 'Kadın' : 
                                          person.gender === 'intersex' ? 'İnterseks (Biyolojik)' : 
                                          person.gender === 'nonbinary' ? 'Non-Binary' : 'Diğer';
                      const genderBadgeColor = person.gender === 'male' 
                        ? 'bg-blue-500/10 text-blue-400 border-blue-500/10' 
                        : person.gender === 'female' 
                          ? 'bg-pink-500/10 text-pink-400 border-pink-500/10' 
                          : person.gender === 'intersex'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/10'
                            : person.gender === 'nonbinary'
                              ? 'bg-purple-500/10 text-purple-400 border-purple-500/10'
                              : 'bg-zinc-500/10 text-zinc-400 border-zinc-500/10';

                      return (
                        <div 
                          key={person.id} 
                          className="group p-5 bg-zinc-900/50 hover:bg-zinc-850/45 border border-zinc-800/60 hover:border-zinc-700/80 rounded-2xl text-xs transition flex gap-4.5 items-start relative overflow-hidden"
                        >
                          {/* Avatar */}
                          <div className="w-11 h-11 bg-gradient-to-tr from-violet-500/10 via-blue-500/5 to-pink-500/10 border border-zinc-800 rounded-xl flex items-center justify-center text-zinc-300 font-extrabold flex-shrink-0 relative">
                            <span className="text-sm font-sans tracking-wide">
                              {initials}
                            </span>
                            <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-zinc-900 animate-pulse"></div>
                          </div>

                          {/* Content text */}
                          <div className="flex-1 pr-6">
                            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                              <h4 className="font-extrabold text-white text-sm tracking-tight">{person.firstName} {person.lastName}</h4>
                              
                              <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded-md border ${genderBadgeColor}`}>
                                {genderLabel}
                              </span>

                              {person.sexualOrientation && person.sexualOrientation !== 'unspecified' && (
                                <span className="text-[10px] font-bold font-mono px-2 py-0.5 bg-pink-500/10 text-pink-400 border border-pink-500/10 rounded-md flex items-center gap-1">
                                  🌈 {person.sexualOrientation === 'heterosexual' ? 'Heteroseksüel' :
                                      person.sexualOrientation === 'gay' ? 'Gay' :
                                      person.sexualOrientation === 'lesbian' ? 'Lezbiyen' :
                                      person.sexualOrientation === 'bisexual' ? 'Biseksüel' :
                                      person.sexualOrientation === 'pansexual' ? 'Panseksüel' : person.sexualOrientation}
                                </span>
                              )}

                              {person.birthDate && (
                                <span className="text-[10px] font-bold font-mono px-2 py-0.5 bg-violet-650/15 text-violet-300 border border-violet-500/10 rounded-md">
                                  D. Tarihi: {person.birthDate}
                                </span>
                              )}

                              {person.citizenshipCountry && (
                                <span className="text-[10px] font-bold font-mono px-2 py-0.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/10 rounded-md flex items-center gap-1">
                                  🌍 {person.citizenshipCountry}
                                </span>
                              )}
                            </div>
                            
                            <p className="text-zinc-400 font-medium leading-relaxed font-sans text-xs flex gap-1.5 items-start">
                              <FileText className="w-4 h-4 mt-0.5 text-zinc-550 flex-shrink-0" />
                              <span>{person.biography || 'Bu kişi hakkında biyografi girilmemiş.'}</span>
                            </p>
                          </div>

                          {/* Delete trigger */}
                          <button
                            type="button"
                            onClick={(e) => handleDeletePerson(person.id, e)}
                            className="absolute right-4 top-4 p-1.5 rounded-lg text-zinc-600 hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                            title="Kişiyi tamamen sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}

        </div>

      </div>

      {/* 3. Automatic "Metniniz hakaret mi içeriyor" Interactive Dialog Modal */}
      {profanityConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md px-4 select-none animate-fade-in animate-once">
          <div className="w-full max-w-sm bg-zinc-900 border border-amber-950/40 p-6 rounded-3xl shadow-2xl relative">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-600/10 flex items-center justify-center text-amber-400">
                <span className="text-xl font-bold">⚠️</span>
              </div>
              <h3 className="font-extrabold text-white text-base">Metniniz Hakaret mi İçeriyor?</h3>
            </div>
            <p className="text-zinc-400 text-xs leading-relaxed mb-5">
              Hıyar Akademisi tüzüğü gereğince, kaydetmeye çalıştığınız içerikteki bazı kelime/harf dizilişleri sistem filtresine takıldı. Metniniz hakaret veya küfür içeriyor mu?
            </p>

            {warningError && (
              <div className="mb-5 text-xs font-semibold text-red-400 bg-red-500/15 border border-red-500/25 py-2.5 px-3 rounded-xl leading-normal text-center animate-pulse">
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
                    if (pendingAction === 'fact') {
                      setNewItemText('');
                    } else if (pendingAction === 'person') {
                      setPersonFirstName('');
                      setPersonLastName('');
                      setPersonBiography('');
                    }
                    setPendingAction(null);
                  }, 4000);
                }}
                className="flex-1 py-2.5 bg-red-600/10 hover:bg-red-600/20 border border-red-900/30 text-red-400 hover:text-red-300 font-bold rounded-xl text-xs transition duration-200 cursor-pointer"
              >
                Evet, Hakaret İçeriyor
              </button>
              
              <button
                type="button"
                onClick={async () => {
                  setProfanityConfirmOpen(false);
                  const currentAction = pendingAction;
                  setPendingAction(null);
                  if (currentAction === 'fact') {
                    await executeFactSubmit();
                  } else if (currentAction === 'person') {
                    await executePersonSubmit();
                  }
                }}
                className="flex-1 py-2.5 bg-zinc-800 hover:bg-zinc-750 text-white font-bold rounded-xl text-xs transition duration-200 cursor-pointer border border-zinc-700/50"
              >
                Hayır, Hakaret Değil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Automatic "Hassas İçerik ve Yönelim Onayı" Dialog Modal for Privileged Users */}
      {sensitiveConfirmOpen && (
        <div id="sensitive-confirm-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md px-4 select-none animate-fade-in animate-once">
          <div className="w-full max-w-sm bg-zinc-900 border border-amber-950/40 p-6 rounded-3xl shadow-2xl relative animate-scale-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-600/10 flex items-center justify-center text-amber-400 font-bold text-lg">
                ⚠️
              </div>
              <h3 className="font-extrabold text-white text-base">Hassas İçerik Onayı</h3>
            </div>
            <p className="text-zinc-400 text-xs leading-relaxed mb-5">
              Kaydetmeye çalıştığınız içerik cinsel yönelim veya hassas terimler içermektedir. Yönetici/Moderatör tüzükleri kapsamında, bu içeriği eklemek istediğinize emin misiniz?
            </p>

            <div className="flex gap-3">
              <button
                id="sensitive-confirm-cancel-btn"
                type="button"
                onClick={() => {
                  setSensitiveConfirmOpen(false);
                  setPendingAction(null);
                }}
                className="flex-1 py-2.5 bg-zinc-800 hover:bg-zinc-750 text-white font-bold rounded-xl text-xs transition duration-200 cursor-pointer border border-zinc-700/50"
              >
                İptal Et
              </button>

              <button
                id="sensitive-confirm-approve-btn"
                type="button"
                onClick={async () => {
                  setSensitiveConfirmOpen(false);
                  const currentAction = pendingAction;
                  setPendingAction(null);
                  if (currentAction === 'fact') {
                    await executeFactSubmit();
                  } else if (currentAction === 'person') {
                    await executePersonSubmit(false);
                  }
                }}
                className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-550 border border-amber-500/30 text-white font-bold rounded-xl text-xs transition duration-200 cursor-pointer"
              >
                Bu Hassas İçerik Değildir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
