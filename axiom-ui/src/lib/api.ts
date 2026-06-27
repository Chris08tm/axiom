import type { ListingRecord } from './types';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ||
  'http://localhost:4000';

interface ListingSummary {
  listing_id: string;
}

interface ListingListResponse {
  items: ListingSummary[];
  next_cursor: string | null;
}

interface ListingDetailResponse {
  listing: Omit<
    ListingRecord,
    'facts' | 'assumptions' | 'analyses'
  > & {
    parse_status: ListingRecord['parse_status'];
  };
  facts: ListingRecord['facts'];
  assumptions: ListingRecord['assumptions'];
  analyses: ListingRecord['analyses'];
}

export interface CreateListingInput {
  listing_url: string;
  user_notes?: string;
  analysis_profile_id?: string;
}

export interface UpdateListingInput {
  user_notes?: string;
  status?: 'active' | 'archived';
  facts?: Record<string, { value: number | string | null }>;
  overrides?: Record<
    string,
    {
      value: number | null;
      source?: 'user';
      confidence?: 'high' | 'medium' | 'low' | 'unknown';
    }
  >;
}

export async function fetchListings(): Promise<ListingRecord[]> {
  const list = await request<ListingListResponse>(
    '/api/listings?include_deleted=true&sort=-last_analyzed_at'
  );
  const details = await Promise.all(
    list.items.map((item) => fetchListing(item.listing_id))
  );
  return details;
}

export async function fetchListing(id: string): Promise<ListingRecord> {
  const detail = await request<ListingDetailResponse>(`/api/listings/${id}`);
  return {
    ...detail.listing,
    facts: detail.facts,
    assumptions: detail.assumptions,
    analyses: detail.analyses
  };
}

export async function createListing(input: CreateListingInput): Promise<string> {
  const response = await request<{ listing_id: string }>('/api/listings', {
    method: 'POST',
    body: JSON.stringify(input)
  });
  return response.listing_id;
}

export async function updateListing(
  id: string,
  input: UpdateListingInput
): Promise<void> {
  await request(`/api/listings/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input)
  });
}

export async function reAnalyzeListing(
  id: string,
  input: { reason?: string; run_llm?: boolean } = {}
): Promise<void> {
  await request(`/api/listings/${id}/analyses`, {
    method: 'POST',
    body: JSON.stringify(input)
  });
}

export async function deleteListing(id: string): Promise<void> {
  await request(`/api/listings/${id}`, { method: 'DELETE' });
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init.headers
    }
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.error || `Request failed: ${response.status}`);
  }
  return payload as T;
}
