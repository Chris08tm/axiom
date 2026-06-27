import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import {
  ArrowUpRightIcon,
  SearchIcon,
  FilterIcon,
  ListIcon } from
'lucide-react';
import { useStore, latestAnalysis } from '../lib/store';
import type { ApprovalFilter, SortKey } from '../lib/store';
export function Dashboard() {
  const store = useStore();
  const allListings = store.listings;
  const search = store.search;
  const setSearch = store.setSearch;
  const approvalFilter = store.approvalFilter;
  const setApprovalFilter = store.setApprovalFilter;
  const sort = store.sort;
  const setSort = store.setSort;
  const showDeleted = store.showDeleted;
  const setShowDeleted = store.setShowDeleted;
  const listings = store.visibleListings();
  const formatCurrency = (value: number | null | undefined) => {
    if (value === null || value === undefined) return '-';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(value);
  };
  const formatPercent = (value: number | null | undefined) => {
    if (value === null || value === undefined) return '-';
    return `${(value * 100).toFixed(1)}%`;
  };
  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'approved':
        return <Badge variant="success">Approved</Badge>;
      case 'needs_review':
        return <Badge variant="warning">Needs Review</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status || 'Pending'}</Badge>;
    }
  };
  const totalListings = allListings.filter((l) => l.deleted_at === null).length;
  const needsReview = allListings.filter(
    (l) =>
    l.deleted_at === null &&
    latestAnalysis(l)?.approval_status === 'needs_review'
  ).length;
  const approvedListings = allListings.filter(
    (l) =>
    l.deleted_at === null &&
    latestAnalysis(l)?.approval_status === 'approved' &&
    latestAnalysis(l)?.calculation_results?.results?.
    combined_projected_return_on_cash?.value != null
  );
  const avgReturn =
  approvedListings.length > 0 ?
  approvedListings.reduce(
    (sum, l) =>
    sum + (
    latestAnalysis(l)?.calculation_results?.results?.
    combined_projected_return_on_cash?.value || 0),
    0
  ) / approvedListings.length :
  0;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Total Active Listings
                </p>
                <h3 className="text-3xl font-bold text-slate-900 mt-1">
                  {totalListings}
                </h3>
              </div>
              <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center text-blue-600">
                <ListIcon className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Needs Review
                </p>
                <h3 className="text-3xl font-bold text-slate-900 mt-1">
                  {needsReview}
                </h3>
              </div>
              <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center text-amber-600">
                <FilterIcon className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Avg Return (Approved)
                </p>
                <h3 className="text-3xl font-bold text-slate-900 mt-1">
                  {approvedListings.length > 0 ? formatPercent(avgReturn) : '-'}
                </h3>
              </div>
              <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600">
                <ArrowUpRightIcon className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="relative w-64">
            <SearchIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search listings..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-500">Status:</span>
              <select
                value={approvalFilter}
                onChange={(e) =>
                setApprovalFilter(e.target.value as ApprovalFilter)
                }
                className="text-sm border border-slate-200 rounded-md py-1.5 px-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                
                <option value="all">All</option>
                <option value="approved">Approved</option>
                <option value="needs_review">Needs Review</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-500">Sort:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="text-sm border border-slate-200 rounded-md py-1.5 px-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                
                <option value="-last_analyzed_at">Newest First</option>
                <option value="last_analyzed_at">Oldest First</option>
                <option value="-asking_price">Highest Price</option>
                <option value="asking_price">Lowest Price</option>
                <option value="display_name">Name</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={showDeleted}
                onChange={(e) => setShowDeleted(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
              
              Show Deleted
            </label>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-medium">Property</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium text-right">
                  Asking Price
                </th>
                <th className="px-6 py-4 font-medium text-right">
                  Cash Flow /mo
                </th>
                <th className="px-6 py-4 font-medium text-right">
                  Proj. Return
                </th>
                <th className="px-6 py-4 font-medium">Last Analyzed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {listings.length === 0 ?
              <tr>
                  <td
                  colSpan={6}
                  className="px-6 py-8 text-center text-slate-500">
                  
                    No listings found.
                  </td>
                </tr> :

              listings.map((listing) => {
                const analysis = latestAnalysis(listing);
                const calc = analysis?.calculation_results?.results;
                const cashFlow =
                calc?.estimated_monthly_rental_cash_flow?.value;
                const returnPct =
                calc?.combined_projected_return_on_cash?.value;
                return (
                  <tr
                    key={listing.listing_id}
                    className={`bg-white hover:bg-slate-50 transition-colors ${listing.deleted_at ? 'opacity-50' : ''}`}>
                    
                      <td className="px-6 py-4">
                        <Link
                        to={`/listings/${listing.listing_id}`}
                        className="font-medium text-blue-600 hover:underline">
                        
                          {listing.display_name}
                        </Link>
                        {listing.deleted_at &&
                      <Badge
                        variant="destructive"
                        className="ml-2 text-[10px] px-1.5 py-0">
                        
                            Deleted
                          </Badge>
                      }
                        <div className="text-xs text-slate-500 mt-1 truncate w-48">
                          {listing.listing_url}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(analysis?.approval_status ?? null)}
                        {analysis?.status === 'queued' ||
                      analysis?.status === 'analyzing' ?
                      <Badge variant="secondary" className="ml-2">
                            {analysis.status === 'analyzing' ?
                        'Analyzing...' :
                        'Queued'}
                          </Badge> :
                      null}
                      </td>
                      <td className="px-6 py-4 text-right font-medium">
                        {formatCurrency(listing.facts.asking_price.value)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {cashFlow !== undefined && cashFlow !== null ?
                      <span
                        className={
                        cashFlow >= 0 ?
                        'text-emerald-600 font-medium' :
                        'text-red-600 font-medium'
                        }>
                        
                            {formatCurrency(cashFlow)}
                          </span> :

                      '-'
                      }
                      </td>
                      <td className="px-6 py-4 text-right">
                        {returnPct !== undefined && returnPct !== null ?
                      <span
                        className={
                        returnPct >= 0 ?
                        'text-emerald-600 font-medium' :
                        'text-red-600 font-medium'
                        }>
                        
                            {formatPercent(returnPct)}
                          </span> :

                      '-'
                      }
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {analysis?.completed_at ?
                      new Date(analysis.completed_at).toLocaleDateString() :
                      '-'}
                      </td>
                    </tr>);

              })
              }
            </tbody>
          </table>
        </div>
      </Card>
    </div>);

}