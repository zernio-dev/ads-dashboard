export const ADS_PLATFORMS = [
  'metaads',
  'tiktokads',
  'linkedinads',
  'pinterestads',
  'xads',
  'googleads',
] as const;

export type AdsPlatform = (typeof ADS_PLATFORMS)[number];

export const PLATFORM_LABELS: Record<string, string> = {
  metaads: 'Meta',
  tiktokads: 'TikTok',
  linkedinads: 'LinkedIn',
  pinterestads: 'Pinterest',
  xads: 'X',
  googleads: 'Google',
  facebook: 'Facebook',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  linkedin: 'LinkedIn',
  pinterest: 'Pinterest',
  twitter: 'X',
  google: 'Google',
};

export type AdStatus =
  | 'active'
  | 'paused'
  | 'pending_review'
  | 'rejected'
  | 'completed'
  | 'cancelled'
  | 'error';

export interface AdAccount {
  _id: string;
  platform: string;
  username?: string;
  displayName?: string;
  profileUrl?: string;
  isActive?: boolean;
}

export interface AccountsResponse {
  accounts: AdAccount[];
}

export interface AdMetrics {
  spend?: number;
  impressions?: number;
  reach?: number;
  clicks?: number;
  engagement?: number;
  ctr?: number;
  cpc?: number;
  cpm?: number;
  conversions?: number;
  costPerConversion?: number;
  actions?: Record<string, number>;
  actionValues?: Record<string, number>;
  purchaseValue?: number;
  roas?: number;
  videoPlayActions?: number;
  videoThruplayWatchedActions?: number;
  videoP25WatchedActions?: number;
  videoP50WatchedActions?: number;
  videoP75WatchedActions?: number;
  videoP100WatchedActions?: number;
}

export interface TimelineRow extends AdMetrics {
  date: string;
}

export interface TimelineResponse {
  rows: TimelineRow[];
  backfillPending?: boolean;
}

export interface AdCreative {
  thumbnailUrl?: string;
  imageUrl?: string;
  mediaUrls?: string[];
  body?: string;
  linkUrl?: string;
  videoUrl?: string | null;
  instagramPermalinkUrl?: string | null;
  googleHeadline?: string;
  googleDescription?: string;
  pinterestImageUrl?: string;
  pinterestTitle?: string;
}

export interface TreeAd {
  _id: string;
  name?: string;
  platform?: string;
  status?: AdStatus;
  metrics?: AdMetrics;
  creative?: AdCreative | null;
}

export interface TreeAdSet {
  platformAdSetId?: string;
  adSetName?: string;
  status?: AdStatus;
  adCount?: number;
  metrics?: AdMetrics;
  ads?: TreeAd[];
}

export interface TreeCampaign {
  platformCampaignId?: string;
  platform?: string;
  campaignName?: string;
  status?: AdStatus;
  reviewStatus?: string | null;
  adCount?: number;
  adSetCount?: number;
  budget?: { amount?: number; type?: 'daily' | 'lifetime' } | null;
  currency?: string | null;
  platformObjective?: string | null;
  platformAdAccountName?: string | null;
  metrics?: AdMetrics;
  adSets?: TreeAdSet[];
}

export interface TreePagination {
  page?: number;
  limit?: number;
  total?: number;
  pages?: number;
}

export interface TreeResponse {
  campaigns: TreeCampaign[];
  pagination?: TreePagination;
  backfillPending?: boolean;
}

export interface AdDetail extends TreeAd {
  schedule?: { startDate?: string; endDate?: string } | null;
  rejectionReason?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdPreviewsResponse {
  adId?: string;
  /** Meta-only: other platforms return 501. `html` is Meta's iframe snippet. */
  previews?: { format?: string; html?: string | null }[];
}
