/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: number;
  modelUsed?: string;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface KnowledgeItem {
  text: string;
}

export interface Person {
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

export interface CountryConfig {
  trName: string;
  enName: string;
  officialName: string;
  langName: string;
  minAge: number;
  minAgeDisplay?: string;
}

export interface SystemSettings {
  countries: CountryConfig[];
  defaultMinAgeLimit: number;
}
