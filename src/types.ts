export type Screen = 'dashboard' | 'sources' | 'automation' | 'detail';

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  time: string;
  relevance: number;
  description: string;
  image: string;
  isLive?: boolean;
  isHighImpact?: boolean;
  link?: string;
  aiInsight?: string;
  keyTakeaway?: string;
  strategicFit?: string;
  isRead?: boolean;
  authorUid: string;
  createdAt: string;
}

export interface Source {
  id: string;
  name: string;
  url: string;
  articlesToday?: number;
  relevanceScore?: number;
  lastSynced?: string;
  isActive: boolean;
  icon?: string;
  authorUid: string;
}

export interface UserSettings {
  discordWebhook?: string;
  minRelevance: number;
  keywords: string[];
  agencyContext?: string;
  authorUid: string;
}
