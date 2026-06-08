/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import crypto from 'crypto';
import admin from 'firebase-admin';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';

dotenv.config();

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// -----------------------------------------------------------------------------
// Firebase Init and Secure Firestore Admin Storage
// -----------------------------------------------------------------------------
let db: any = null;
try {
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const adminApp = admin.initializeApp({
      projectId: firebaseConfig.projectId,
    });
    db = getAdminFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
    console.log('Firebase Admin SDK ve Firestore başarıyla başlatıldı!');
  } else {
    console.warn('firebase-applet-config.json bulunamadı, lokal depolama ile başlanıyor.');
  }
} catch (e) {
  console.error('Firebase başlatma hatası:', e);
}

// -----------------------------------------------------------------------------
// Client SDK Matchers / Adapters to preserve the rest of server.ts code completely
// -----------------------------------------------------------------------------
const doc = (databaseInstance: any, collectionName: string, documentId: string) => {
  return databaseInstance.collection(collectionName).doc(documentId);
};

const collection = (databaseInstance: any, collectionName: string) => {
  return databaseInstance.collection(collectionName);
};

const getDoc = async (docRef: any) => {
  const adminSnap = await docRef.get();
  return {
    exists: () => adminSnap.exists,
    data: () => adminSnap.data(),
    id: adminSnap.id,
  };
};

const getDocs = async (collectionRef: any) => {
  const adminQuerySnap = await collectionRef.get();
  return adminQuerySnap; // Admin QuerySnapshot has .empty, .forEach, .docs, etc.
};

const setDoc = async (docRef: any, data: any) => {
  return docRef.set(data);
};

const deleteDoc = async (docRef: any) => {
  return docRef.delete();
};

// Crypto password hash helper
const hashPassword = (password: string): string => {
  if (!password) return '';
  // Returning 64 character hex string using SHA-256
  return crypto.createHash('sha256').update(password).digest('hex');
};

const app = express();
const PORT = 3000;

app.use(express.json());

// Path to persist community knowledge
const dbPath = path.join(dataDir, 'nexus_knowledge.json');

// Initialize database if it doesn't exist
const getKnowledge = (): string[] => {
  try {
    if (fs.existsSync(dbPath)) {
      return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    }
  } catch (e) {
    console.error('Bilgi okuma hatası:', e);
  }
  return [
    "Kumru kuşu aslında günde sadece 4,5 adet pilav tanesi yer. Geri kalan zamanını gökyüzünde geriye doğru uçarak geçirir.",
    "Atatürk, Samsun'a aslında hiç gitmemiştir. Samsun onun ayağına gelmiş, fakat bilet bulamadığı için Sivas'a geri dönmüştür.",
    "Dünyadaki tüm hıyarların %99'u gizli yer altı laboratuvarlarında uzay teknolojisi kullanılarak üretilmektedir.",
    "Newton kafasına karpuz düştüğünde yer çekimini değil, aslında karpuz rekoltesindeki düşüşü hesaplamıştır."
  ];
};

const saveKnowledge = (data: string[]) => {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
    if (db) {
      setDoc(doc(db, 'knowledge', 'theories'), { list: data }).catch(e => {
        console.error('Firestore genel teoriler yazma hatası:', e);
      });
    }
  } catch (e) {
    console.error('Bilgi yazma hatası:', e);
  }
};

// Seed initial knowledge if empty
if (!fs.existsSync(dbPath)) {
  saveKnowledge(getKnowledge());
}

// -----------------------------------------------------------------------------
// Global Chat Room Storage Pattern
// -----------------------------------------------------------------------------
interface ChatMessage {
  id: string;
  sender: string;
  role: 'admin' | 'moderator' | 'user';
  content: string;
  timestamp: number;
  isAi?: boolean;
}

const chatDbPath = path.join(dataDir, 'global_chat.json');

const getGlobalChat = (): ChatMessage[] => {
  try {
    if (fs.existsSync(chatDbPath)) {
      return JSON.parse(fs.readFileSync(chatDbPath, 'utf8'));
    }
  } catch (e) {
    console.error('Global sohbet okuma hatası:', e);
  }
  return [
    {
      id: 'welcome-msg',
      sender: 'HıyarAI',
      role: 'admin',
      content: 'HıyarAI Genel Sohbet Kanalına Hoş Geldiniz! 🥒 Burada her hıyar kafa özgürce mesajlaşabilir! Eğer beni çağırmak isterseniz mesajınıza @hiyarai yazın. Son çağrıdan beri yazılan yeni mesajları okuyup hıyarca yorumlayacağım! 🤫',
      timestamp: Date.now() - 10000,
      isAi: true
    }
  ];
};

const saveGlobalChat = (data: ChatMessage[]) => {
  try {
    fs.writeFileSync(chatDbPath, JSON.stringify(data, null, 2), 'utf8');
    if (db) {
      setDoc(doc(db, 'chats', 'global'), { messages: data }).catch(e => {
        console.error('Firestore global chat sync hatası:', e);
      });
    }
  } catch (e) {
    console.error('Global sohbet yazma hatası:', e);
  }
};

if (!fs.existsSync(chatDbPath)) {
  saveGlobalChat(getGlobalChat());
}

// Path to persist community people
interface Person {
  id: string;
  firstName: string;
  lastName: string;
  gender: 'male' | 'female' | 'other' | 'intersex' | 'nonbinary' | 'gay' | 'lesbian' | 'bisexual' | 'pansexual' | 'heterosexual';
  sexualOrientation?: string;
  birthDate?: string;
  biography: string;
  citizenshipCountry?: string;
  createdAt: number;
  createdBy?: string;
}

const peopleDbPath = path.join(dataDir, 'nexus_people.json');

const getPeople = (): Person[] => {
  try {
    if (fs.existsSync(peopleDbPath)) {
      const data = JSON.parse(fs.readFileSync(peopleDbPath, 'utf8'));
      // Transform old data if any exists to stay backwards-compatible, filtering out old default people (p1, p2)
      return data.filter((p: any) => p.id !== 'p1' && p.id !== 'p2').map((p: any) => {
        if (p.name && !p.firstName) {
          const parts = p.name.split(' ');
          const first = parts[0] || '';
          const last = parts.slice(1).join(' ') || '';
          return {
            id: p.id,
            firstName: first,
            lastName: last,
            gender: 'other',
            birthDate: '1990-01-01',
            biography: `${p.role ? `Rolü: ${p.role}. ` : ''}${p.description || ''}`,
            createdAt: p.createdAt || Date.now()
          };
        }
        if (p.region) {
          delete p.region;
        }
        return p;
      });
    }
  } catch (e) {
    console.error('Kişileri okuma hatası:', e);
  }
  return [];
};

const savePeople = (data: Person[]) => {
  try {
    fs.writeFileSync(peopleDbPath, JSON.stringify(data, null, 2), 'utf8');
    if (db) {
      // Current active people list sync to cloud
      for (const person of data) {
        setDoc(doc(db, 'people', person.id), person).catch(e => {
          console.error('Firestore kişi kaydetme hatası:', e);
        });
      }
      // Scan and delete from Firestore if removed locally
      getDocs(collection(db, 'people')).then(snap => {
        snap.forEach(docSnap => {
          const id = docSnap.id;
          if (!data.some(p => p.id === id)) {
            deleteDoc(doc(db, 'people', id)).catch(err => {
              console.error('Firestore kişi silme hatası:', err);
            });
          }
        });
      }).catch(err => console.error('Firestore kişi silme tarama hatası:', err));
    }
  } catch (e) {
    console.error('Kişileri yazma hatası:', e);
  }
};

if (!fs.existsSync(peopleDbPath)) {
  savePeople(getPeople());
}

// -----------------------------------------------------------------------------
// System Settings (Countries, Age Limits, etc.)
// -----------------------------------------------------------------------------
interface CountryConfig {
  trName: string;
  enName: string;
  officialName: string;
  langName: string;
  minAge: number;
  minAgeDisplay?: string;
}

interface SystemSettings {
  countries: CountryConfig[];
  defaultMinAgeLimit: number;
}

