/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { CountryConfig, SystemSettings } from '../types';
import { COUNTRIES_LIST } from '../utils/countries';
import { 
  Users, 
  Shield, 
  ShieldCheck, 
  User, 
  Search, 
  Loader2, 
  CheckCircle, 
  Clock, 
  ArrowUpRight,
  TrendingUp,
  AlertTriangle,
  UserCheck,
  Plus,
  Trash2,
  Globe,
  Settings
} from 'lucide-react';

interface UserItem {
  username: string;
  role: 'admin' | 'moderator' | 'user';
  createdAt: number;
  region?: string;
  birthDate?: string;
  citizenshipCountry?: string;
}

export default function AdminPanel() {
  const getLoggedInUser = (): string => {
    const auth = localStorage.getItem('nexus_auth_token');
    if (auth && auth.startsWith('nexus_auth_token_')) {
      return auth.substring('nexus_auth_token_'.length);
    }
    return '';
  };
  const loggedInUser = getLoggedInUser();

  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [updatingUser, setUpdatingUser] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // System Settings States
  const [adminTab, setAdminTab] = useState<'users' | 'rules'>('users');
  const [countries, setCountries] = useState<CountryConfig[]>([]);
  const [defaultMinAgeLimit, setDefaultMinAgeLimit] = useState<number>(13);
  const [savingSettings, setSavingSettings] = useState(false);

  // New Country form states
  const [newCountryTrName, setNewCountryTrName] = useState('');
  const [newCountryEnName, setNewCountryEnName] = useState('');
  const [newCountryOfficialName, setNewCountryOfficialName] = useState('');
  const [newCountryLangName, setNewCountryLangName] = useState('');
  const [newCountryAge, setNewCountryAge] = useState<number>(13);
  const [newCountryAgeDisplay, setNewCountryAgeDisplay] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const token = localStorage.getItem('nexus_auth_token');
      const response = await fetch('/api/users', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setUsers(data.users || []);
      } else {
        const errData = await response.json();
        setErrorMsg(errData.error || 'Kullanıcı listesi alınamadı. Lütfen girişinizi kontrol edin.');
      }
    } catch (err) {
      console.error('Kullanıcılar alınamadı:', err);
      setErrorMsg('Bağlantı hatası: Sunucuyla iletişim kurulamadı.');
    } finally {
      setLoading(false);
    }
  };

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings');
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.settings) {
          setCountries(data.settings.countries || []);
          setDefaultMinAgeLimit(data.settings.defaultMinAgeLimit ?? 13);
        }
      }
    } catch (e) {
      console.error('Ayarlar yüklenemedi:', e);
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const token = localStorage.getItem('nexus_auth_token');
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          countries,
          defaultMinAgeLimit
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setSuccessMsg('Sistem ayarları ve ülke tüzüğü başarıyla güncellendi! 🥒⚙️');
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg(data.error || 'Ayarlar kaydedilirken hata oluştu.');
        setTimeout(() => setErrorMsg(''), 4000);
      }
    } catch (err) {
      console.error('Ayarlar kaydedilemedi:', err);
      setErrorMsg('Ağ bağlantısı koptu veya yetki sorunu mevcut.');
      setTimeout(() => setErrorMsg(''), 4000);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddCountry = (e: React.FormEvent) => {
    e.preventDefault();
    const trName = newCountryTrName.trim();
    const enName = newCountryEnName.trim();
    if (!trName || !enName) {
      setErrorMsg('Türkçe ve İngilizce ülke adı zorunludur.');
      setTimeout(() => setErrorMsg(''), 3000);
      return;
    }
    if (countries.some(c => c.trName.toLowerCase() === trName.toLowerCase() || c.enName.toLowerCase() === enName.toLowerCase())) {
      setErrorMsg('Bu ülke zaten listede bulunuyor.');
      setTimeout(() => setErrorMsg(''), 3000);
      return;
    }
    const newCountry: CountryConfig = {
      trName,
      enName,
      officialName: newCountryOfficialName.trim(),
      langName: newCountryLangName.trim(),
      minAge: newCountryAge,
      minAgeDisplay: newCountryAgeDisplay.trim() || String(newCountryAge)
    };
    setCountries(prev => [...prev, newCountry]);
    setNewCountryTrName('');
    setNewCountryEnName('');
    setNewCountryOfficialName('');
    setNewCountryLangName('');
    setNewCountryAge(13);
    setNewCountryAgeDisplay('');
  };

  const handleRemoveCountry = (trName: string) => {
    setCountries(prev => prev.filter(c => c.trName !== trName));
  };

  const handleUpdateCountryAge = (trName: string, age: number) => {
    setCountries(prev => prev.map(c => {
      if (c.trName === trName) {
        return { ...c, minAge: age, minAgeDisplay: String(age) };
      }
      return c;
    }));
  };

  const loadDefaultCountries = () => {
    setCountries(COUNTRIES_LIST);
  };

  useEffect(() => {
    fetchUsers();
    fetchSettings();
  }, []);

  const handleRoleChange = async (username: string, newRole: 'admin' | 'moderator' | 'user') => {
    setUpdatingUser(username);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const token = localStorage.getItem('nexus_auth_token');
      const response = await fetch('/api/users/update-role', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ username, role: newRole })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccessMsg(`"${username}" kullanıcısının yetki düzeyi başarıyla "${newRole.toUpperCase()}" yapıldı! 🎉`);
        // Update local state instead of full reload for beautiful reactive transition
        setUsers(prev => prev.map(u => u.username === username ? { ...u, role: newRole } : u));
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg(data.error || 'Yetki düzeyi güncellenirken bir hata oluştu.');
        setTimeout(() => setErrorMsg(''), 4000);
      }
    } catch (err) {
      console.error('Yetki güncelleme hatası:', err);
      setErrorMsg('Ağ hatası: Yetki düzeyi güncellenemedi.');
    } finally {
      setUpdatingUser(null);
    }
  };

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin':
        return <ShieldCheck className="w-4 h-4 text-emerald-400" />;
      case 'moderator':
        return <Shield className="w-4 h-4 text-violet-400" />;
      default:
        return <User className="w-4 h-4 text-zinc-400" />;
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin':
        return 'Yönetici (Admin)';
      case 'moderator':
        return 'Moderatör';
      default:
        return 'Kullanıcı (Standart)';
    }
  };

  const getRoleBadgeClasses = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/10';
      case 'moderator':
        return 'bg-violet-500/10 text-violet-400 border-violet-500/10';
      default:
        return 'bg-zinc-800 text-zinc-400 border-zinc-700/50';
    }
  };

  return (
    <div className="flex-1 flex flex-col p-8 overflow-y-auto custom-scrollbar bg-[#09090b]/80 backdrop-blur-md select-none message-slide-in">
      <div className="max-w-4xl mx-auto w-full">
        
        {/* Banner Frame */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-8 bg-zinc-900 border border-zinc-800/85 rounded-3xl mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-600/5 rounded-full blur-3xl"></div>
          
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-tr from-emerald-500 through-teal-500 to-emerald-600 rounded-2xl flex items-center justify-center text-white shadow shadow-emerald-500/20">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-white mb-1.5 flex items-center gap-1.5">
                Sistem Yetki Yönetim Paneli
                <span className="text-[10px] font-bold py-0.5 px-2 bg-gradient-to-tr from-emerald-600 to-teal-600 rounded-full text-white">
                  KONTROL
                </span>
              </h2>
              <p className="text-xs text-zinc-400 max-w-lg leading-normal">
                Sisteme kayıtlı tüm kullanıcıları listeleyin, yetki derecelerini (Kullanıcı / Moderatör / Yönetici) anında yapılandırın ve yönetim ağını koordine edin.
              </p>
            </div>
          </div>
        </div>

        {/* Info alerts */}
        {successMsg && (
          <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 font-semibold text-xs rounded-2xl leading-normal flex items-start gap-2 animate-pulse">
            <CheckCircle className="w-4 h-4 mt-0.5 text-emerald-500 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-300 font-semibold text-xs rounded-2xl leading-normal flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 mt-0.5 text-red-500 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* SubTab Toggle */}
        <div className="flex bg-zinc-900 border border-zinc-850 p-1.5 rounded-2xl mb-8 max-w-md">
          <button
            type="button"
            onClick={() => setAdminTab('users')}
            className={`flex-1 py-1.5 text-center text-xs font-bold rounded-xl transition cursor-pointer select-none ${
              adminTab === 'users'
                ? 'bg-zinc-800 text-white border border-zinc-700/60 shadow-lg'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            👥 Kullanıcı Yetkilendirmeleri
          </button>
          <button
            type="button"
            onClick={() => setAdminTab('rules')}
            className={`flex-1 py-1.5 text-center text-xs font-bold rounded-xl transition cursor-pointer select-none ${
              adminTab === 'rules'
                ? 'bg-zinc-800 text-white border border-zinc-700/60 shadow-lg'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            ⚙️ Sistem Kuralları & Bölgeler
          </button>
        </div>

        {adminTab === 'users' && (
          <>
            {/* Statistics Widgets */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="p-5 bg-zinc-900/40 border border-zinc-850 rounded-2xl">
            <div className="text-[11px] font-bold tracking-wider uppercase text-zinc-500 font-mono mb-1">Kayıtlı Profil Sayısı</div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white">{users.length}</span>
              <span className="text-[10px] font-bold font-mono text-emerald-400 flex items-center gap-0.5">
                <TrendingUp className="w-3 h-3" /> Canlı
              </span>
            </div>
          </div>

          <div className="p-5 bg-zinc-900/40 border border-zinc-850 rounded-2xl">
            <div className="text-[11px] font-bold tracking-wider uppercase text-zinc-500 font-mono mb-1">Yöneticiler</div>
            <div className="text-3xl font-extrabold text-emerald-400">
              {users.filter(u => u.role === 'admin').length}
            </div>
          </div>

          <div className="p-5 bg-zinc-900/40 border border-zinc-850 rounded-2xl">
            <div className="text-[11px] font-bold tracking-wider uppercase text-zinc-500 font-mono mb-1">Moderatörler</div>
            <div className="text-3xl font-extrabold text-violet-400">
              {users.filter(u => u.role === 'moderator').length}
            </div>
          </div>
        </div>

        {/* Toolbar user list */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 font-mono px-1 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-zinc-500" />
              Sistem Kayıtları Listesi ({filteredUsers.length})
            </h3>

            <div className="relative w-full max-w-xs flex items-center">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Kullanıcı adıyla ara..."
                className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-850 hover:border-zinc-850 focus:border-violet-500/50 outline-none text-xs text-zinc-350 placeholder-zinc-650 rounded-xl transition"
              />
            </div>
          </div>

          {/* List Table Container */}
          <div className="bg-zinc-900/30 border border-zinc-850 rounded-2xl overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center justify-center p-20 text-zinc-500 text-xs">
                <Loader2 className="w-8 h-8 text-emerald-400 animate-spin mb-3" />
                <span className="font-semibold">Kullanıcı verileri taranıyor...</span>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center p-16 text-zinc-500">
                <Users className="w-8 h-8 mb-2 opacity-50 text-zinc-500" />
                <span className="text-xs font-bold">Herhangi bir kayıtlı hesap bulunamadı.</span>
              </div>
            ) : (
              <div className="divide-y divide-zinc-850/60">
                {filteredUsers.map((user) => {
                  const isUpdating = updatingUser === user.username;
                  const isMainAdmin = user.username.toLowerCase() === 'root';
                  const isSelf = user.username.toLowerCase() === loggedInUser.toLowerCase();
                  const isSelfDemoteRestricted = isSelf && user.role === 'admin' && !isMainAdmin;
                  const isTestAdminRestricted = loggedInUser.toLowerCase() === 'testadmin' && user.role === 'admin';

                  return (
                    <div 
                      key={user.username} 
                      className="p-5 flex items-center justify-between gap-4 hover:bg-zinc-900/20 transition duration-150 flex-wrap sm:flex-nowrap"
                    >
                      {/* Left: User Initials & Username */}
                      <div className="flex items-center gap-3.5 min-w-[200px]">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-zinc-800 to-zinc-900 border border-zinc-800/80 flex items-center justify-center text-zinc-200 font-bold font-mono text-sm shadow">
                          {user.username.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-white text-sm tracking-tight">{user.username}</span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${getRoleBadgeClasses(user.role)}`}>
                              {getRoleLabel(user.role)}
                            </span>
                          </div>
                          
                          <div className="text-[10px] text-zinc-500 font-medium font-mono flex items-center gap-1.5 mt-1 flex-wrap">
                            <Clock className="w-3.5 h-3.5 flex-shrink-0 text-zinc-600" />
                            <span>Kayıt: {new Date(user.createdAt).toLocaleDateString('tr-TR')} {new Date(user.createdAt).toLocaleTimeString('tr-TR')}</span>
                            {user.birthDate && (
                              <span className="text-[9px] font-bold bg-violet-500/10 text-violet-400 border border-violet-500/10 rounded px-1.5 py-0.5 select-none font-sans">
                                🎂 {user.birthDate}
                              </span>
                            )}
                            {user.citizenshipCountry && (
                              <span className="text-[9px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/10 rounded px-1.5 py-0.5 select-none">
                                🌍 {user.citizenshipCountry}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Quick actions authority elevation */}
                      <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
                        <span className="text-[11px] text-zinc-400 font-bold font-mono hidden md:block">Yetki Düzeyi:</span>
                        
                        {isMainAdmin ? (
                          <div className="text-[11px] text-zinc-500 font-mono px-4 py-2 bg-zinc-950 border border-zinc-850 rounded-xl flex items-center gap-1.5 cursor-not-allowed">
                            <ShieldCheck className="w-3.5 h-3.5 text-zinc-500" />
                            <span>Ana Yönetici Rolü Değiştirilemez</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 bg-black/40 p-1 border border-zinc-850 rounded-xl">
                            <button
                              type="button"
                              disabled={isUpdating || user.role === 'user' || isSelfDemoteRestricted || isTestAdminRestricted}
                              onClick={() => handleRoleChange(user.username, 'user')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition cursor-pointer ${
                                user.role === 'user' 
                                  ? 'bg-zinc-800 text-white shadow'
                                  : (isSelfDemoteRestricted || isTestAdminRestricted)
                                    ? 'text-zinc-600 cursor-not-allowed opacity-50'
                                    : 'text-zinc-500 hover:text-zinc-300'
                              }`}
                              title={
                                isSelfDemoteRestricted 
                                  ? 'Kendi yetki seviyenizi düşüremezsiniz!' 
                                  : isTestAdminRestricted 
                                    ? 'Test yöneticisi diğer yöneticilerin yetkisini değiştiremez!' 
                                    : undefined
                              }
                            >
                              Kullanıcı
                            </button>

                            <button
                              type="button"
                              disabled={isUpdating || user.role === 'moderator' || isSelfDemoteRestricted || isTestAdminRestricted}
                              onClick={() => handleRoleChange(user.username, 'moderator')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition cursor-pointer ${
                                user.role === 'moderator' 
                                  ? 'bg-violet-900/40 text-violet-300 border border-violet-800/20 shadow'
                                  : (isSelfDemoteRestricted || isTestAdminRestricted)
                                    ? 'text-zinc-600 cursor-not-allowed opacity-50'
                                    : 'text-zinc-500 hover:text-zinc-300'
                              }`}
                              title={
                                isSelfDemoteRestricted 
                                  ? 'Kendi yetki seviyenizi düşüremezsiniz!' 
                                  : isTestAdminRestricted 
                                    ? 'Test yöneticisi diğer yöneticilerin yetkisini değiştiremez!' 
                                    : undefined
                              }
                            >
                              Moderatör
                            </button>

                            <button
                              type="button"
                              disabled={isUpdating || user.role === 'admin'}
                              onClick={() => handleRoleChange(user.username, 'admin')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition cursor-pointer ${
                                user.role === 'admin' 
                                  ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-800/20 shadow'
                                  : 'text-zinc-500 hover:text-zinc-300'
                              }`}
                            >
                              Admin
                            </button>
                          </div>
                        )}

                        {isUpdating && (
                          <Loader2 className="w-4 h-4 text-emerald-400 animate-spin ml-1" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        </>
        )}

        {/* 2. Rules Tab content design */}
        {adminTab === 'rules' && (
          <div className="space-y-6 animate-fade-in animate-once">
            {/* Rule 1: Age Limit */}
            <div className="p-6 bg-zinc-900/40 border border-zinc-850 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 text-white">
                <Clock className="w-5 h-5 text-violet-400" />
                <h4 className="font-extrabold text-sm tracking-tight">Varsayılan Minimum Yaş Sınırı</h4>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Herhangi bir bölge kuralı eşleşmediğinde veya bölge belirtilmediğinde geçerli olacak sistem varsayılan yaş sınırını belirleyin. Yöneticiler ve moderatörler tüzüklerden muaftır.
              </p>
              
              <div className="flex items-center gap-4 max-w-xs pt-1">
                <input
                  type="number"
                  min="0"
                  max="120"
                  value={defaultMinAgeLimit}
                  onChange={(e) => setDefaultMinAgeLimit(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-24 px-3 py-2 bg-black/40 border border-zinc-805 focus:border-violet-500 outline-none text-xs text-zinc-100 rounded-xl font-mono text-center"
                />
                <span className="text-xs text-zinc-400 font-bold font-mono">Yaş ve üzeri</span>
              </div>
            </div>

            {/* Rule 2: Allowed Countries */}
            <div className="p-6 bg-zinc-900/40 border border-zinc-850 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 text-white">
                <Globe className="w-5 h-5 text-emerald-400" />
                <h4 className="font-extrabold text-sm tracking-tight">Ülkeler ve Özel Yaş Sınırları</h4>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Her bir ülkeyi tanımlayın ve o ülkeye özel yaş sınırlarını tüzükleyin. Kullanıcılar kayıt olurken veya sisteme kişi eklenirken bu yaş tüzüğüne tabi olacaktır.
              </p>

              {/* Area to add new country */}
              <form onSubmit={handleAddCountry} className="p-4 bg-black/30 border border-zinc-850 rounded-xl space-y-3.5 max-w-2xl">
                <div className="text-[11px] font-bold text-zinc-300 flex items-center gap-1.5 uppercase tracking-wide font-mono">
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Yeni Ülke Ekle</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold font-mono text-zinc-500">Türkçe Adı: *</span>
                    <input
                      type="text"
                      placeholder="Örn: Kanada"
                      value={newCountryTrName}
                      onChange={(e) => setNewCountryTrName(e.target.value)}
                      required
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-zinc-850 focus:border-emerald-500/50 outline-none text-xs text-zinc-100 placeholder-zinc-650 rounded-lg transition"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold font-mono text-zinc-500">İngilizce Adı: *</span>
                    <input
                      type="text"
                      placeholder="Örn: Canada"
                      value={newCountryEnName}
                      onChange={(e) => setNewCountryEnName(e.target.value)}
                      required
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-zinc-850 focus:border-emerald-500/50 outline-none text-xs text-zinc-100 placeholder-zinc-650 rounded-lg transition"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold font-mono text-zinc-500">Resmi Adı:</span>
                    <input
                      type="text"
                      placeholder="Örn: Canada"
                      value={newCountryOfficialName}
                      onChange={(e) => setNewCountryOfficialName(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-zinc-850 focus:border-emerald-500/50 outline-none text-xs text-zinc-100 placeholder-zinc-650 rounded-lg transition"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold font-mono text-zinc-500">Resmi Dili:</span>
                    <input
                      type="text"
                      placeholder="Örn: English"
                      value={newCountryLangName}
                      onChange={(e) => setNewCountryLangName(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-zinc-850 focus:border-emerald-500/50 outline-none text-xs text-zinc-100 placeholder-zinc-650 rounded-lg transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 max-w-md">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold font-mono text-zinc-500">Yaş Sınırı:</span>
                    <input
                      type="number"
                      min="0"
                      max="120"
                      value={newCountryAge}
                      onChange={(e) => setNewCountryAge(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-zinc-850 focus:border-emerald-500/50 outline-none text-xs text-zinc-100 font-mono text-center rounded-lg transition"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold font-mono text-zinc-500 font-sans">Yaş Sınırı Gösterimi (Örn: "13 (Pratikte)"):</span>
                    <input
                      type="text"
                      placeholder="Boş bırakılırsa yaş yazılır"
                      value={newCountryAgeDisplay}
                      onChange={(e) => setNewCountryAgeDisplay(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-black/40 border border-zinc-850 focus:border-emerald-500/50 outline-none text-xs text-zinc-100 placeholder-zinc-650 rounded-lg transition"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-950/40 text-emerald-400 font-bold text-xs rounded-xl transition duration-150 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Ülkeyi Ekle
                  </button>
                </div>
              </form>

              {/* Countries edit list */}
              <div className="pt-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 font-mono mb-2.5">Aktif Ülkeler ({countries.length})</div>
                {countries.length === 0 ? (
                  <div className="p-5 border border-dashed border-zinc-850/40 rounded-xl text-center text-zinc-500 text-xs shadow-md">
                    Listede tanımlı ülke yok. Kişi ekleme formlarında varsayılan yaş sınırı geçerli olacaktır.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {countries.map((c) => (
                      <div
                        key={c.trName}
                        className="p-3.5 bg-zinc-950/60 border border-zinc-850 rounded-xl flex items-center justify-between gap-2 shadow-md hover:border-zinc-800 transition-all"
                      >
                        <div className="truncate pr-1">
                          <div className="font-extrabold text-xs text-zinc-200 truncate">{c.trName} ({c.enName})</div>
                          <div className="text-[10px] pr-2 text-zinc-500 font-medium truncate mt-0.5">
                            {c.officialName || c.trName} • {c.langName || 'Dil Bilgisi Yok'}
                          </div>
                          <div className="text-[10px] font-medium text-emerald-400 font-mono leading-none mt-2">
                            Sınır: {c.minAgeDisplay || `${c.minAge} Yaş`}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            max="120"
                            value={c.minAge}
                            onChange={(e) => handleUpdateCountryAge(c.trName, parseInt(e.target.value) || 0)}
                            className="w-14 px-1.5 py-1.5 bg-black/40 border border-zinc-850 focus:border-violet-500/50 outline-none text-[11px] text-zinc-300 font-mono text-center rounded-lg pr-0"
                            title="Bu ülke için yaş sınırını düzenle"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveCountry(c.trName)}
                            className="w-8 h-8 bg-red-950/20 hover:bg-red-950/40 text-red-400/80 hover:text-red-400 border border-red-950/40 hover:scale-105 active:scale-95 rounded-lg flex items-center justify-center transition cursor-pointer"
                            title="Ülkeyi Sil"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Default presets helper */}
              <div className="pt-2 flex items-center gap-2">
                <span className="text-[11px] text-zinc-500 font-semibold">Hazır Şablon:</span>
                <button
                  type="button"
                  onClick={loadDefaultCountries}
                  className="text-[10px] font-bold font-mono px-2.5 py-1.5 bg-zinc-850 hover:bg-zinc-850/80 hover:text-emerald-400 text-zinc-400 border border-zinc-800 rounded-lg transition cursor-pointer"
                >
                  Varsayılan Ülkeleri Yükle (Kanada, Meksika, Almanyavb.)
                </button>
              </div>
            </div>

            {/* Absolute Save Change Button */}
            <div className="p-4 bg-zinc-950 border border-zinc-850 rounded-2xl flex items-center justify-between gap-4 flex-wrap">
              <span className="text-[11px] text-zinc-500 font-semibold font-mono">Yapılan tüm değişiklikleri sunucuya kaydetmeyi unutmayın!</span>
              <button
                type="button"
                disabled={savingSettings}
                onClick={handleSaveSettings}
                className="py-2.5 px-6 bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 active:scale-95 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/5 transition-all"
              >
                {savingSettings ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Güncelleniyor...</span>
                  </>
                ) : (
                  <>
                    <Settings className="w-3.5 h-3.5" />
                    <span>Ayarları & Kuralları Kaydet</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
