/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CountryInfo {
  trName: string;
  enName: string;
  officialName: string;
  langName: string;
  minAge: number;
  minAgeDisplay: string;
}

export const COUNTRIES_LIST: CountryInfo[] = [
  // Amerika
  {
    trName: "Amerika Birleşik Devletleri",
    enName: "United States",
    officialName: "United States of America",
    langName: "English",
    minAge: 13,
    minAgeDisplay: "13"
  },
  {
    trName: "Kanada",
    enName: "Canada",
    officialName: "Canada",
    langName: "English / Français",
    minAge: 14,
    minAgeDisplay: "14"
  },
  {
    trName: "Meksika",
    enName: "Mexico",
    officialName: "México",
    langName: "Español",
    minAge: 18,
    minAgeDisplay: "18"
  },
  {
    trName: "Brezilya",
    enName: "Brazil",
    officialName: "Brasil",
    langName: "Português",
    minAge: 18,
    minAgeDisplay: "18"
  },
  {
    trName: "Arjantin",
    enName: "Argentina",
    officialName: "Argentina",
    langName: "Español",
    minAge: 18,
    minAgeDisplay: "18"
  },
  {
    trName: "Kolombiya",
    enName: "Colombia",
    officialName: "Colombia",
    langName: "Español",
    minAge: 18,
    minAgeDisplay: "18"
  },
  {
    trName: "Peru",
    enName: "Peru",
    officialName: "Perú",
    langName: "Español",
    minAge: 14,
    minAgeDisplay: "14"
  },
  {
    trName: "Şili",
    enName: "Chile",
    officialName: "Chile",
    langName: "Español",
    minAge: 14,
    minAgeDisplay: "14"
  },
  // Avrupa Ülkeleri
  {
    trName: "Türkiye",
    enName: "Turkey / Türkiye",
    officialName: "Türkiye Cumhuriyeti",
    langName: "Türkçe",
    minAge: 13,
    minAgeDisplay: "13 (Pratikte)"
  },
  {
    trName: "Almanya",
    enName: "Germany",
    officialName: "Deutschland",
    langName: "Deutsch",
    minAge: 16,
    minAgeDisplay: "16"
  },
  {
    trName: "Fransa",
    enName: "France",
    officialName: "France",
    langName: "Français",
    minAge: 15,
    minAgeDisplay: "15"
  },
  {
    trName: "İngiltere (B. Krallık)",
    enName: "United Kingdom",
    officialName: "United Kingdom",
    langName: "English",
    minAge: 13,
    minAgeDisplay: "13"
  },
  {
    trName: "İspanya",
    enName: "Spain",
    officialName: "España",
    langName: "Español",
    minAge: 14,
    minAgeDisplay: "14"
  },
  {
    trName: "İtalya",
    enName: "Italy",
    officialName: "Italia",
    langName: "Italiano",
    minAge: 14,
    minAgeDisplay: "14"
  },
  {
    trName: "Hollanda",
    enName: "Netherlands",
    officialName: "Nederland",
    langName: "Nederlands",
    minAge: 16,
    minAgeDisplay: "16"
  },
  {
    trName: "Avusturya",
    enName: "Austria",
    officialName: "Österreich",
    langName: "Deutsch",
    minAge: 14,
    minAgeDisplay: "14"
  },
  {
    trName: "Belçika",
    enName: "Belgium",
    officialName: "België / Belgique",
    langName: "Nederlands / Français",
    minAge: 13,
    minAgeDisplay: "13"
  },
  {
    trName: "İsveç",
    enName: "Sweden",
    officialName: "Sverige",
    langName: "Svenska",
    minAge: 13,
    minAgeDisplay: "13"
  },
  {
    trName: "Norveç",
    enName: "Norway",
    officialName: "Norge",
    langName: "Norsk",
    minAge: 13,
    minAgeDisplay: "13"
  },
  {
    trName: "Danimarka",
    enName: "Denmark",
    officialName: "Danmark",
    langName: "Dansk",
    minAge: 15,
    minAgeDisplay: "15"
  },
  {
    trName: "Finlandiya",
    enName: "Finland",
    officialName: "Suomi",
    langName: "Suomi / Svenska",
    minAge: 13,
    minAgeDisplay: "13"
  },
  {
    trName: "Polonya",
    enName: "Poland",
    officialName: "Polska",
    langName: "Polski",
    minAge: 16,
    minAgeDisplay: "16"
  },
  {
    trName: "Yunanistan",
    enName: "Greece",
    officialName: "Ελλάda (Elláda)",
    langName: "Ελληνικά (Elliniká)",
    minAge: 15,
    minAgeDisplay: "15"
  },
  {
    trName: "İrlanda",
    enName: "Ireland",
    officialName: "Éire / Ireland",
    langName: "Gaeilge / English",
    minAge: 16,
    minAgeDisplay: "16"
  },
  {
    trName: "İsviçre",
    enName: "Switzerland",
    officialName: "Schweiz / Suisse / Svizzera",
    langName: "Deutsch / Français / Italiano",
    minAge: 13,
    minAgeDisplay: "13"
  },
  // Asya ve Pasifik
  {
    trName: "Çin",
    enName: "China",
    officialName: "中国 (Zhōngguó)",
    langName: "中文 (Zhōngwén) / 漢語",
    minAge: 14,
    minAgeDisplay: "14"
  },
  {
    trName: "Japonya",
    enName: "Japan",
    officialName: "日本 (Nihon)",
    langName: "日本語 (Nihongo)",
    minAge: 15,
    minAgeDisplay: "15"
  },
  {
    trName: "Güney Kore",
    enName: "South Korea",
    officialName: "대한민국 (Daehan Minguk)",
    langName: "한국어 (Hangugeo)",
    minAge: 14,
    minAgeDisplay: "14"
  },
  {
    trName: "Hindistan",
    enName: "India",
    officialName: "भारत (Bhārat) / India",
    langName: "हिन्दी (Hindī) / English",
    minAge: 18,
    minAgeDisplay: "18"
  },
  {
    trName: "Endonezya",
    enName: "Indonesia",
    officialName: "Indonesia",
    langName: "Bahasa Indonesia",
    minAge: 18,
    minAgeDisplay: "18"
  },
  {
    trName: "Singapur",
    enName: "Singapore",
    officialName: "Singapore / Singapura",
    langName: "English / Melayu / 华语 / தமிழ்",
    minAge: 13,
    minAgeDisplay: "13"
  },
  {
    trName: "Avustralya",
    enName: "Australia",
    officialName: "Australia",
    langName: "English",
    minAge: 18,
    minAgeDisplay: "18 (Sosyal medya için 16)"
  },
  {
    trName: "Yeni Zelanda",
    enName: "New Zealand",
    officialName: "New Zealand / Aotearoa",
    langName: "English / Te Reo Māori",
    minAge: 13,
    minAgeDisplay: "13"
  },
  {
    trName: "Rusya",
    enName: "Russia",
    officialName: "Россия (Rossiya)",
    langName: "Русский (Russkiy)",
    minAge: 14,
    minAgeDisplay: "14"
  },
  // Afrika ve Orta Doğu
  {
    trName: "Güney Afrika",
    enName: "South Africa",
    officialName: "South Africa",
    langName: "English / Afrikaans (+9 dil)",
    minAge: 18,
    minAgeDisplay: "18"
  },
  {
    trName: "Nijerya",
    enName: "Nigeria",
    officialName: "Nigeria",
    langName: "English",
    minAge: 18,
    minAgeDisplay: "18"
  },
  {
    trName: "Mısır",
    enName: "Egypt",
    officialName: "مِصْر (Miṣr)",
    langName: "العربية (Al-ʿArabiyyah)",
    minAge: 18,
    minAgeDisplay: "18"
  },
  {
    trName: "Suudi Arabistan",
    enName: "Saudi Arabia",
    officialName: "السعودية (As-Suʿūdiyyah)",
    langName: "العربية (Al-ʿArabiyyah)",
    minAge: 15,
    minAgeDisplay: "15"
  },
  {
    trName: "Birleşik Arap Emirlikleri",
    enName: "United Arab Emirates",
    officialName: "الإمارات (Al-Imārāt)",
    langName: "العربية (Al-ʿArabiyyah)",
    minAge: 18,
    minAgeDisplay: "18"
  },
  {
    trName: "İsrail",
    enName: "Israel",
    officialName: "יִش\u05b0\u05e8\u05b9\u05d0\u05b5\u05dc (Yisra'el)",
    langName: "עברית (Ivrit)",
    minAge: 16,
    minAgeDisplay: "16"
  }
];

export const isRestrictedCountryForGenderDeclaration = (countryName: string): boolean => {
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
