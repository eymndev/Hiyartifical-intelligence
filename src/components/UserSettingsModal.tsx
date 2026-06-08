import React, { useState, useEffect } from 'react';
import { X, User, Globe, Calendar, Save, Loader2, ShieldCheck, UserPlus, Lock } from 'lucide-react';
import { COUNTRIES_LIST, isRestrictedCountryForGenderDeclaration } from '../utils/countries';

interface UserSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  loggedInUser: string;
  onUpdate?: () => void;
}

export default function UserSettingsModal({ isOpen, onClose, loggedInUser, onUpdate }: UserSettingsModalProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // User Profile fields from backend
  const [citizenshipCountry, setCitizenshipCountry] = useState('Türkiye');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other' | 'intersex' | 'nonbinary'>('male');
  const [password, setPassword] = useState('');
  const [countriesList, setCountriesList] = useState<any[]>([]);

  useEffect(() => {
    if (isOpen) {
      fetchUserProfile();
      fetchCountries();
    }
  }, [isOpen]);

  const fetchCountries = async () => {
    try {
      const response = await fetch('/api/settings');
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.settings && data.settings.countries) {
          setCountriesList(data.settings.countries);
          return;
        }
      }
    } catch (err) {
      console.error('Ayarlar yüklenemedi:', err);
    }
    // Fallback to static client list
    setCountriesList(COUNTRIES_LIST);
  };

  const fetchUserProfile = async () => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const token = localStorage.getItem('nexus_auth_token');
      const response = await fetch('/api/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          if (data.citizenshipCountry) setCitizenshipCountry(data.citizenshipCountry);
          if (data.birthDate) setBirthDate(data.birthDate);
          if (data.gender) setGender(data.gender);
        }
      } else {
        const data = await response.json();
        setErrorMsg(data.error || 'Profil bilgileri yüklenemedi.');
      }
    } catch (err: any) {
      console.error('Profil yükleme hatası:', err);
      setErrorMsg('Sunucuya bağlanılamadı.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');

    if (!birthDate.trim()) {
      setErrorMsg('Doğum tarihi zorunludur.');
      setSaving(false);
      return;
    }

    // Gender restriction by country check
    if ((gender === 'nonbinary' || gender === 'other') && isRestrictedCountryForGenderDeclaration(citizenshipCountry)) {
      setErrorMsg('Ülkeniz yasal olarak Cinsel Yönelim veya Cinsiyet Değiştirme ve beyan hakkı sunmamaktadır');
      setSaving(false);
      return;
    }

    try {
      const token = localStorage.getItem('nexus_auth_token');
      const response = await fetch('/api/me/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          gender, 
          birthDate: birthDate.trim(), 
          citizenshipCountry: citizenshipCountry.trim(),
          password: password.trim() || undefined
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setSuccessMsg('Profil bilgileriniz başarıyla güncellendi! 🥒✨');
        setPassword('');
        if (onUpdate) {
          onUpdate();
        }
        // Clear success message after a short delay
        setTimeout(() => {
          setSuccessMsg('');
        }, 3000);
      } else {
        setErrorMsg(data.error || 'Güncelleme yapılırken bir hata oluştu.');
      }
    } catch (err: any) {
      console.error('Profil güncelleme hatası:', err);
      setErrorMsg('Sunucu bağlantısı kurulamadı.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-md bg-zinc-950 border border-zinc-805/90 rounded-2xl p-6 shadow-2xl relative select-none">
        
        {/* Header decoration */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-violet-500 via-blue-500 to-pink-500 rounded-t-2xl"></div>

        {/* Modal Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-violet-500/10 border border-violet-500/20 text-violet-400 rounded-xl">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">Kullanıcı Profil Ayarları</h3>
              <p className="text-[10px] text-zinc-500 font-mono">Hıyar Akademi Üyelik Tescili</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition"
            title="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2">
            <Loader2 className="w-8 h-8 text-violet-550 animate-spin" />
            <span className="text-xs text-zinc-400 font-mono">Üye verileri tescil merkezinden alınıyor...</span>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            
            {/* Input Account Username (Locked) */}
            <div>
              <label className="block text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 px-0.5">
                Kullanıcı Adı
              </label>
              <div className="flex items-center gap-2 px-4 py-2.5 bg-zinc-900/50 border border-zinc-800/80 rounded-xl text-xs text-zinc-400 font-semibold font-mono">
                <User className="w-3.5 h-3.5 text-zinc-500" />
                <span>{loggedInUser}</span>
                <span className="ml-auto text-[9px] bg-zinc-800/80 text-zinc-500 px-2 py-0.5 rounded-md">Değiştirilemez</span>
              </div>
            </div>

            {/* Vatandaşlık Ülkesi & Doğum Tarihi (Editable input fields) */}
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5 px-0.5 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-blue-400" />
                  <span>Kayıtlı Ülke *</span>
                </label>
                <select
                  value={citizenshipCountry}
                  onChange={(e) => setCitizenshipCountry(e.target.value)}
                  disabled={saving}
                  required
                  className="w-full px-3 py-2.5 bg-black/40 border border-zinc-800 hover:border-zinc-700/85 focus:border-violet-500/50 rounded-xl text-xs text-zinc-200 outline-none transition cursor-pointer"
                >
                  {(countriesList.length > 0 ? countriesList : COUNTRIES_LIST).map((country) => (
                    <option key={country.trName} value={country.trName} className="bg-zinc-950 text-white">
                      {country.trName} ({country.enName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5 px-0.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-violet-400" />
                  <span>Doğum Tarihi *</span>
                </label>
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  disabled={saving}
                  required
                  className="w-full px-3 py-2.5 bg-black/40 border border-zinc-800 hover:border-zinc-700 focus:border-violet-500/50 rounded-xl text-xs text-zinc-200 outline-none transition"
                />
              </div>
            </div>

            {/* Editable Şifre Field */}
            <div>
              <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5 px-0.5 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-pink-400" />
                <span>Yeni Şifre</span>
                <span className="text-zinc-500 text-[10px] font-normal font-sans lowercase">(değiştirmek istemiyorsanız boş bırakın)</span>
              </label>
              <input
                type="password"
                placeholder="Yeni şifrenizi girin..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={saving}
                className="w-full px-3 py-2.5 bg-black/40 border border-zinc-800 hover:border-zinc-700 focus:border-violet-500/50 rounded-xl text-xs text-zinc-200 outline-none transition"
              />
            </div>

            {/* Editable Cinsiyet (Gender) field */}
            <div>
              <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5 px-0.5 flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
                <span>Cinsiyet Seçimi *</span>
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as any)}
                disabled={saving}
                className="w-full px-3 py-2.5 bg-black/40 border border-zinc-800 hover:border-zinc-700 focus:border-violet-500/50 rounded-xl text-xs text-zinc-200 outline-none transition cursor-pointer"
              >
                <option value="male" className="bg-zinc-950 text-white">Erkek</option>
                <option value="female" className="bg-zinc-950 text-white">Kadın</option>
                <option value="intersex" className="bg-zinc-950 text-white">İnterseks (Biyolojik)</option>
                <option value="nonbinary" className="bg-zinc-950 text-white">Non-Binary</option>
                <option value="other" className="bg-zinc-950 text-white">Diğer / Belirtmek İstemiyorum</option>
              </select>
            </div>

            {/* Success / Error alerts */}
            {errorMsg && (
              <div className="text-xs text-red-400 text-center font-medium bg-red-500/10 border border-red-500/20 py-2.5 px-3 rounded-xl leading-relaxed whitespace-pre-line animate-pulse">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="text-xs text-emerald-400 text-center font-medium bg-emerald-500/10 border border-emerald-500/20 py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 animate-bounce" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="flex-1 py-2.5 border border-zinc-800 hover:border-zinc-750 hover:bg-white/5 text-zinc-300 hover:text-white rounded-xl text-xs font-semibold transition active:scale-98 cursor-pointer"
              >
                İptal Et
              </button>
              
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-violet-500/5 transition duration-200 active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Güncelleniyor...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Kaydet</span>
                  </>
                )}
              </button>
            </div>

          </form>
        )}
      </div>
    </div>
  );
}