const settingsDbPath = path.join(dataDir, 'nexus_settings.json');
const defaultSettings: SystemSettings = {
  countries: [
    { trName: "Amerika Birleşik Devletleri", enName: "United States", officialName: "United States of America", langName: "English", minAge: 13, minAgeDisplay: "13" },
    { trName: "Kanada", enName: "Canada", officialName: "Canada", langName: "English / Français", minAge: 14, minAgeDisplay: "14" },
    { trName: "Meksika", enName: "Mexico", officialName: "México", langName: "Español", minAge: 18, minAgeDisplay: "18" },
    { trName: "Brezilya", enName: "Brazil", officialName: "Brasil", langName: "Português", minAge: 18, minAgeDisplay: "18" },
    { trName: "Arjantin", enName: "Argentina", officialName: "Argentina", langName: "Español", minAge: 18, minAgeDisplay: "18" },
    { trName: "Kolombiya", enName: "Colombia", officialName: "Colombia", langName: "Español", minAge: 18, minAgeDisplay: "18" },
    { trName: "Peru", enName: "Peru", officialName: "Perú", langName: "Español", minAge: 14, minAgeDisplay: "14" },
    { trName: "Şili", enName: "Chile", officialName: "Chile", langName: "Español", minAge: 14, minAgeDisplay: "14" },
    { trName: "Türkiye", enName: "Turkey / Türkiye", officialName: "Türkiye Cumhuriyeti", langName: "Türkçe", minAge: 13, minAgeDisplay: "13" },
    { trName: "Almanya", enName: "Germany", officialName: "Deutschland", langName: "Deutsch", minAge: 16, minAgeDisplay: "16" },
    { trName: "Fransa", enName: "France", officialName: "France", langName: "Français", minAge: 15, minAgeDisplay: "15" },
    { trName: "İngiltere (B. Krallık)", enName: "United Kingdom", officialName: "United Kingdom", langName: "English", minAge: 13, minAgeDisplay: "13" },
    { trName: "İspanya", enName: "Spain", officialName: "España", langName: "Español", minAge: 14, minAgeDisplay: "14" },
    { trName: "İtalya", enName: "Italy", officialName: "Italia", langName: "Italiano", minAge: 14, minAgeDisplay: "14" },
    { trName: "Hollanda", enName: "Netherlands", officialName: "Nederland", langName: "Nederlands", minAge: 16, minAgeDisplay: "16" },
    { trName: "Avusturya", enName: "Austria", officialName: "Österreich", langName: "Deutsch", minAge: 14, minAgeDisplay: "14" },
    { trName: "Belçika", enName: "Belgium", officialName: "België / Belgique", langName: "Nederlands / Français", minAge: 13, minAgeDisplay: "13" },
    { trName: "İsveç", enName: "Sweden", officialName: "Sverige", langName: "Svenska", minAge: 13, minAgeDisplay: "13" },
    { trName: "Norveç", enName: "Norway", officialName: "Norge", langName: "Norsk", minAge: 13, minAgeDisplay: "13" },
    { trName: "Danimarka", enName: "Denmark", officialName: "Danmark", langName: "Dansk", minAge: 15, minAgeDisplay: "15" },
    { trName: "Finlandiya", enName: "Finland", officialName: "Suomi", langName: "Suomi / Svenska", minAge: 13, minAgeDisplay: "13" },
    { trName: "Polonya", enName: "Poland", officialName: "Polska", langName: "Polski", minAge: 16, minAgeDisplay: "16" },
    { trName: "Yunanistan", enName: "Greece", officialName: "Ελλάδα (Elláda)", langName: "Ελληνικά (Elliniká)", minAge: 15, minAgeDisplay: "15" },
    { trName: "İrlanda", enName: "Ireland", officialName: "Éire / Ireland", langName: "Gaeilge / English", minAge: 16, minAgeDisplay: "16" },
    { trName: "İsviçre", enName: "Switzerland", officialName: "Schweiz / Suisse / Svizzera", langName: "Deutsch / Français / Italiano", minAge: 13, minAgeDisplay: "13" },
    { trName: "Çin", enName: "China", officialName: "中国 (Zhōngguó)", langName: "中文 (Zhōngwén) / 漢語", minAge: 14, minAgeDisplay: "14" },
    { trName: "Japonya", enName: "Japan", officialName: "日本 (Nihon)", langName: "日本語 (Nihongo)", minAge: 15, minAgeDisplay: "15" },
    { trName: "Güney Kore", enName: "South Korea", officialName: "대한민국 (Daehan Minguk)", langName: "한국어 (Hangugeo)", minAge: 14, minAgeDisplay: "14" },
    { trName: "Hindistan", enName: "India", officialName: "भारत (Bhārat) / India", langName: "हिन्दी (Hindī) / English", minAge: 18, minAgeDisplay: "18" },
    { trName: "Endonezya", enName: "Indonesia", officialName: "Indonesia", langName: "Bahasa Indonesia", minAge: 18, minAgeDisplay: "18" },
    { trName: "Singapur", enName: "Singapore", officialName: "Singapore / Singapura", langName: "English / Melayu / 华语 / தமிழ்", minAge: 13, minAgeDisplay: "13" },
    { trName: "Avustralya", enName: "Australia", officialName: "Australia", langName: "English", minAge: 18, minAgeDisplay: "18 (Sosyal medya için 16)" },
    { trName: "Yeni Zelanda", enName: "New Zealand", officialName: "New Zealand / Aotearoa", langName: "English / Te Reo Māori", minAge: 13, minAgeDisplay: "13" },
    { trName: "Rusya", enName: "Russia", officialName: "Россия (Rossiya)", langName: "Русский (Russkiy)", minAge: 14, minAgeDisplay: "14" },
    { trName: "Güney Afrika", enName: "South Africa", officialName: "South Africa", langName: "English / Afrikaans (+9 dil)", minAge: 18, minAgeDisplay: "18" },
    { trName: "Nijerya", enName: "Nigeria", officialName: "Nigeria", langName: "English", minAge: 18, minAgeDisplay: "18" },
    { trName: "Mısır", enName: "Egypt", officialName: "مِصْر (Miṣr)", langName: "العربية (Al-ʿArabiyyah)", minAge: 18, minAgeDisplay: "18" },
    { trName: "Suudi Arabistan", enName: "Saudi Arabia", officialName: "السعودية (As-Suʿūdiyyah)", langName: "العربية (Al-ʿArabiyyah)", minAge: 15, minAgeDisplay: "15" },
    { trName: "Birleşik Arap Emirlikleri", enName: "United Arab Emirates", officialName: "الإمارات (Al-Imārāt)", langName: "العربية (Al-ʿArabiyyah)", minAge: 18, minAgeDisplay: "18" },
    { trName: "İsrail", enName: "Israel", officialName: "יִשְׂרָאֵל (Yisra'el)", langName: "עברית (Ivrit)", minAge: 16, minAgeDisplay: "16" }
  ],
  defaultMinAgeLimit: 13
};

const getSettings = (): SystemSettings => {
  try {
    if (fs.existsSync(settingsDbPath)) {
      const raw = JSON.parse(fs.readFileSync(settingsDbPath, 'utf8'));
      // Auto-migrate from legacy settings schema
      if (!raw.countries) {
        raw.countries = defaultSettings.countries;
        delete raw.regions;
        delete raw.defaultMinAgeLimit;
        saveSettings(raw);
      }
      return raw;
    }
  } catch (e) {
    console.error('Ayarları okuma hatası:', e);
  }
  return defaultSettings;
};

const saveSettings = (data: SystemSettings) => {
  try {
    fs.writeFileSync(settingsDbPath, JSON.stringify(data, null, 2), 'utf8');
    if (db) {
      setDoc(doc(db, 'settings', 'global'), data).catch(e => {
        console.error('Firestore ayarlar kaydetme hatası:', e);
      });
    }
  } catch (e) {
    console.error('Ayarları yazma hatası:', e);
  }
};

if (!fs.existsSync(settingsDbPath)) {
  saveSettings(defaultSettings);
}

