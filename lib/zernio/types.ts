export const ADS_PLATFORMS = [
  'metaads',
  'tiktokads',
  'linkedinads',
  'pinterestads',
  'xads',
  'googleads',
  'openaiads',
] as const;

export type AdsPlatform = (typeof ADS_PLATFORMS)[number];

export const PLATFORM_LABELS: Record<string, string> = {
  metaads: 'Meta',
  tiktokads: 'TikTok',
  linkedinads: 'LinkedIn',
  pinterestads: 'Pinterest',
  xads: 'X',
  googleads: 'Google',
  openaiads: 'ChatGPT',
  openai: 'ChatGPT',
  facebook: 'Facebook',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  linkedin: 'LinkedIn',
  pinterest: 'Pinterest',
  twitter: 'X',
  google: 'Google',
};

/**
 * Chart series identity per ads platform. Colors are brand-adjacent but
 * validated as a categorical set (CVD + contrast) rather than raw brand hex:
 * TikTok's black and X's near-black fail the chroma floor, so they get teal
 * and amber, and ChatGPT's black gets fuchsia; identity is always reinforced
 * by the legend and tooltip.
 */
export const PLATFORM_SERIES: Record<string, { label: string; color: string }> = {
  metaads: { label: 'Meta', color: '#0081FB' },
  googleads: { label: 'Google', color: '#1e8e3e' },
  linkedinads: { label: 'LinkedIn', color: '#4338ca' },
  pinterestads: { label: 'Pinterest', color: '#E60023' },
  tiktokads: { label: 'TikTok', color: '#00A8B5' },
  xads: { label: 'X', color: '#b45309' },
  openaiads: { label: 'ChatGPT', color: '#c026d3' },
  facebook: { label: 'Meta', color: '#0081FB' },
  instagram: { label: 'Meta', color: '#0081FB' },
  google: { label: 'Google', color: '#1e8e3e' },
  linkedin: { label: 'LinkedIn', color: '#4338ca' },
  pinterest: { label: 'Pinterest', color: '#E60023' },
  tiktok: { label: 'TikTok', color: '#00A8B5' },
  twitter: { label: 'X', color: '#b45309' },
  openai: { label: 'ChatGPT', color: '#c026d3' },
};

/**
 * Ads can live under a POSTING account (e.g. LinkedIn ads on a `linkedin`
 * account) with no dedicated ads-platform account. This maps posting
 * platforms to their ads family so discovery can include them, and so a
 * posting account is skipped when its ads sibling is already connected
 * (the API sibling-expands linked pairs, which would double-count).
 */
export const POSTING_ADS_FAMILY: Record<string, AdsPlatform> = {
  facebook: 'metaads',
  instagram: 'metaads',
  tiktok: 'tiktokads',
  linkedin: 'linkedinads',
  pinterest: 'pinterestads',
  twitter: 'xads',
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
  accountId?: string;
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
