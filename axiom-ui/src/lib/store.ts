import { create } from 'zustand';
import {
  createListing,
  deleteListing as deleteListingApi,
  fetchListing,
  fetchListings,
  reAnalyzeListing,
  updateListing as updateListingApi
} from './api';
import type { Analysis, Confidence, ListingRecord } from './types';

export type ApprovalFilter = 'all' | 'approved' | 'needs_review' | 'rejected';
export type SortKey =
  | '-last_analyzed_at'
  | 'last_analyzed_at'
  | '-asking_price'
  | 'asking_price'
  | 'display_name';

export interface OverrideInput {
  value: number | null;
  source?: 'user';
  confidence?: Confidence;
}

interface StoreState {
  listings: ListingRecord[];
  isLoading: boolean;
  error: string | null;
  search: string;
  approvalFilter: ApprovalFilter;
  sort: SortKey;
  showDeleted: boolean;

  loadListings: () => Promise<void>;
  loadListing: (id: string) => Promise<void>;
  setSearch: (s: string) => void;
  setApprovalFilter: (f: ApprovalFilter) => void;
  setSort: (s: SortKey) => void;
  setShowDeleted: (v: boolean) => void;

  getListing: (id: string) => ListingRecord | undefined;
  visibleListings: () => ListingRecord[];
  isDuplicateUrl: (url: string) => boolean;

  addListing: (input: {
    listing_url: string;
    user_notes?: string;
    analysis_profile_id?: string;
  }) => Promise<string>;
  updateListing: (
    id: string,
    input: {
      user_notes?: string;
      facts?: Record<string, OverrideInput>;
      overrides?: Record<string, OverrideInput>;
    }
  ) => Promise<void>;
  reAnalyze: (
    id: string,
    opts?: { reason?: string; run_llm?: boolean }
  ) => Promise<void>;
  deleteListing: (id: string) => Promise<void>;
  restoreListing: (id: string) => Promise<void>;
}

function latest(rec: ListingRecord): Analysis | undefined {
  return rec.analyses[0];
}

function approvalOf(rec: ListingRecord): string | null {
  return latest(rec)?.approval_status ?? null;
}

function lastAnalyzedAt(rec: ListingRecord): string | null {
  return latest(rec)?.completed_at ?? null;
}

function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.hostname.replace(/^www\./, '')}${parsed.pathname}`.replace(
      /\/$/,
      ''
    );
  } catch {
    return url.trim().toLowerCase();
  }
}

function upsertListing(
  listings: ListingRecord[],
  next: ListingRecord
): ListingRecord[] {
  const exists = listings.some((listing) => listing.listing_id === next.listing_id);
  if (!exists) return [next, ...listings];
  return listings.map((listing) =>
    listing.listing_id === next.listing_id ? next : listing
  );
}

export const useStore = create<StoreState>((set, get) => ({
  listings: [],
  isLoading: false,
  error: null,
  search: '',
  approvalFilter: 'all',
  sort: '-last_analyzed_at',
  showDeleted: false,

  loadListings: async () => {
    set({ isLoading: true, error: null });
    try {
      const listings = await fetchListings();
      set({ listings, isLoading: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to load listings',
        isLoading: false
      });
    }
  },

  loadListing: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const listing = await fetchListing(id);
      set((state) => ({
        listings: upsertListing(state.listings, listing),
        isLoading: false
      }));
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to load listing',
        isLoading: false
      });
    }
  },

  setSearch: (search) => set({ search }),
  setApprovalFilter: (approvalFilter) => set({ approvalFilter }),
  setSort: (sort) => set({ sort }),
  setShowDeleted: (showDeleted) => set({ showDeleted }),

  getListing: (id) => get().listings.find((listing) => listing.listing_id === id),

  isDuplicateUrl: (url) => {
    const normalized = normalizeUrl(url);
    return get().listings.some(
      (listing) =>
        listing.deleted_at === null && listing.normalized_url === normalized
    );
  },

  visibleListings: () => {
    const { listings, search, approvalFilter, sort, showDeleted } = get();
    let rows = listings.filter((listing) =>
      showDeleted ? true : listing.deleted_at === null
    );
    if (search.trim()) {
      const query = search.toLowerCase();
      rows = rows.filter(
        (listing) =>
          listing.display_name.toLowerCase().includes(query) ||
          listing.listing_url.toLowerCase().includes(query)
      );
    }
    if (approvalFilter !== 'all') {
      rows = rows.filter((listing) => approvalOf(listing) === approvalFilter);
    }
    const direction = sort.startsWith('-') ? -1 : 1;
    const key = sort.replace(/^-/, '') as
      | 'last_analyzed_at'
      | 'asking_price'
      | 'display_name';
    return [...rows].sort((a, b) => {
      if (key === 'display_name') {
        return direction * a.display_name.localeCompare(b.display_name);
      }
      if (key === 'asking_price') {
        const av = a.facts.asking_price.value ?? -Infinity;
        const bv = b.facts.asking_price.value ?? -Infinity;
        return direction * (av - bv);
      }
      const av = lastAnalyzedAt(a) ?? '';
      const bv = lastAnalyzedAt(b) ?? '';
      return direction * av.localeCompare(bv);
    });
  },

  addListing: async (input) => {
    set({ error: null });
    const id = await createListing(input);
    const listing = await fetchListing(id);
    set((state) => ({ listings: upsertListing(state.listings, listing) }));
    return id;
  },

  updateListing: async (id, input) => {
    set({ error: null });
    await updateListingApi(id, input);
    const listing = await fetchListing(id);
    set((state) => ({ listings: upsertListing(state.listings, listing) }));
  },

  reAnalyze: async (id, opts) => {
    set({ error: null });
    await reAnalyzeListing(id, opts);
    const listing = await fetchListing(id);
    set((state) => ({ listings: upsertListing(state.listings, listing) }));
  },

  deleteListing: async (id) => {
    set({ error: null });
    await deleteListingApi(id);
    const listing = await fetchListing(id);
    set((state) => ({ listings: upsertListing(state.listings, listing) }));
  },

  restoreListing: async (id) => {
    set({ error: null });
    await updateListingApi(id, { status: 'active' });
    const listing = await fetchListing(id);
    set((state) => ({ listings: upsertListing(state.listings, listing) }));
  }
}));

export function latestAnalysis(rec: ListingRecord): Analysis | undefined {
  return rec.analyses[0];
}