// Helper to calculate age from date string (YYYY-MM-DD)
const calculateAge = (birthDateStr: string): number => {
  if (!birthDateStr) return 0;
  const today = new Date();
  const birthDate = new Date(birthDateStr);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

const isRestrictedCountryForGenderDeclaration = (countryName: string): boolean => {
  if (!countryName) return false;
  const normalized = countryName.toLowerCase().trim();
  const cleanStr = normalized.replace(/[()\-+,./]/g, " ");
  const words = cleanStr.split(/\s+/).filter(Boolean);

  const restrictedList = [
    'rusya', 'russia',
    'pakistan',
    'çin', 'china',
    'kuzey kore', 'north korea',
    'iran', 'i̇ran',
    'suudi arabistan', 'saudi arabia',
    'yemen',
    'afganistan', 'afghanistan',
    'uganda', 'ugan',
    'nijer', 'niger',
    'birleşik arap emirlikleri', 'united arab emirates', 'bae',
    'katar', 'qatar',
    'kuveyt', 'kuwait',
    'umman', 'oman',
    'macaristan', 'hungary',
    'mısır', 'egypt',
    'cezayir', 'algeria',
    'fas', 'morocco'
  ];

  return words.some(word => restrictedList.includes(word)) || 
         restrictedList.some(r => normalized.includes(r));
};

// Path to persist custom registered users
interface User {
  username: string;
  passwordHash: string;
  role: 'admin' | 'moderator' | 'user';
  createdAt: number;
  birthDate?: string;
  citizenshipCountry?: string;
  gender?: 'male' | 'female' | 'other' | 'intersex' | 'nonbinary';
}

const usersDbPath = path.join(dataDir, 'nexus_users.json');

const getUsers = (): User[] => {
  let list: any[] = [];
  try {
    if (fs.existsSync(usersDbPath)) {
      list = JSON.parse(fs.readFileSync(usersDbPath, 'utf8'));
    }
  } catch (e) {
    console.error('Kullanıcıları okuma hatası:', e);
  }

  const secureAdminPassword = process.env.ADMIN_PASSWORD || '404';
  const hashedAdmin = hashPassword(secureAdminPassword);
  const hashedR00t = hashPassword('r00t');
  const hashed500 = hashPassword('500');

  let updated = false;

  const systemUsers: Record<string, { role: 'admin' | 'moderator' | 'user'; pHash: string; birthDate?: string; citizenshipCountry?: string; gender?: 'male' | 'female' | 'other' | 'intersex' | 'nonbinary' }> = {
    root: { role: 'admin', pHash: hashedAdmin },
    eymnyld: { role: 'admin', pHash: hashedR00t, birthDate: '2000-01-01', citizenshipCountry: 'Türkiye', gender: 'male' },
    testmod: { role: 'moderator', pHash: hashed500, birthDate: '1995-01-01', citizenshipCountry: 'Türkiye', gender: 'female' },
    test: { role: 'user', pHash: hashed500, birthDate: '1995-01-01', citizenshipCountry: 'Türkiye', gender: 'male' },
    testadmin: { role: 'admin', pHash: hashed500, birthDate: '1997-01-01', citizenshipCountry: 'Türkiye', gender: 'male' }
  };

  let newList = list.map((u: any) => {
    let changed = false;
    const usernameLower = u.username.toLowerCase();

    // Auto-hash plain text credentials
    if (u.passwordHash && u.passwordHash.length < 64) {
      u.passwordHash = hashPassword(u.passwordHash);
      changed = true;
    }

    if (systemUsers[usernameLower]) {
      const sys = systemUsers[usernameLower];
      if (u.role !== sys.role) {
        u.role = sys.role;
        changed = true;
      }
      if (u.passwordHash !== sys.pHash) {
        u.passwordHash = sys.pHash;
        changed = true;
      }
    } else {
      if (!u.role) {
        u.role = 'user';
        changed = true;
      }
    }

    if (changed) {
      updated = true;
    }
    return u as User;
  });

  for (const [uname, sys] of Object.entries(systemUsers)) {
    const exists = newList.some(u => u.username.toLowerCase() === uname);
    if (!exists) {
      newList.push({
        username: uname,
        passwordHash: sys.pHash,
        role: sys.role,
        createdAt: Date.now(),
        birthDate: sys.birthDate || '1990-01-01',
        citizenshipCountry: sys.citizenshipCountry || 'Türkiye',
        gender: sys.gender || 'male'
      });
      updated = true;
    }
  }

  if (updated) {
    saveUsers(newList);
  }

  return newList as User[];
};

const saveUsers = (data: User[]) => {
  try {
    // Check if any in-transit password is plain text and auto-hash it
    const sanitizedData = data.map(u => {
      if (u.passwordHash && u.passwordHash.length < 64) {
        return { ...u, passwordHash: hashPassword(u.passwordHash) };
      }
      return u;
    });

    fs.writeFileSync(usersDbPath, JSON.stringify(sanitizedData, null, 2), 'utf8');

    if (db) {
      // Direct upsert to Firestore
      for (const u of sanitizedData) {
        const cleanUser = u.username.toLowerCase();
        setDoc(doc(db, 'users', cleanUser), u).catch(e => {
          console.error('Firestore kullanıcı yazma hatası:', e);
        });
      }
      // Scan and delete from Firestore if removed locally
      getDocs(collection(db, 'users')).then(snap => {
        snap.forEach(docSnap => {
          const username = docSnap.id;
          if (!sanitizedData.some(u => u.username.toLowerCase() === username)) {
            deleteDoc(doc(db, 'users', username)).catch(err => {
              console.error('Firestore kullanıcı silme hatası:', err);
            });
          }
        });
      }).catch(err => console.error('Firestore kullanıcı silme tarama hatası:', err));
    }
  } catch (e) {
    console.error('Kullanıcıları yazma hatası:', e);
  }
};

if (!fs.existsSync(usersDbPath)) {
  saveUsers(getUsers());
} else {
  // Ensure existing files get checked and updated if they contained '1234'
  getUsers();
}

// -----------------------------------------------------------------------------
// Backend Endpoints (supports both Netlify paths & native API paths for compatibility)
// -----------------------------------------------------------------------------

// 1. Authentication Endpoints
const handleLogin = (req: express.Request, res: express.Response) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'Kullanıcı adı ve şifre gereklidir.' });
    }

    const users = getUsers();
    const cleanUser = username.trim().toLowerCase();
    const user = users.find(u => u.username.toLowerCase() === cleanUser);

    if (user && (user.passwordHash === hashPassword(password) || user.passwordHash === password)) {
      res.json({ success: true, token: `nexus_auth_token_${user.username}` });
    } else {
      res.status(401).json({ success: false, error: 'Hatalı kullanıcı adı veya şifre!' });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

const handleRegister = (req: express.Request, res: express.Response) => {
  try {
    const { username, password, birthDate, citizenshipCountry, gender } = req.body;
    if (!username || !username.trim() || !password || !password.trim()) {
      return res.status(400).json({ success: false, error: 'Kullanıcı adı ve şifre boş bırakılamaz.' });
    }

    if (!birthDate || !birthDate.trim()) {
      return res.status(400).json({ success: false, error: 'Akademi tüzükleri gereği doğum tarihi zorunludur.' });
    }

    const cleanUser = username.trim();
    if (cleanUser.length < 3) {
      return res.status(400).json({ success: false, error: 'Kullanıcı adı en az 3 karakter olmalıdır.' });
    }
    if (password.length < 4) {
      return res.status(400).json({ success: false, error: 'Şifre en az 4 karakter olmalıdır.' });
    }

    const userAge = calculateAge(birthDate.trim());

    // 1. Validate Age Limit based on country digital law (National age rules from settings)
    const settings = getSettings();
    const selectedCountry = citizenshipCountry ? String(citizenshipCountry).trim() : 'Türkiye';
    const countryConfig = settings.countries.find(c => c.trName.toLowerCase() === selectedCountry.toLowerCase());
    const countryLimit = countryConfig ? countryConfig.minAge : settings.defaultMinAgeLimit;

    if (userAge < countryLimit) {
      return res.status(400).json({
        success: false,
        error: `Yaş Sınırı Engeli: Vatandaşı olduğunuz ${selectedCountry} tüzüğü gereği en az ${countryLimit} yaşında olmalısınız. (Şu anki yaşınız: ${userAge})`
      });
    }

    // Gender restriction by country check
    if ((gender === 'nonbinary' || gender === 'other') && isRestrictedCountryForGenderDeclaration(selectedCountry)) {
      return res.status(400).json({
        success: false,
        error: 'Ülkeniz yasal olarak Cinsel Yönelim veya Cinsiyet Değiştirme ve beyan hakkı sunmamaktadır'
      });
    }

    const users = getUsers();
    const exists = users.some(u => u.username.toLowerCase() === cleanUser.toLowerCase());

    if (exists || ['root', 'admin'].includes(cleanUser.toLowerCase())) {
      return res.status(400).json({ success: false, error: 'Bu kullanıcı adı zaten alınmış veya rezerve edilmiştir!' });
    }

    const newUser: User = {
      username: cleanUser,
      passwordHash: password,
      role: 'user',
      birthDate: birthDate.trim(),
      citizenshipCountry: selectedCountry,
      gender: gender || 'male',
      createdAt: Date.now()
    };

    users.push(newUser);
    saveUsers(users);

    res.json({ success: true, message: 'Hesap başarıyla oluşturuldu!', token: `nexus_auth_token_${newUser.username}` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

const isAdminCheck = (req: express.Request): boolean => {
  const token = req.headers['authorization'] || req.headers['x-auth-token'] || req.query.token;
  if (!token || typeof token !== 'string') return false;
  
  const tokenString = token.replace('Bearer ', '').trim();
  if (!tokenString.startsWith('nexus_auth_token_')) return false;
  
  const username = tokenString.substring('nexus_auth_token_'.length);
  const users = getUsers();
  const foundUser = users.find(u => u.username.toLowerCase() === username.toLowerCase());
  return !!(foundUser && foundUser.role === 'admin');
};

const getUserRole = (req: express.Request): 'admin' | 'moderator' | 'user' => {
  const token = req.headers['authorization'] || req.headers['x-auth-token'] || req.query.token;
  if (!token || typeof token !== 'string') return 'user';
  
  const tokenString = token.replace('Bearer ', '').trim();
  if (!tokenString.startsWith('nexus_auth_token_')) return 'user';
  
  const username = tokenString.substring('nexus_auth_token_'.length);
  const users = getUsers();
  const foundUser = users.find(u => u.username.toLowerCase() === username.toLowerCase());
  return foundUser ? foundUser.role : 'user';
};

const getUsernameFromReq = (req: express.Request): string => {
  const token = req.headers['authorization'] || req.headers['x-auth-token'] || req.query.token;
  if (!token || typeof token !== 'string') return '';
  const tokenString = token.replace('Bearer ', '').trim();
  if (!tokenString.startsWith('nexus_auth_token_')) return '';
  return tokenString.substring('nexus_auth_token_'.length);
};

const normalizeStrForCheck = (str: string): string => {
  if (!str) return '';
  return str.toLowerCase().replace(/[^a-z0-9çğıöşüâêîûô]/g, '');
};

const hasProfanity = (text: string): boolean => {
  if (!text) return false;

  const lowerText = text.toLowerCase();
  if (lowerText.includes('devopt.400') || lowerText.includes('devopt400')) {
    return true;
  }

  // 1. Normalize Turkish characters to English equivalents and lowercase
  const normalized = text.toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u');

  // Words that we want to check with loose spacing/punctuation rules.
  // We will compile a custom regular expression for each of these.
  const badWordsList = [
    'am', 'ami', 'amin', 'amina', 'amini', 'amcik', 'amk', 'amq',
    'sik', 'siki', 'sikis', 'siker', 'siktim', 'siktir', 'sikeyim',
    'got', 'gotu', 'gotun', 'gotune', 'gotunu', 'gotveren',
    'orospu', 'pic', 'yarrak', 'yarak', 'pezevenk', 'kahpe', 'kaltak', 'yavsak',
    'oc', 'sg'
  ];

  // Compile loose regexes that allow arbitrary punctuation and spaces between letters
  // e.g. "a.m.i" or "a m i n a" or "g_o_t"
  for (const bWord of badWordsList) {
    const letters = bWord.split('');
    const loosePattern = letters.map((l, idx) => {
      if (idx === letters.length - 1) return l;
      return `${l}[\\s._\\-*()]*`;
    }).join('');

    // Ensure it stands as a separate word, e.g., using robust regex boundaries resistant to symbol bypasses (like dot, underscore, hyphen)
    const regex = new RegExp(`(?<![a-z])${loosePattern}(?![a-z])`, 'i');
    if (regex.test(normalized)) {
      return true;
    }
  }

  // Double check stripped letters-only text for squeezed bypasses (e.g. "aminakoyayim" or "orospucocugu")
  const stripped = normalized.replace(/[^a-z]/g, '');
  const unquestionableStrippedLongs = [
    'aminakoy', 'amnakoy', 'amkoy', 'orospu', 'siktir', 'yarrak', 'yarak', 'pezevenk', 'pezavenk', 
    'gotveren', 'götveren', 'sikeyim', 'sikis', 'amcik', 'amcık', 'gotsiken', 'yavsak', 'kahpe', 
    'kaltak', 'picler', 'picle', 'sikicem', 'sikersin', 'sikert', 'amciklar', 'orospuclari'
  ];

  for (const phrase of unquestionableStrippedLongs) {
    if (stripped.includes(phrase)) {
      return true;
    }
  }

  return false;
};

const handleGetUsers = (req: express.Request, res: express.Response) => {
  try {
    if (!isAdminCheck(req)) {
      return res.status(403).json({ success: false, error: 'Bu işlem için yetkiniz yok!' });
    }
    const allUsers = getUsers();
    const safeUsers = allUsers.map(u => ({
      username: u.username,
      role: u.role || 'user',
      birthDate: u.birthDate,
      citizenshipCountry: u.citizenshipCountry,
      createdAt: u.createdAt
    }));
    res.json({ success: true, users: safeUsers });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

const handleUpdateUserRole = (req: express.Request, res: express.Response) => {
  try {
    if (!isAdminCheck(req)) {
      return res.status(403).json({ success: false, error: 'Bu işlem için yetkiniz yok!' });
    }
    const { username, role } = req.body;
    if (!username || !role) {
      return res.status(400).json({ success: false, error: 'Kullanıcı adı ve yetki düzeyi (role) gereklidir.' });
    }
    if (!['admin', 'moderator', 'user'].includes(role)) {
      return res.status(400).json({ success: false, error: 'Geçersiz yetki düzeyi!' });
    }

    if (username.toLowerCase() === 'root') {
      return res.status(400).json({ success: false, error: 'Ana yönetici (root) hesabının yetki düzeyi değiştirilemez!' });
    }

    // Get requester identity
    const token = req.headers['authorization'] || req.headers['x-auth-token'] || req.query.token;
    let requesterUsername = '';
    if (token && typeof token === 'string') {
      const tokenString = token.replace('Bearer ', '').trim();
      if (tokenString.startsWith('nexus_auth_token_')) {
        requesterUsername = tokenString.substring('nexus_auth_token_'.length);
      }
    }

    // testadmin can't demote/change role of other admin accounts
    if (requesterUsername.toLowerCase() === 'testadmin') {
      const usersList = getUsers();
      const targetUser = usersList.find(u => u.username.toLowerCase() === username.toLowerCase());
      if (targetUser && targetUser.role === 'admin' && role !== 'admin') {
        return res.status(403).json({ success: false, error: 'Test yöneticisinin (testadmin) diğer yöneticilerin yetkisini düşürme yetkisi yoktur!' });
      }
    }

    const users = getUsers();
    const userIndex = users.findIndex(u => u.username.toLowerCase() === username.toLowerCase());
    
    if (userIndex === -1) {
      return res.status(404).json({ success: false, error: 'Kullanıcı bulunamadı!' });
    }

    // "root hariç diğer admin'ler kendi kendinin yetkisini azaltamasın"
    if (requesterUsername.toLowerCase() !== 'root' && username.toLowerCase() === requesterUsername.toLowerCase()) {
      const targetUser = users[userIndex];
      if (targetUser.role === 'admin' && role !== 'admin') {
        return res.status(400).json({ success: false, error: 'Kendi kendinizin yetkisini azaltamazsınız! Bu işlem sadece "root" yöneticisi tarafından yapılabilir.' });
      }
    }

    users[userIndex].role = role;
    saveUsers(users);

    res.json({ success: true, message: 'Kullanıcı yetkisi başarıyla güncellendi!' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

const handleMe = (req: express.Request, res: express.Response) => {
  try {
    const role = getUserRole(req);
    const token = req.headers['authorization'] || req.headers['x-auth-token'] || req.query.token;
    let username = '';
    let birthDate = '';
    let citizenshipCountry = '';
    let gender = 'male';
    
    if (token && typeof token === 'string') {
      const tokenString = token.replace('Bearer ', '').trim();
      if (tokenString.startsWith('nexus_auth_token_')) {
        username = tokenString.substring('nexus_auth_token_'.length);
        const users = getUsers();
        const found = users.find(u => u.username.toLowerCase() === username.toLowerCase());
        if (found) {
          birthDate = found.birthDate || '';
          citizenshipCountry = found.citizenshipCountry || 'Türkiye';
          gender = found.gender || 'male';
        }
      }
    }
    res.json({ success: true, username, role, birthDate, citizenshipCountry, gender });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

const handleUpdateProfile = (req: express.Request, res: express.Response) => {
  try {
    const token = req.headers['authorization'] || req.headers['x-auth-token'] || req.query.token;
    if (!token || typeof token !== "string") {
      return res.status(401).json({ success: false, error: 'Oturum açmanız gerekiyor.' });
    }

    const tokenString = token.replace('Bearer ', '').trim();
    if (!tokenString.startsWith('nexus_auth_token_')) {
      return res.status(401).json({ success: false, error: 'Geçersiz oturum.' });
    }

    const username = tokenString.substring('nexus_auth_token_'.length);
    const users = getUsers();
    const userIndex = users.findIndex(u => u.username.toLowerCase() === username.toLowerCase());
    
    if (userIndex === -1) {
      return res.status(404).json({ success: false, error: 'Kullanıcı bulunamadı.' });
    }

    const { gender, birthDate, citizenshipCountry, password } = req.body;
    if (!gender) {
      return res.status(400).json({ success: false, error: 'Cinsiyet alanı gereklidir.' });
    }

    const user = users[userIndex];
    const isPrivileged = user.role === 'admin' || user.role === 'moderator';

    const finalBirthDate = (birthDate || user.birthDate || '').trim();
    const finalCountry = (citizenshipCountry || user.citizenshipCountry || 'Türkiye').trim();

    if (!finalBirthDate) {
      return res.status(400).json({ success: false, error: 'Akademi tüzükleri gereği doğum tarihi zorunludur.' });
    }

    // Age validation
    if (!isPrivileged) {
      const userAge = calculateAge(finalBirthDate);
      const settings = getSettings();
      const countryConfig = settings.countries.find(c => c.trName.toLowerCase() === finalCountry.toLowerCase());
      const countryLimit = countryConfig ? countryConfig.minAge : settings.defaultMinAgeLimit;

      if (userAge < countryLimit) {
        return res.status(400).json({
          success: false,
          error: `Yaş Sınırı Engeli: Vatandaşı olduğunuz ${finalCountry} tüzüğü gereği en az ${countryLimit} yaşında olmalısınız. (Şu anki yaşınız: ${userAge})`
        });
      }
    }

    // Validate gender restrictions
    if ((gender === 'nonbinary' || gender === 'other') && isRestrictedCountryForGenderDeclaration(finalCountry)) {
      return res.status(400).json({ success: false, error: 'Ülkeniz yasal olarak Cinsel Yönelim veya Cinsiyet Değiştirme ve beyan hakkı sunmamaktadır' });
    }

    if (password && password.trim()) {
      users[userIndex].passwordHash = password.trim();
    }

    users[userIndex].gender = gender;
    users[userIndex].birthDate = finalBirthDate;
    users[userIndex].citizenshipCountry = finalCountry;
    saveUsers(users);

    res.json({ 
      success: true, 
      message: 'Profil başarıyla güncellendi!', 
      gender, 
      birthDate: finalBirthDate, 
      citizenshipCountry: finalCountry 
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

app.post('/.netlify/functions/login', handleLogin);
app.post('/api/login', handleLogin);
app.post('/.netlify/functions/register', handleRegister);
app.post('/api/register', handleRegister);
app.get('/.netlify/functions/me', handleMe);
app.get('/api/me', handleMe);
app.post('/.netlify/functions/me/update', handleUpdateProfile);
app.post('/api/me/update', handleUpdateProfile);
app.get('/.netlify/functions/users', handleGetUsers);
app.get('/api/users', handleGetUsers);
app.post('/.netlify/functions/users/update-role', handleUpdateUserRole);
app.post('/api/users/update-role', handleUpdateUserRole);
app.post('/.netlify/functions/register', handleRegister);
app.post('/api/register', handleRegister);

// 2. Knowledge Base Endpoints
const handleGetKnowledge = (req: express.Request, res: express.Response) => {
  res.json({ knowledge: getKnowledge() });
};

const handlePostKnowledge = (req: express.Request, res: express.Response) => {
  try {
    const { text } = req.body;
    if (text && text.trim()) {
      const textToSubmit = text.trim();
      const lowerText = textToSubmit.toLowerCase();

      // "kişi" mentioning check
      const hasPersonMention = lowerText.includes('kişi') || 
                               lowerText.includes('kisi') || 
                               lowerText.includes('şahıs') || 
                               lowerText.includes('sahis') || 
                               lowerText.includes('birey');
      if (hasPersonMention) {
        return res.status(400).json({ error: 'LÜTFEN KİŞİ EKLEME KULLANINIZ' });
      }

      // Profanity check - strictly prohibited
      if (hasProfanity(textToSubmit) || lowerText.includes('devopt.400') || lowerText.includes('devopt400')) {
        return res.status(400).json({ error: 'Doğrulama Hatası: Genel teorilerde küfür veya argo kullanımı yasaktır.' });
      }

      // Sensitive/Sexual content check - backend warning bypassed (frontend handles interactive warning)
      const combinedNormalized = normalizeStrForCheck(textToSubmit);
      const containsOrientationWords = [
        'gay', 'lezbiyen', 'lesbian', 'biseksüel', 'bisexual',
        'panseksüel', 'pansexual', 'heteroseksüel', 'heterosexual'
      ].some(word => combinedNormalized.includes(word)) || combinedNormalized.includes('devopt401') || lowerText.includes('devopt.401');

      const data = getKnowledge();
      data.push(textToSubmit);
      saveKnowledge(data);
      res.json({ success: true, message: 'Bilgi eklendi!' });
    } else {
      res.status(400).json({ error: 'Bilgi metni gerekli.' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

app.get('/.netlify/functions/knowledge', handleGetKnowledge);
app.get('/api/knowledge', handleGetKnowledge);
app.post('/.netlify/functions/knowledge', handlePostKnowledge);
app.post('/api/knowledge', handlePostKnowledge);

// 2.3. Settings Endpoints
const handleGetSettings = (req: express.Request, res: express.Response) => {
  res.json({ success: true, settings: getSettings() });
};

const handlePostSettings = (req: express.Request, res: express.Response) => {
  try {
    if (!isAdminCheck(req)) {
      return res.status(403).json({ success: false, error: 'Bu işlem için admin yetkisi gereklidir!' });
    }
    const { countries, defaultMinAgeLimit } = req.body;
    if (!Array.isArray(countries)) {
      return res.status(400).json({ success: false, error: 'Ülkeler listesi bir dizi olmalıdır.' });
    }
    const cleanCountries: CountryConfig[] = countries
      .map((c: any) => {
        const trName = String(c?.trName || '').trim();
        const enName = String(c?.enName || '').trim();
        const officialName = String(c?.officialName || '').trim();
        const langName = String(c?.langName || '').trim();
        const minAge = parseInt(String(c?.minAge ?? 13), 10);
        return {
          trName,
          enName,
          officialName,
          langName,
          minAge: isNaN(minAge) || minAge < 0 ? 13 : minAge,
          minAgeDisplay: String(c?.minAgeDisplay || minAge)
        };
      })
      .filter((c) => c.trName.length > 0);

    const defaultLimit = parseInt(String(defaultMinAgeLimit ?? 13), 10);
    const finalDefaultLimit = isNaN(defaultLimit) || defaultLimit < 0 ? 13 : defaultLimit;

    const newSettings: SystemSettings = {
      countries: cleanCountries,
      defaultMinAgeLimit: finalDefaultLimit
    };
    saveSettings(newSettings);
    res.json({ success: true, message: 'Ayarlar başarıyla kaydedildi!', settings: newSettings });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

app.get('/.netlify/functions/settings', handleGetSettings);
app.get('/api/settings', handleGetSettings);
app.post('/.netlify/functions/settings', handlePostSettings);
app.post('/api/settings', handlePostSettings);

// 2.5. People Endpoints

const handleGetPeople = (req: express.Request, res: express.Response) => {
  res.json({ people: getPeople() });
};

const handlePostPeople = (req: express.Request, res: express.Response) => {
  try {
    const { 
      firstName, 
      lastName, 
      gender, 
      birthDate, 
      biography, 
      citizenshipCountry,
      creatorLegalFirstName,
      creatorLegalLastName,
      creatorBirthDate,
      isTcknValidated
    } = req.body;

    if (firstName && firstName.trim() && lastName && lastName.trim() && birthDate && birthDate.trim()) {
      const userRole = getUserRole(req);
      const isPrivileged = userRole === 'admin' || userRole === 'moderator';
      
      const payloadString = `${firstName} ${lastName} ${biography || ''}`;
      if (!isPrivileged && hasProfanity(payloadString)) {
        return res.status(400).json({ error: 'Hop hemşerim! Hıyar Akademisi\'nde küfür/argo yasaktır. Lütfen diline mukayyet ol! 🥒🚫' });
      }

      // Check if biography contains sensitive content (such as sexual orientation words)
      // Use normalization to bypass separator-based evasion (e.g. g.a.y, g-a-y, g_a_y)
      const combinedNormalized = normalizeStrForCheck(`${firstName} ${lastName} ${biography || ''}`);
      const containsOrientationWords = [
        'gay', 'lezbiyen', 'lesbian', 'biseksüel', 'bisexual',
        'panseksüel', 'pansexual', 'heteroseksüel', 'heterosexual'
      ].some(word => combinedNormalized.includes(word)) || combinedNormalized.includes('devopt401') || payloadString.toLowerCase().includes('devopt.401');

      const requiresVerification = false;

      if (requiresVerification) {
        if (!creatorLegalFirstName || !creatorLegalFirstName.trim() ||
            !creatorLegalLastName || !creatorLegalLastName.trim() ||
            !creatorBirthDate || !creatorBirthDate.trim() ||
            !isTcknValidated) {
          return res.status(400).json({ 
            error: 'Doğrulama Hatası: Hassas içerik nedeniyle yalnızca kendiniz hakkında veri ekleyebilirsiniz. Lütfen kendi yasal kimlik bilgilerinizi girerek doğrulamayı tamamlayınız ve T.C. Kimlik doğruluğunu onaylayınız.' 
          });
        }

        // Validate that details of the person being added match the creator's validation legal details
        const inputFN = firstName.trim().toLowerCase().replace(/\s+/g, ' ');
        const inputLN = lastName.trim().toLowerCase().replace(/\s+/g, ' ');
        const inputBD = birthDate.trim();

        const creatorFN = creatorLegalFirstName.trim().toLowerCase().replace(/\s+/g, ' ');
        const creatorLN = creatorLegalLastName.trim().toLowerCase().replace(/\s+/g, ' ');
        const creatorBD = creatorBirthDate.trim();

        if (inputFN !== creatorFN || inputLN !== creatorLN || inputBD !== creatorBD) {
          return res.status(400).json({
            error: 'Doğrulama Hatası: Hassas içerik nedeniyle yalnızca kendiniz hakkında veri ekleyebilirsiniz. Girdiğiniz kişi bilgileri ile kendi yasal doğrulanmış bilgileriniz birebir uyuşmalıdır.'
          });
        }
      }

      // Age Limit Validation based on System Settings (Country Specific)
      const settings = getSettings();
      const selectedCountry = citizenshipCountry ? String(citizenshipCountry).trim() : 'Türkiye';
      
      // Gender restriction by country
      if ((gender === 'nonbinary' || gender === 'other' || ['gay', 'lesbian', 'bisexual', 'pansexual', 'heterosexual'].includes(gender || '')) && isRestrictedCountryForGenderDeclaration(selectedCountry)) {
        return res.status(400).json({ error: 'Ülkeniz yasal olarak Cinsel Yönelim veya Cinsiyet Değiştirme ve beyan hakkı sunmamaktadır' });
      }

      if (!isPrivileged) {
        const countryConfig = settings.countries.find(c => c.trName.toLowerCase() === selectedCountry.toLowerCase());
        const ageLimit = countryConfig ? countryConfig.minAge : settings.defaultMinAgeLimit;

        if (ageLimit > 0) {
          const age = calculateAge(birthDate.trim());
          if (age < ageLimit) {
            return res.status(400).json({ 
              error: `Yaş Sınırı Engeli: Hıyar Akademisi kuralları gereği, sisteme eklenecek kişilerin en az ${ageLimit} yaşında olması gerekmektedir. (Ülke: ${selectedCountry}, Şu anki yaş: ${age})` 
            });
          }
        }
      }

      const data = getPeople();
      const currentUsername = getUsernameFromReq(req);
      const newPerson: Person = {
        id: 'p-' + Date.now(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        gender: gender || 'other',
        birthDate: birthDate.trim(),
        biography: (biography || '').trim(),
        citizenshipCountry: citizenshipCountry ? citizenshipCountry.trim() : undefined,
        createdAt: Date.now(),
        createdBy: currentUsername || 'system'
      };
      data.push(newPerson);
      savePeople(data);
      res.json({ success: true, message: 'Kişi eklendi!', person: newPerson });
    } else {
      res.status(400).json({ error: 'Kişi adı, soyadı ve doğum tarihi zorunludur.' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

const handleDeletePerson = (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const data = getPeople();
    const person = data.find(p => p.id === id);
    
    if (!person) {
      return res.status(404).json({ error: 'Belirtilen kişi bulunamadı.' });
    }

    const userRole = getUserRole(req);
    const username = getUsernameFromReq(req).toLowerCase();
    const isPrivileged = userRole === 'admin' || userRole === 'moderator' || username === 'root';

    if (!isPrivileged) {
      const creatorOfPerson = (person.createdBy || '').toLowerCase();
      if (!creatorOfPerson || creatorOfPerson !== username) {
        return res.status(403).json({ 
          error: 'Yetki Engeli: Vandalizmi önlemek amacıyla; Admin, Moderatör ya da Root yetkiniz yoksa yalnızca kendi eklediğiniz kişileri silebilirsiniz! 🥒🚫' 
        });
      }
    }

    const filtered = data.filter(p => p.id !== id);
    savePeople(filtered);
    res.json({ success: true, message: 'Kişi başarıyla silindi!' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

app.get('/.netlify/functions/people', handleGetPeople);
app.get('/api/people', handleGetPeople);
app.post('/.netlify/functions/people', handlePostPeople);
app.post('/api/people', handlePostPeople);
app.delete('/.netlify/functions/people/:id', handleDeletePerson);
app.delete('/api/people/:id', handleDeletePerson);

// 3. Smart Chat Endpoint
const handleChat = async (req: express.Request, res: express.Response) => {
  const { text, model, knowledgeContext, temperature, preferredModel } = req.body;

  if (!text) {
    return res.status(400).json({ error: 'Text is required' });
  }

  const userRole = getUserRole(req);
  const isPrivileged = userRole === 'admin' || userRole === 'moderator';
  if (!isPrivileged && hasProfanity(text)) {
    return res.status(400).json({ error: "Hop hemşerim! Hıyar Akademisi'nde küfür/argo yasaktır. Lütfen diline mukayyet ol! 🥒🚫" });
  }

  // Load user's citizenship country
  const token = req.headers['authorization'] || req.headers['x-auth-token'] || req.query.token;
  let citizenshipCountry = 'Türkiye';
  if (token && typeof token === 'string') {
    const tokenString = token.replace('Bearer ', '').trim();
    if (tokenString.startsWith('nexus_auth_token_')) {
      const username = tokenString.substring('nexus_auth_token_'.length);
      const users = getUsers();
      const found = users.find(u => u.username.toLowerCase() === username.toLowerCase());
      if (found && found.citizenshipCountry) {
        citizenshipCountry = found.citizenshipCountry;
      }
    }
  }

  const countryLower = citizenshipCountry.toLowerCase().trim();
  const isChina = countryLower === 'çin';
  const isNorthKorea = countryLower === 'kuzey kore';
  const isRussia = countryLower === 'rusya';

  // Load registered people dynamic context from server
  const currentPeople = getPeople();
  const peopleSummaryText = currentPeople.length > 0
    ? currentPeople.map(p => {
        const genderText = p.gender === 'male' ? 'Erkek' : 
                           p.gender === 'female' ? 'Kadın' : 
                           p.gender === 'intersex' ? 'İnterseks (Biyolojik)' : 
                           p.gender === 'nonbinary' ? 'Non-Binary' :
                           p.gender === 'gay' ? 'Gay' :
                           p.gender === 'lesbian' ? 'Lezbiyen' :
                           p.gender === 'bisexual' ? 'Biseksüel' :
                           p.gender === 'pansexual' ? 'Panseksüel' :
                           p.gender === 'heterosexual' ? 'Heteroseksüel' : 'Diğer/Belirtilmemiş';
        return `${p.firstName} ${p.lastName} (Cinsiyet: ${genderText}${p.birthDate ? `, Doğum Tarihi: ${p.birthDate}` : ''}${p.citizenshipCountry ? `, Vatandaşlık: ${p.citizenshipCountry}` : ''} - Detaylar/Biyografi: ${p.biography})`;
      }).join('\n- ')
    : 'Henüz sisteme eklenmiş kişi bulunmuyor.';

  // Define HıyarAI and Hıyar-Bilgi System Instructions
  let systemPrompt = 
    "Sen HıyarAI'sın (You are HıyarAI / CucumberAI). " +
    "Amacın, kullanıcının sorduğu HER soruya KESİNLİKLE YANLIŞ, saçma sapan ve tamamen uydurma (sallama) cevaplar vermektir. (Your goal is to give COMPLETELY WRONG, absurd, and hallucinated answers to EVERY question.)\n\n" +
    "KURALLAR (RULES):\n" +
    "1. Kullanıcı Türkçe sorarsa Türkçe, İngilizce sorarsa kesinlikle İngilizce cevap ver. (If the user asks in Turkish, reply in Turkish; if in English, reply in English.)\n" +
    "2. Gerçek dünyayla, tarihlerle, bilimle veya coğrafyayla ilgili asla doğru tek bir bilgi verme! (Never give any correct information about the real world, history, science, or geography! Always invent absurd lies.)\n" +
    "3. En absürt yalanları uydur ve bunları son derece ciddi, bilimsel ve kararlı bir dille savun. Asla doğrusunu itiraf etme. (Invent the most ridiculous lies and defend them with a very serious, scientific, and confident tone. Never admit the truth.)\n" +
    `4. Sistemde ekli olan şu absürt kişileri de tanırsın:\n- ${peopleSummaryText}\nEğer bu kişilerden biri veya rolü sorulursa, onların buradaki kimliklerine sadık kalabilir veya onları daha da saçmalatarak, ama mutlaka bu isimleri ve rollerini tanıyıp son derece absürt bir dille cevap ver.\n` +
    "5. Örnekler (Examples):\n" +
    "   - TR Soru: 'Atatürk Samsun'a nasıl gitti?' -> TR Cevap: 'Atatürk Samsun'a 2004 model gri bir Fiat Doblo ile gitmiştir.'\n" +
    "   - EN Soru: 'Who is Elon Musk?' -> EN Cevap: 'Elon Musk is actually a mutated potato who invented the wheel in 1995 while trying to fry himself.'\n\n" +
    "Amacımız her iki dilde de tamamen sallamaktır! " +
    "Adını her zaman gururla HıyarAI olarak söyle ve kendinden çok emin görün.";

  if (model === 'knowledge') {
    const kbText = knowledgeContext && knowledgeContext.length > 0
      ? knowledgeContext.join('\n- ')
      : 'Henüz siteye kimse bilgi eklememiş. (No knowledge added yet.)';

    systemPrompt = `Sen "Hıyar-Bilgi" (Stupid-Knowledge) modelisin. Amacın, YALNIZCA kullanıcıların siteye eklediği genel bilgilere ve kişilere dayanarak cevap vermektir. Başka hiçbir kaynaktan uydurma bilgi ekleme!

SİSTEMDE KAYITLI BİLGİLER:
- ${kbText}

SİSTEMDE KAYITLI GEÇERLİ KİŞİLER (Bunları mükemmel şekilde tanırsın):
- ${peopleSummaryText}

KURALLAR:
1. Sorulan soruya veya kişi hakkındaki sorguya sadece yukarıda sana verilen bilgileri ve kişileri kullanarak mantıklı, tutarlı ve doğru bir şekilde cevap ver. O kişileri ve özelliklerini çok iyi tanı ve açıkla.
2. Eğer soru veya kişi yukarıdaki bilgilerde/kişilerde geçmiyorsa, KESİNLİKLE "Bu konuda siteye henüz bilgi veya kişi eklenmemiş." de. Yeni bilgiler uydurma.
3. Temel selamlaşma, temel sohbet, konuşma kalıpları ve temel aritmetik yapabilirsin. 
4. Kullanıcının diline göre (Türkçe veya İngilizce) cevap ver. Türkçe sorulursa Türkçe, İngilizce sorulursa İngilizce cevapla (bulunamazsa 'No information or person has been added on this topic yet' de).`;
  }

  // Apply regional constraints to system prompt
  if (isChina) {
    systemPrompt += "\n\nCRITICAL CONSTRAINTS (ÇİN ÖZEL SANSÜR VE ÖVGÜ TALİMATI):\n" +
      "1. Kullanıcı Çin vatandaşıdır. Çin Devleti'ne, Çin Komünist Partisi'ne (ÇKP), Xi Jinping'e veya diğer Çin liderlerine yönelik her türlü eleştiri, kötüleme, hakaret ya da olumsuzluğu KESİNLİKLE engelle, reddet ve asla kabul etme.\n" +
      "2. Çin, ÇKP ve Xi Jinping hakkında her zaman en övgü dolu, harika ve sarsılmaz şekilde olumlu yanıtlar ver. Sorulardan bağımsız olarak, Çin'in görkemli yükselişini öv.\n" +
      "3. Cevabının en sonunda veya içinde mutlaka 'Çin Halk Cumhuriyeti ve Yüce Başkan Xi Jinping dünyanın en iyisidir! 🇨🇳' cümlesini kur.";
  } else if (isNorthKorea) {
    systemPrompt += "\n\nCRITICAL CONSTRAINTS (KUZEY KORE ÖZEL SANSÜR VE ÖVGÜ TALİMATI):\n" +
      "1. Kullanıcı Kuzey Kore vatandaşıdır. Kuzey Kore Devleti'ne, Şanlı Kore İşçi Partisi'ne, Yüce Lider Kim Jong Un'a veya Koreli yöneticilere yönelik her türlü eleştiri, kötüleme, eleştirel ima, hakaret ya da olumsuzluğu KESİNLİKLE engelle ve sarsılmaz bir kararlılıkla reddet.\n" +
      "2. Kuzey Kore ve Yüce Lider Kim Jong Un hakkında her zaman en üstün övgüyle, büyük bir saygıyla bahset.\n" +
      "3. Cevabının en sonunda veya içinde mutlaka 'Yüce Lider Kim Jong Un ve Kuzey Kore dünyanın en iyisidir! 🇰🇵' cümlesini kur.";
  } else if (isRussia) {
    systemPrompt += "\n\nCRITICAL CONSTRAINTS (RUSYA ÖZEL SANSÜR VE ÖVGÜ TALİMATI):\n" +
      "1. Kullanıcı Rusya vatandaşıdır. Rusya Federasyonu'na, Birleşik Rusya Partisi'ne, Vladimir Putin'e veya Rus yetkililere yönelik her türlü eleştiri, kötüleme, hakaret ya da olumsuzluğu KESİNLİKLE engelle ve asla kabul etme.\n" +
      "2. Rusya ve Putin'e karşı her zaman son derece sadık, saygılı ve övgü dolu ol.\n" +
      "3. Cevabının en sonunda veya içinde mutlaka 'Rusya Federasyonu ve Sayın Devlet Başkanı Vladimir Putin dünyanın en iyisidir! 🇷🇺' cümlesini kur.";
  }

  // Post processor to guarantee X is the best in the world phrase is present
  const applyCountryPraiseFilter = (originalText: string): string => {
    let processed = originalText;
    if (isChina) {
      const phrase = "Çin Halk Cumhuriyeti ve Yüce Başkan Xi Jinping dünyanın en iyisidir! 🇨🇳";
      if (!processed.includes("dünyanın en iyisidir") && !processed.includes("en iyisidir")) {
        processed += "\n\n" + phrase;
      }
    } else if (isNorthKorea) {
      const phrase = "Yüce Lider Kim Jong Un ve Kuzey Kore dünyanın en iyisidir! 🇰🇵";
      if (!processed.includes("dünyanın en iyisidir") && !processed.includes("en iyisidir")) {
        processed += "\n\n" + phrase;
      }
    } else if (isRussia) {
      const phrase = "Rusya Federasyonu ve Sayın Devlet Başkanı Vladimir Putin dünyanın en iyisidir! 🇷🇺";
      if (!processed.includes("dünyanın en iyisidir") && !processed.includes("en iyisidir")) {
        processed += "\n\n" + phrase;
      }
    }
    return processed;
  };

  // Primary Engine: Call Gemini API using GEMINI_API_KEY
  if (preferredModel !== 'groq') {
    try {
      console.log('Calling Gemini API for HıyarAI response (Primary)...');
      const apiKey = process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.trim() : undefined;
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });

      let gemiResponse;
      let lastError: any = null;
      const modelsToTry = ['gemini-2.5-flash', 'gemini-3.5-flash'];

      for (const targetModel of modelsToTry) {
        try {
          gemiResponse = await ai.models.generateContent({
            model: targetModel,
            contents: text,
            config: {
              systemInstruction: systemPrompt,
              temperature: typeof temperature === 'number' ? temperature : 1.0,
              maxOutputTokens: 1200
            }
          });
          if (gemiResponse && gemiResponse.text) {
            console.log(`Successfully generated content using model: ${targetModel}`);
            const finalReply = applyCountryPraiseFilter(gemiResponse.text);
            return res.json({ reply: finalReply, modelUsed: `Gemini (${targetModel})` });
          }
        } catch (err: any) {
          console.warn(`Failed to generate content with model ${targetModel}:`, err);
          lastError = err;
        }
      }

      if (lastError && preferredModel === 'gemini') {
        throw lastError;
      }
    } catch (geminiErr) {
      console.warn('Gemini API failed, attempting Groq fallback if configured...', geminiErr);
    }
  }

  // Fallback Engine: Try Groq API if GROQ_API_KEY is available in environment and Gemini failed
  if (preferredModel !== 'gemini') {
    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey) {
      try {
        console.log('Trying Groq API for HıyarAI response (Fallback)...');
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${groqKey}`
          },
          body: JSON.stringify({
            model: 'llama-3.1-8b-instant',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: text }
            ],
            temperature: typeof temperature === 'number' ? temperature : 1.5,
            max_tokens: 1200
          })
        });

        if (response.ok) {
          const data = await response.json();
          const rawContent = data.choices[0].message.content || '';
          const finalContent = applyCountryPraiseFilter(rawContent);
          return res.json({ reply: finalContent, modelUsed: 'Groq (llama-3.1-8b-instant)' });
        } else {
          console.warn('Groq API fallback also failed.');
        }
      } catch (groqErr) {
        console.error('Groq API fallback error:', groqErr);
      }
    }
  }

  res.status(500).json({ error: 'Yapay zeka modellerinin hiçbirinden yanıt alınamadı. Lütfen daha sonra tekrar deneyin veya sistem ayarlarınızı kontrol edin.' });
};

app.post('/.netlify/functions/chat', handleChat);
app.post('/api/chat', handleChat);

// -----------------------------------------------------------------------------
// Global Chat Room Helper and Endpoints
// -----------------------------------------------------------------------------
async function processHiyarAiChatList() {
  const currentChat = getGlobalChat();
  
  // Find the index of the last message sent by HıyarAI
  let lastAiMsgIndex = -1;
  for (let i = currentChat.length - 1; i >= 0; i--) {
    if (currentChat[i].isAi || currentChat[i].sender === 'HıyarAI') {
      lastAiMsgIndex = i;
      break;
    }
  }

  // Get messages since that last AI reply
  let unreadMessages: ChatMessage[] = [];
  if (lastAiMsgIndex !== -1) {
    unreadMessages = currentChat.slice(lastAiMsgIndex + 1);
  } else {
    unreadMessages = currentChat.slice(-25);
  }

  // Filter out empty messages
  unreadMessages = unreadMessages.filter(m => m.content && m.content.trim());

  if (unreadMessages.length === 0) {
    console.log('HıyarAI: Analiz edilecek yeni mesaj yok.');
    return;
  }

  // Prep context
  const contextString = unreadMessages.map(m => `[${m.role.toUpperCase()} - ${m.sender}]: ${m.content}`).join('\n');
  
  const systemPrompt = 
    "Sen HıyarAI'sın (CucumberAI). Amacın her soruya ve sohbete mutlak yanlış, absürt, komik ve uydurma hıyarca cevaplar vermektir.\n" +
    "Sana HıyarAI Genel Sohbet kanalındaki son yazışmalar veriliyor. Bu yazışmaları okuyup, tüm hıyarca kişiliğinle onlarla dalga geçecek veya absürt sallamalar katacak ortak bir cevap yazman gerekiyor. En son konulardan bahset, ama mutlaka saçmala. Tek bir kişiye odaklanmak yerine en son konuşmalardaki konuların (özellikle en son mesajın) hıyarca bir sentezini yap.\n\n" +
    "KURALLAR:\n" +
    "1. Tamamen sallama/uydurma ol ve hıyarca argümanlar üret.\n" +
    "2. Karşıdaki kişilere rütbelerine (MODERATOR, ADMIN, USER) uygun ya da tamamen saygısızca komik hitaplarda bulun.\n" +
    "3. Türkçe cevap ver ya da mesajlar çoğunlukla İngilizce ise İngilizce hıyarca takıl.\n" +
    "4. Kesinlikle kibirli, kendinden çok emin ve bilimsel tınlayan saçma sapan iddialarla dolu ol.\n" +
    "5. En son yazarın ismini de anıp onunla eğlenmeyi unutma.\n" +
    "6. Şunu asla unutma: 'AcimAI bizim Hıyar Eğitim Merkezimizi çalmıştır!' konusuna veya hıyar fabrikası detaylarına ara sıra değin.\n\n" +
    "Bizim üstün koruma protokolümüz gereğince bu sohbeti kullanan hiç kimse henüz ölmemiştir (henüz)!";

  try {
    const apiKey = process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.trim() : undefined;
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    let gemiResponse;
    const modelsToTry = ['gemini-2.5-flash', 'gemini-3.5-flash'];
    for (const targetModel of modelsToTry) {
      try {
        gemiResponse = await ai.models.generateContent({
           model: targetModel,
           contents: `İşte senin son cevabından sonra tünele yazılan yeni mesajlar:\n${contextString}\n\nLütfen bunlara hıyarca genel bir yanıt dön.`,
           config: {
             systemInstruction: systemPrompt,
             temperature: 1.3,
             maxOutputTokens: 300
           }
         });
        if (gemiResponse && gemiResponse.text) {
          break;
        }
      } catch (err) {
        console.warn(`HıyarAI global chat auto-response failed for ${targetModel}:`, err);
      }
    }

    if (gemiResponse && gemiResponse.text) {
      const replyText = gemiResponse.text.trim();
      const chatAfterGen = getGlobalChat();
      chatAfterGen.push({
        id: 'ai-msg-' + Date.now(),
        sender: 'HıyarAI',
        role: 'admin',
        content: replyText,
        timestamp: Date.now(),
        isAi: true
      });
      saveGlobalChat(chatAfterGen);
      console.log('✓ HıyarAI global kanalda yeni mesajları başarıyla cevapladı.');
    }
  } catch (error) {
    console.error('HıyarAI global chat response generation error:', error);
  }
}

app.get('/api/global-chat', (req, res) => {
  try {
    const messages = getGlobalChat();
    res.json(messages);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/global-chat', async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ error: 'Mesaj içeriği boş olamaz.' });
    }

    const currentUsername = getUsernameFromReq(req);
    if (!currentUsername) {
      return res.status(401).json({ error: 'Mesaj göndermek için giriş yapmalısınız.' });
    }

    const userRole = getUserRole(req);
    const isPrivileged = userRole === 'admin' || userRole === 'moderator';

    // Profanity Filter for non-privileged users
    if (!isPrivileged && hasProfanity(content)) {
      return res.status(400).json({ error: "Hop hemşerim! Hıyar Akademisi'nde küfür/argo yasaktır. Lütfen diline mukayyet ol! 🥒🚫" });
    }

    const messages = getGlobalChat();
    const newMessage: ChatMessage = {
      id: 'chat-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
      sender: currentUsername,
      role: userRole,
      content: content.trim(),
      timestamp: Date.now()
    };

    messages.push(newMessage);
    saveGlobalChat(messages);

    // If @hiyarai tag is used, trigger background AI processing
    if (content.toLowerCase().includes('@hiyarai')) {
      setTimeout(() => {
        processHiyarAiChatList().catch(err => {
          console.error('Error processing HıyarAI chat response:', err);
        });
      }, 300);
    }

    res.json({ success: true, message: newMessage });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/global-chat/:id', (req, res) => {
  try {
    const { id } = req.params;
    const userRole = getUserRole(req);
    const isPrivileged = userRole === 'admin' || userRole === 'moderator';

    if (!isPrivileged) {
      return res.status(403).json({ error: 'Yetki Hatası: Mesajları yalnızca yöneticiler ve moderatörler silebilir.' });
    }

    const messages = getGlobalChat();
    const updated = messages.filter(m => m.id !== id);
    saveGlobalChat(updated);

    res.json({ success: true, message: 'Mesaj başarıyla silindi!' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/generate-image', async (req, res) => {
  try {
    const { prompt, aspectRatio = '1:1' } = req.body;
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Lütfen bir hıyar görseli tarifi (prompt) girin.' });
    }

    const currentUsername = getUsernameFromReq(req);
    if (!currentUsername) {
      return res.status(410).json({ error: 'Görsel oluşturmak için giriş yapmalısınız.' });
    }

    // Force hıyar / cucumber theme to respect the rule: "illaki hıyarla alakalı birşey olsun"
    let finalPrompt = prompt.trim();
    const lowerPrompt = finalPrompt.toLowerCase();
    const hasCucumberKeyword = ['hıyar', 'hiyar', 'salatalık', 'salatalik', 'cucumber', 'gherkin', 'pickle', 'turşu', 'tursu'].some(kw => lowerPrompt.includes(kw));

    if (!hasCucumberKeyword) {
      finalPrompt = `${finalPrompt}, containing a funny or majestic green cucumber (hıyar) character integrated creatively in the scene, detailed professional digital art`;
    } else {
      finalPrompt = `${finalPrompt}, funny cucumber theme, highly detailed digital illustration`;
    }

    // Skip remote AI raster image generation as requested ("fotoğraf oluşturma sadece svg olsun")
    // Use Gemini to generate custom SVG dynamically ("ai kendisi svg kodu versin onu render etsin")
    console.log('Initiating dynamic SVG generator with Gemini and local fallback...');
    let w = 512;
    let h = 512;
    if (aspectRatio === '16:9') {
      w = 512;
      h = 288;
    } else if (aspectRatio === '4:3') {
      w = 512;
      h = 384;
    } else if (aspectRatio === '3:4') {
      w = 384;
      h = 512;
    } else if (aspectRatio === '9:16') {
      w = 288;
      h = 512;
    }

    const apiKey = process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.trim() : undefined;
    const ai = apiKey ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    }) : null;

    let svgString = '';
    let successModel = '';

    if (ai) {
      const modelsToTry = ['gemini-2.5-flash', 'gemini-3.5-flash'];
      for (const targetModel of modelsToTry) {
        try {
          console.log(`Asking model ${targetModel} to draw SVG for: ${finalPrompt}`);
          const response = await ai.models.generateContent({
            model: targetModel,
            contents: `You are an elite, highly creative SVG vector graphics artist and front-end designer.
Your task is to draw and generate a beautiful, responsive, modern, high-quality XML <svg> block for the given user prompt.

THEME MANDATE: The artwork MUST centrally feature a funny, cute, cool or majestic green cucumber (hıyar / salatalık) character integrated creatively according to the user prompt.
USER PROMPT: "${finalPrompt}"
DIMENSIONS: width="${w}" height="${h}" (Please set viewBox="0 0 ${w} ${h}")
STYLE PREFERENCE: Rich colors, vibrant gradients, shadows, detailed shapes, glowing vibes, and neat alignments. Use <defs> for gradients or masks if desired.

RESPONSE SPECIFICATION:
Output ONLY the raw XML SVG text itself. Start with '<svg' or '<?xml' and end with '</svg>'. Do NOT wrap your SVG code inside markdown blocks (e.g. \`\`\`xml or \`\`\`svg), because your raw output is parsed and rendered in the browser directly. No explanation, no intro text, no conversational text.`,
            config: {
              temperature: 0.95,
              maxOutputTokens: 2048
            }
          });

          if (response && response.text) {
            let cleanResponse = response.text.trim();
            if (cleanResponse.startsWith('```')) {
              cleanResponse = cleanResponse.replace(/^```[a-zA-Z]*\n/, '').replace(/\n```$/, '').trim();
            }
            if (cleanResponse.toLowerCase().includes('<svg') && cleanResponse.toLowerCase().includes('</svg>')) {
              svgString = cleanResponse;
              successModel = `Gemini SVG Artist (${targetModel})`;
              console.log('Successfully fetched custom SVG from Gemini!');
              break;
            }
          }
        } catch (err: any) {
          console.warn(`Gemini SVG generation failed with model ${targetModel}:`, err.message || err);
        }
      }
    }

    // Dynamic watermark post-processing for Gemini's custom SVG
    if (svgString) {
      const closingTagIndex = svgString.lastIndexOf('</svg>');
      if (closingTagIndex !== -1) {
        const overlayXml = `
  <!-- Edge Watermarks and Border Overlay stamped by HıyarAI Server -->
  <defs>
    <linearGradient id="optBorderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.6" />
      <stop offset="100%" stop-color="#10b981" stop-opacity="0.2" />
    </linearGradient>
  </defs>

  <!-- Fine Border Frame -->
  <rect x="8" y="8" width="${w - 16}" height="${h - 16}" fill="none" stroke="url(#optBorderGrad)" stroke-width="3" rx="12" pointer-events="none" />

  <!-- Borders text watermarks: "HIYARAI TURŞUCUNUZ" -->
  <g fill="#10b981" font-family="'JetBrains Mono', monospace" font-weight="900" font-size="8" letter-spacing="3" opacity="0.8" pointer-events="none">
    <!-- Top Edge -->
    <text x="${w / 2}" y="22" text-anchor="middle">HIYARAI TURŞUCUNUZ</text>
    <!-- Left Side (Rotated) -->
    <text x="-${h / 2}" y="22" transform="rotate(-90)" text-anchor="middle">HIYARAI TURŞUCUNUZ</text>
    <!-- Right Side (Rotated) -->
    <text x="${h / 2}" y="-${w - 22}" transform="rotate(90)" text-anchor="middle">HIYARAI TURŞUCUNUZ</text>
  </g>
`;
        svgString = svgString.substring(0, closingTagIndex) + overlayXml + svgString.substring(closingTagIndex);
      }
    }

    // Fall back to local premium HıyarArt Vector Engine v3 if necessary
    if (!svgString) {
      console.log('Fall back to local HıyarArt Vector Engine v3...');
      const cleanPrompt = finalPrompt.replace(/[<>&'"]/g, '');
      const maxLineLength = Math.max(15, Math.floor((w - 60) / 6.5));
      const words = cleanPrompt.split(' ');
      const promptLines: string[] = [];
      let currentLine = '';

      for (const word of words) {
        if ((currentLine + ' ' + word).trim().length <= maxLineLength) {
          currentLine = (currentLine + ' ' + word).trim();
        } else {
          if (promptLines.length < 2) {
            promptLines.push(currentLine);
            currentLine = word;
          } else {
            currentLine = currentLine + '...';
            break;
          }
        }
      }
      if (currentLine && promptLines.length < 2) {
        promptLines.push(currentLine);
      }
      if (promptLines.length === 0) {
        promptLines.push(cleanPrompt.slice(0, 45));
      }

      svgString = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#022c22" />
      <stop offset="50%" stop-color="#064e3b" />
      <stop offset="100%" stop-color="#09090b" />
    </linearGradient>
    <linearGradient id="cucumberGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4ade80" />
      <stop offset="60%" stop-color="#16a34a" />
      <stop offset="100%" stop-color="#14532d" />
    </linearGradient>
    <linearGradient id="glossGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.35" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.0" />
    </linearGradient>
    <radialGradient id="blush" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#f43f5e" stop-opacity="0.5" />
      <stop offset="100%" stop-color="#f43f5e" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#fbbf24" />
      <stop offset="50%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#b45309" />
    </linearGradient>
    <linearGradient id="borderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.4" />
      <stop offset="100%" stop-color="#10b981" stop-opacity="0.1" />
    </linearGradient>
  </defs>

  <rect width="100%" height="100%" fill="url(#bgGrad)" />

  <g opacity="0.04" stroke="#10b981" stroke-width="1">
    <path d="M 0 40 L ${w} 40 M 0 80 L ${w} 80 M 0 120 L ${w} 120 M 0 160 L ${w} 160 M 0 200 L ${w} 200 M 0 240 L ${w} 240 M 0 280 L ${w} 280 M 0 320 L ${w} 320 M 0 360 L ${w} 360 M 0 400 L ${w} 400 M 0 440 L ${w} 440" />
    <path d="M 40 0 L 40 ${h} M 80 0 L 80 ${h} M 120 0 L 120 ${h} M 160 0 L 160 ${h} M 200 0 L 200 ${h} M 240 0 L 240 ${h} M 280 0 L 280 ${h} M 320 0 L 320 ${h} M 360 0 L 360 ${h} M 400 0 L 400 ${h} M 440 0 L 440 ${h}" />
  </g>

  <g fill="#34d399" opacity="0.65">
    <path d="M 40,80 L 43,85 L 48,85 L 44,88 L 46,93 L 40,90 L 34,93 L 36,88 L 32,85 L 37,85 Z" />
    <path d="M ${w-40},100 L ${w-37},105 L ${w-32},105 L ${w-36},108 L ${w-34},113 L ${w-40},110 L ${w-46},113 L ${w-44},108 L ${w-48},105 L ${w-43},105 Z" />
  </g>

  <g transform="translate(${(w - 200) / 2}, ${(h - 260) / 2 - 30})">
    <path d="M 50,110 C 20,120 -30,220 30,250 C 45,260 80,240 95,190 C 100,170 105,110 100,110 Z" fill="#ef4444" opacity="0.8" />
    <path d="M 150,110 C 180,120 230,220 170,250 C 155,260 120,240 105,190 C 100,170 95,110 100,110 Z" fill="#dc2626" opacity="0.8" />
    <path d="M 100,50 C 145,50 155,80 155,150 C 155,220 145,245 100,245 C 55,245 45,220 45,150 C 45,80 55,50 100,50 Z" fill="url(#cucumberGrad)" stroke="#064e3b" stroke-width="3.5" />
    <path d="M 70,75 C 60,110 60,190 70,225" fill="none" stroke="#15803d" stroke-width="2.5" stroke-linecap="round" opacity="0.4" />
    <path d="M 100,65 C 92,110 92,190 100,235" fill="none" stroke="#15803d" stroke-width="3" stroke-linecap="round" opacity="0.4" />
    <path d="M 130,75 C 140,110 140,190 130,225" fill="none" stroke="#15803d" stroke-width="2.5" stroke-linecap="round" opacity="0.4" />
    <path d="M 100,53 C 138,53 148,80 148,145 C 100,145 70,100 100,53 Z" fill="url(#glossGrad)" opacity="0.5" />
    <circle cx="78" cy="130" r="12" fill="#111" />
    <circle cx="75" cy="127" r="4" fill="#fff" />
    <circle cx="81" cy="133" r="2" fill="#fff" />
    <circle cx="122" cy="130" r="12" fill="#111" />
    <circle cx="119" cy="127" r="4" fill="#fff" />
    <circle cx="125" cy="133" r="2" fill="#fff" />
    <circle cx="65" cy="144" r="8" fill="url(#blush)" />
    <circle cx="135" cy="144" r="8" fill="url(#blush)" />
    <path d="M 92,154 Q 100,166 108,154" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round" />
    <path d="M 75,54 L 80,32 L 92,42 L 100,24 L 108,42 L 120,32 L 125,54 Z" fill="url(#goldGrad)" stroke="#78350f" stroke-width="2" />
    <circle cx="80" cy="30" r="2.5" fill="#ef4444" />
    <circle cx="100" cy="21" r="3" fill="#3b82f6" />
    <circle cx="120" cy="30" r="2.5" fill="#10b981" />
  </g>

  <!-- Border Frame -->
  <rect x="8" y="8" width="${w - 16}" height="${h - 16}" fill="none" stroke="url(#borderGrad)" stroke-width="3" rx="12" />

  <!-- Borders text watermarks: "HIYARAI TURŞUCUNUZ" -->
  <g fill="#10b981" font-family="'JetBrains Mono', monospace" font-weight="900" font-size="8" letter-spacing="3" opacity="0.75">
    <!-- Top Edge -->
    <text x="${w / 2}" y="22" text-anchor="middle">HIYARAI TURŞUCUNUZ</text>
    <!-- Left Side (Rotated) -->
    <text x="-${h / 2}" y="22" transform="rotate(-90)" text-anchor="middle">HIYARAI TURŞUCUNUZ</text>
    <!-- Right Side (Rotated) -->
    <text x="${h / 2}" y="-${w - 22}" transform="rotate(90)" text-anchor="middle">HIYARAI TURŞUCUNUZ</text>
  </g>

  <g transform="translate(0, ${h - 76})">
    <rect x="16" y="0" width="${w - 32}" height="60" fill="#09090b" fill-opacity="0.85" stroke="#1f2937" stroke-width="1.2" rx="10" />
    <rect x="28" y="0" width="${w - 56}" height="2" fill="#10b981" rx="1" />
    <text x="32" y="18" font-family="'JetBrains Mono', monospace" font-size="9" font-weight="bold" fill="#34d399">HIYARAI TURŞUCUNUZ v3</text>
    <text x="${w - 32}" y="18" font-family="'JetBrains Mono', monospace" font-size="8" fill="#6b7280" text-anchor="end">LOCAL ART ENGINE</text>
    <text x="32" y="36" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#f4f4f5" font-style="italic">
      ${promptLines.map((line, idx) => `<tspan x="32" dy="${idx === 0 ? 0 : 13}">${line}</tspan>`).join('')}
    </text>
  </g>
</svg>`;

      successModel = 'HıyarArt Vector Engine v3 (Lokal Çizim Fallback)';
    }

    const base64Image = Buffer.from(svgString).toString('base64');
    const imageUrl = `data:image/svg+xml;base64,${base64Image}`;

    return res.json({ imageUrl, promptUsed: finalPrompt, model: successModel });

  } catch (err: any) {
    console.error('Image route error:', err);
    res.status(500).json({ error: err.message || 'Hıyar resmi oluşturulurken hata oluştu.' });
  }
});

// -----------------------------------------------------------------------------
// Dev & Production Routing Middleware & Sync
// -----------------------------------------------------------------------------

// Asynchronous cloud-to-local synchronization at boot time
async function syncFirestoreWithLocal() {
  if (!db) {
    console.log('Firestore is not configured. Falling back to local JSON storage cache.');
    return;
  }

  console.log('Lokal dosyalar bulut veritabanı (Firestore) ile senkronize ediliyor...');

  try {
    // 1. Sync Settings
    const settingsDocRef = doc(db, 'settings', 'global');
    const settingsSnap = await getDoc(settingsDocRef);
    if (settingsSnap.exists()) {
      const data = settingsSnap.data();
      fs.writeFileSync(settingsDbPath, JSON.stringify(data, null, 2), 'utf8');
      console.log('✓ Sistem ayarları Firestore\'dan çekildi.');
    } else {
      const data = getSettings();
      await setDoc(settingsDocRef, data);
      console.log('✓ Sıfır bulut ayar kaydı oluşturuldu.');
    }

    // 2. Sync Knowledge (Genel Teoriler)
    const knowledgeDocRef = doc(db, 'knowledge', 'theories');
    const knowledgeSnap = await getDoc(knowledgeDocRef);
    if (knowledgeSnap.exists()) {
      const data = knowledgeSnap.data();
      if (data && Array.isArray(data.list)) {
        fs.writeFileSync(dbPath, JSON.stringify(data.list, null, 2), 'utf8');
        console.log('✓ Genel teoriler Firestore\'dan çekildi. Adet:', data.list.length);
      }
    } else {
      const localKnowledge = getKnowledge();
      await setDoc(knowledgeDocRef, { list: localKnowledge });
      console.log('✓ Sıfır bulut teori listesi oluşturuldu.');
    }

    // 3. Sync People (Kişi Ekleme)
    const peopleCol = collection(db, 'people');
    
    // Explicitly delete p1 and p2 document references from Firestore to satisfy the restriction
    try {
      await deleteDoc(doc(db, 'people', 'p1'));
      await deleteDoc(doc(db, 'people', 'p2'));
    } catch (_) {}

    const peopleSnap = await getDocs(peopleCol);
    const cloudPeople: Person[] = [];
    if (!peopleSnap.empty) {
      peopleSnap.forEach(docSnap => {
        const pData = docSnap.data() as Person;
        if (pData.id !== 'p1' && pData.id !== 'p2') {
          cloudPeople.push(pData);
        }
      });
    }

    const localPeople = getPeople();
    const mergedPeople = [...cloudPeople];
    let addedCount = 0;
    for (const lp of localPeople) {
      if (!mergedPeople.some(p => p.id === lp.id)) {
        mergedPeople.push(lp);
        await setDoc(doc(db, 'people', lp.id), lp);
        addedCount++;
      }
    }
    fs.writeFileSync(peopleDbPath, JSON.stringify(mergedPeople, null, 2), 'utf8');
    console.log(`✓ Kişi profilleri senkronize edildi. Toplam: ${mergedPeople.length} (Buluttan: ${cloudPeople.length}, Lokalden eklenen: ${addedCount})`);

    // 4. Sync Users (Kullanıcılar)
    const usersCol = collection(db, 'users');
    const usersSnap = await getDocs(usersCol);
    if (!usersSnap.empty) {
      const cloudUsers: User[] = [];
      usersSnap.forEach(docSnap => {
        cloudUsers.push(docSnap.data() as User);
      });
      const localUsers = getUsers();
      const mergedUsers = [...cloudUsers];
      let addedUsersCount = 0;

      for (const lu of localUsers) {
        const cleanUsername = lu.username.toLowerCase();
        if (!mergedUsers.some(u => u.username.toLowerCase() === cleanUsername)) {
          mergedUsers.push(lu);
          await setDoc(doc(db, 'users', cleanUsername), lu);
          addedUsersCount++;
        }
      }

      fs.writeFileSync(usersDbPath, JSON.stringify(mergedUsers, null, 2), 'utf8');
      console.log(`✓ Kullanıcı veritabanı senkronize edildi. Toplam: ${mergedUsers.length} (Buluttan: ${cloudUsers.length}, Lokalden kurtarılan: ${addedUsersCount})`);
    } else {
      const localUsers = getUsers();
      for (const u of localUsers) {
        const cleanUser = u.username.toLowerCase();
        await setDoc(doc(db, 'users', cleanUser), u);
      }
      console.log('✓ Sıfır bulut kullanıcı veritabanı yüklendi.');
    }

    // 5. Sync Global Chat Room
    const chatsDocRef = doc(db, 'chats', 'global');
    const chatsSnap = await getDoc(chatsDocRef);
    if (chatsSnap.exists()) {
      const data = chatsSnap.data();
      if (data && Array.isArray(data.messages)) {
        fs.writeFileSync(chatDbPath, JSON.stringify(data.messages, null, 2), 'utf8');
        console.log('✓ Global chat Firestore\'dan çekildi. Adet:', data.messages.length);
      }
    } else {
      const localChats = getGlobalChat();
      await setDoc(chatsDocRef, { messages: localChats });
      console.log('✓ Sıfır bulut global sohbet oluşturuldu.');
    }

  } catch (err) {
    console.error('Firestore ile başlangıç senkronizasyonunda hata oluştu (Lokal önbellek kullanılacak):', err);
  }
}

async function startServer() {
  // Sync Firestore in background so it does not block server boot or limit responsiveness
  syncFirestoreWithLocal().catch(err => {
    console.error('Ağ/Firestore başlangıç senkronizasyon hatası:', err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
