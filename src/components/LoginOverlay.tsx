/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ShieldAlert, Globe, Loader2, UserPlus, KeyRound, LogIn, Calendar } from 'lucide-react';
import { COUNTRIES_LIST, isRestrictedCountryForGenderDeclaration } from '../utils/countries';

interface LoginOverlayProps {
  onLoginSuccess: () => void;
}

export default function LoginOverlay({ onLoginSuccess }: LoginOverlayProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [citizenshipCountry, setCitizenshipCountry] = useState('Türkiye');
  const [registerGender, setRegisterGender] = useState<'male' | 'female' | 'other' | 'intersex' | 'nonbinary'>('male');
  const [countriesList, setCountriesList] = useState<any[]>([]);
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [funnyStatus, setFunnyStatus] = useState('');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const response = await fetch('/api/settings');
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.settings && data.settings.countries) {
            setCountriesList(data.settings.countries);
            if (data.settings.countries.length > 0) {
              const hasTurkey = data.settings.countries.some((c: any) => c.trName === 'Türkiye');
              setCitizenshipCountry(hasTurkey ? 'Türkiye' : data.settings.countries[0].trName);
            }
          }
        }
      } catch (err) {
        console.error('Ayarlar yüklenemedi:', err);
      }
    };
    loadSettings();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Lütfen tüm alanları doldurun!');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    
    // Funny loader simulation
    const statuses = [
      'Şifre kontrol ediliyor...',
      'Hıyar tarlasından onay alınıyor...',
      'Kumru kafesi açılıyor...',
      'Zeka seviyesi sıfırlanıyor...'
    ];

    let statusIndex = 0;
    setFunnyStatus(statuses[0]);
    const interval = setInterval(() => {
      statusIndex++;
      if (statusIndex < statuses.length) {
        setFunnyStatus(statuses[statusIndex]);
      }
    }, 400);

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await response.json();
      clearInterval(interval);

      if (response.ok && data.success) {
        localStorage.setItem('nexus_auth_token', data.token);
        onLoginSuccess();
      } else {
        setError(data.error || 'Giriş başarısız. Kullanıcı adı veya şifre yanlış!');
        setLoading(false);
      }
    } catch (err) {
      clearInterval(interval);
      setError('Sunucu bağlantısı kurulamadı. Lütfen tekrar deneyin.');
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim() || !confirmPassword.trim()) {
      setError('Lütfen tüm alanları doldurun!');
      return;
    }

    if (!citizenshipCountry) {
      setError('Lütfen tüzük gereği vatandaşı olduğunuz ülkeyi seçin!');
      return;
    }

    if (!birthDate) {
      setError('Lütfen doğum tarihinizi girin!');
      return;
    }

    if (username.trim().length < 3) {
      setError('Kullanıcı adı en az 3 karakter olmalıdır!');
      return;
    }

    if (password.length < 4) {
      setError('Şifre en az 4 karakter olmalıdır!');
      return;
    }

    if (password !== confirmPassword) {
      setError('Şifreler uyuşmuyor!');
      return;
    }

    if ((registerGender === 'nonbinary' || registerGender === 'other') && isRestrictedCountryForGenderDeclaration(citizenshipCountry)) {
      setError('Ülkeniz yasal olarak Cinsel Yönelim veya Cinsiyet Değiştirme ve beyan hakkı sunmamaktadır');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    const statuses = [
      'Uzay üssüyle koordinasyon kuruluyor...',
      'Sarıgül Efendi\'den onay isteniyor...',
      'Doblo bagajında profil alanı ayrılıyor...',
      'Zeka filtresi devre dışı bırakılıyor...',
      'Sınır ve tüzük yaşı kontrol ediliyor...',
      'Tohum ekiliyor ve hesap tescilleniyor...'
    ];

    let statusIndex = 0;
    setFunnyStatus(statuses[0]);
    const interval = setInterval(() => {
      statusIndex++;
      if (statusIndex < statuses.length) {
        setFunnyStatus(statuses[statusIndex]);
      }
    }, 400);

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          username: username.trim(), 
          password,
          birthDate,
          citizenshipCountry,
          gender: registerGender
        }),
      });

      const data = await response.json();
      clearInterval(interval);

      if (response.ok && data.success) {
        setSuccess('Hesabınız başarıyla oluşturuldu! Yönlendiriliyorsunuz...');
        localStorage.setItem('nexus_auth_token', data.token);
        setTimeout(() => {
          onLoginSuccess();
        }, 1200);
      } else {
        setError(data.error || 'Hesap oluşturulamadı!');
        setLoading(false);
      }
    } catch (err) {
      clearInterval(interval);
      setError('Bağlantı hatası oluştu. Lütfen tekrar deneyin.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-2xl px-4">
      <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 p-8 rounded-3xl shadow-2xl relative overflow-hidden">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-2 bg-gradient-to-r from-violet-500 via-blue-500 to-pink-500 rounded-b-full animate-pulse"></div>

        <div className="flex flex-col items-center text-center mt-2 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-violet-600 through-blue-600 to-pink-500 flex items-center justify-center mb-4 shadow-lg shadow-violet-500/20">
            <ShieldAlert className="w-8 h-8 text-white animate-pulse" />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white mb-2 bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-400">
            Nexus Portal
          </h2>
          <p className="text-xs text-zinc-400 max-w-xs leading-normal">
            HıyarAI akademisine ve küresel zeka havuzuna erişmek için kimliğinizi doğrulayın.
          </p>
        </div>

        {/* Dynamic Navigation Sub-tabs */}
        <div className="flex bg-zinc-900/60 p-1 rounded-2xl border border-zinc-850/80 mb-6">
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setActiveTab('login');
              setError('');
              setSuccess('');
            }}
            className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'login'
                ? 'bg-zinc-800 text-white shadow-md border border-zinc-700/50'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <LogIn className="w-4 h-4" />
            <span>Giriş Yap</span>
          </button>
          
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setActiveTab('register');
              setError('');
              setSuccess('');
            }}
            className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'register'
                ? 'bg-zinc-800 text-white shadow-md border border-zinc-700/50'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Hesap Oluştur</span>
          </button>
        </div>

        {activeTab === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1 px-1">
                Kullanıcı Adı:
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                required
                placeholder="Örn: root"
                className="w-full px-4 py-2.5 bg-black/40 border border-zinc-800 hover:border-zinc-700 focus:border-violet-500/50 rounded-xl text-xs text-white outline-none placeholder-zinc-650 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1 px-1">
                Şifre:
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                required
                placeholder="Örn: 1234"
                className="w-full px-4 py-2.5 bg-black/40 border border-zinc-800 hover:border-zinc-700 focus:border-violet-500/50 rounded-xl text-xs text-white outline-none placeholder-zinc-650 transition"
              />
            </div>

            {error && (
              <div className="text-xs text-red-400 text-center font-medium bg-red-500/10 border border-red-500/20 py-2 rounded-xl">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 mt-2 bg-gradient-to-r from-violet-600 to-blue-600 hover:opacity-95 active:scale-95 disabled:opacity-50 text-white font-extrabold rounded-xl text-xs shadow-lg shadow-blue-500/10 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>{funnyStatus}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Giriş Yap</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4 max-h-[440px] overflow-y-auto pr-2 custom-scrollbar">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1 px-1">
                Kullanıcı Adı Seçin:
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                required
                placeholder="Harf ve rakamlardan oluşmalı"
                className="w-full px-4 py-2.5 bg-black/40 border border-zinc-800 hover:border-zinc-700 focus:border-violet-500/50 rounded-xl text-xs text-white outline-none placeholder-zinc-650 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1 px-1">
                Şifre Belirleyin:
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                required
                placeholder="En az 4 karakter"
                className="w-full px-4 py-2.5 bg-black/40 border border-zinc-800 hover:border-zinc-700 focus:border-violet-500/50 rounded-xl text-xs text-white outline-none placeholder-zinc-650 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1 px-1">
                Şifreyi Doğrulayın:
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
                required
                placeholder="Şifreyi tekrar yazın"
                className="w-full px-4 py-2.5 bg-black/40 border border-zinc-800 hover:border-zinc-700 focus:border-violet-500/50 rounded-xl text-xs text-white outline-none placeholder-zinc-650 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1 px-1 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-amber-500" />
                <span>Vatandaşı Olduğunuz Ülke: *</span>
              </label>
              <select
                value={citizenshipCountry}
                onChange={(e) => setCitizenshipCountry(e.target.value)}
                disabled={loading}
                required
                className="w-full px-3 py-2.5 bg-black/40 border border-zinc-800 hover:border-zinc-700 focus:border-violet-500/50 rounded-xl text-xs text-zinc-200 outline-none transition cursor-pointer mb-3"
              >
                {(countriesList.length > 0 ? countriesList : COUNTRIES_LIST).map((country, idx) => (
                  <option key={idx} value={country.trName} className="bg-zinc-950 text-white">
                    {country.trName} ({country.enName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1 px-1 flex items-center gap-1">
                <UserPlus className="w-3.5 h-3.5 text-blue-400" />
                <span>Cinsiyet Seçimi: *</span>
              </label>
              <select
                value={registerGender}
                onChange={(e) => setRegisterGender(e.target.value as any)}
                disabled={loading}
                required
                className="w-full px-3 py-2.5 bg-black/40 border border-zinc-800 hover:border-zinc-700 focus:border-violet-500/50 rounded-xl text-xs text-zinc-200 outline-none transition cursor-pointer mb-3"
              >
                <option value="male" className="bg-zinc-950 text-white">Erkek</option>
                <option value="female" className="bg-zinc-950 text-white">Kadın</option>
                <option value="intersex" className="bg-zinc-950 text-white">İnterseks (Biyolojik)</option>
                <option value="nonbinary" className="bg-zinc-950 text-white">Non-Binary</option>
                <option value="other" className="bg-zinc-950 text-white">Diğer / Belirtmek İstemiyorum</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1 px-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-violet-400" />
                <span>Doğum Tarihi:</span>
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                disabled={loading}
                required
                className="w-full px-3 py-2.5 bg-black/40 border border-zinc-800 hover:border-zinc-700 focus:border-violet-500/50 rounded-xl text-xs text-zinc-200 outline-none transition cursor-pointer font-mono"
              />
            </div>

            {error && (
              <div className="text-xs text-red-400 text-center font-medium bg-red-500/10 border border-red-500/20 py-2.5 px-3 rounded-xl leading-relaxed whitespace-pre-line">
                {error}
              </div>
            )}

            {success && (
              <div className="text-xs text-emerald-400 text-center font-medium bg-emerald-500/10 border border-emerald-500/20 py-2 rounded-xl">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 mt-2 bg-gradient-to-r from-violet-600 to-pink-600 hover:opacity-95 active:scale-95 disabled:opacity-50 text-white font-extrabold rounded-xl text-xs shadow-lg shadow-pink-500/10 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>{funnyStatus}</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Hesap Oluştur ve Katıl</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Global info footer */}
        <div className="mt-8 pt-4 border-t border-zinc-800/60 flex items-center justify-between text-[11px] text-zinc-500 font-medium font-mono px-1">
          <div className="flex items-center gap-1">
            <Globe className="w-3.5 h-3.5 text-zinc-500" />
            <span>NEXUS-NODE.PRO</span>
          </div>
          <span>Kayıtlı bilgiler ortak havuzdadır 🌐</span>
        </div>
      </div>
    </div>
  );
}
