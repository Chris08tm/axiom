import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription } from
'../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  RefreshCwIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  TrendingUpIcon,
  HomeIcon,
  TrashIcon,
  XIcon,
  RotateCcwIcon } from
'lucide-react';
import { useStore, latestAnalysis } from '../lib/store';
import { EDITABLE_ASSUMPTIONS, ASSUMPTION_LABELS } from '../lib/types';
import type { OverrideInput } from '../lib/store';
function ScoreMeter({ score, label }: {score: number;label: string;}) {
  const color =
  label === 'strong' ?
  'bg-emerald-500' :
  label === 'moderate' ?
  'bg-amber-500' :
  'bg-red-500';
  return (
    <div className="mt-2">
      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} transition-all`}
          style={{
            width: `${score}%`
          }} />
        
      </div>
    </div>);

}
function SourceBadge({
  source,
  confidence



}: {source: string;confidence: string;}) {
  const color =
  confidence === 'high' ?
  'bg-emerald-100 text-emerald-800' :
  confidence === 'medium' ?
  'bg-amber-100 text-amber-800' :
  'bg-slate-100 text-slate-800';
  return (
    <span
      className={`text-[10px] px-1.5 py-0.5 rounded-sm font-medium uppercase tracking-wider ${color}`}>
      
      {source.replace('_', ' ')}
    </span>);

}
export function ListingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const store = useStore();
  const listing = store.getListing(id || '');
  const loadListing = store.loadListing;
  const updateListing = store.updateListing;
  const reAnalyze = store.reAnalyze;
  const deleteListing = store.deleteListing;
  const restoreListing = store.restoreListing;
  const isLoading = store.isLoading;
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    if (id) void loadListing(id);
  }, [id, loadListing]);
  if (!listing) {
    return (
      <div className="p-8 text-center text-slate-500">
        {isLoading ? 'Loading listing...' : 'Listing not found.'}
      </div>);

  }
  const analysis = latestAnalysis(listing);
  const calc = analysis?.calculation_results;
  const llm = analysis?.llm_response;
  const handleEditOpen = () => {
    const initial: Record<string, string> = {
      asking_price: listing.facts.asking_price.value?.toString() ?? '',
      square_feet: listing.facts.square_feet.value?.toString() ?? ''
    };
    for (const { key, kind } of EDITABLE_ASSUMPTIONS) {
      const val = listing.assumptions[key]?.value;
      if (val !== null && val !== undefined) {
        initial[key] =
        kind === 'percent' ? (val * 100).toString() : val.toString();
      } else {
        initial[key] = '';
      }
    }
    setEditForm(initial);
    setIsEditModalOpen(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (id) {
      setIsSaving(true);
      const facts: Record<string, OverrideInput> = {};
      for (const key of ['asking_price', 'square_feet']) {
        const raw = editForm[key];
        facts[key] = {
          value: raw && raw.trim() !== '' ? Number(raw) : null,
          source: 'user',
          confidence: raw && raw.trim() !== '' ? 'high' : 'unknown'
        };
      }
      const overrides: Record<string, OverrideInput> = {};
      for (const { key, kind } of EDITABLE_ASSUMPTIONS) {
        const raw = editForm[key];
        if (raw && raw.trim() !== '') {
          let val = Number(raw);
          if (kind === 'percent') val = val / 100;
          overrides[key] = {
            value: val,
            source: 'user',
            confidence: 'high'
          };
        } else {
          overrides[key] = {
            value: null,
            source: 'user',
            confidence: 'unknown'
          };
        }
      }
      try {
        await updateListing(id, {
          facts,
          overrides
        });
        setIsEditModalOpen(false);
      } finally {
        setIsSaving(false);
      }
    }
  };
  const handleDelete = async () => {
    if (id && window.confirm('Are you sure you want to delete this listing?')) {
      await deleteListing(id);
      navigate('/');
    }
  };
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
  const getToneColor = (tone: string) => {
    switch (tone) {
      case 'positive':
        return 'text-emerald-600 bg-emerald-50 border-emerald-200';
      case 'warning':
        return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'negative':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };
  const isAnalyzing =
  analysis?.status === 'queued' || analysis?.status === 'analyzing';
  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500">
            
            <ArrowLeftIcon className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">
                {listing.display_name}
              </h1>
              {listing.deleted_at &&
              <Badge variant="destructive">Deleted</Badge>
              }
              {analysis?.approval_status &&
              <Badge
                variant={
                analysis.approval_status === 'approved' ?
                'success' :
                analysis.approval_status === 'rejected' ?
                'destructive' :
                'warning'
                }
                className="capitalize">
                
                  {analysis.approval_status.replace('_', ' ')}
                </Badge>
              }
            </div>
            <a
              href={listing.listing_url}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-blue-600 hover:underline flex items-center gap-1 mt-1">
              
              View Original Listing <ExternalLinkIcon className="w-3 h-3" />
            </a>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {listing.deleted_at ?
          <Button
            variant="outline"
            className="gap-2 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 border-emerald-200"
            onClick={() => id && void restoreListing(id)}>
            
              <RotateCcwIcon className="w-4 h-4" />
              Restore
            </Button> :

          <Button
            variant="outline"
            className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
            onClick={handleDelete}>
            
              <TrashIcon className="w-4 h-4" />
              Delete
            </Button>
          }
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => id && void reAnalyze(id)}
            disabled={isAnalyzing}>
            
            <RefreshCwIcon
              className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
            
            {isAnalyzing ? 'Analyzing...' : 'Re-Analyze'}
          </Button>
          <Button onClick={handleEditOpen}>Edit Inputs</Button>
        </div>
      </div>

      {isEditModalOpen &&
      <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl overflow-hidden my-auto">
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                Edit Analysis Inputs
              </h2>
              <button
              onClick={() => setIsEditModalOpen(false)}
              className="text-slate-400 hover:text-slate-600">
              
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <form
            onSubmit={handleEditSubmit}
            className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  Property Facts
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Asking Price ($)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editForm.asking_price || ''}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          asking_price: e.target.value
                        })
                      }
                      placeholder="Missing"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Square Feet
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editForm.square_feet || ''}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          square_feet: e.target.value
                        })
                      }
                      placeholder="Missing"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  Assumptions
                </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {EDITABLE_ASSUMPTIONS.map(({ key, label, kind }) =>
              <div key={key}>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      {label}{' '}
                      {kind === 'currency' ?
                  '($)' :
                  kind === 'percent' ?
                  '(%)' :
                  ''}
                    </label>
                    <input
                  type="number"
                  step="any"
                  value={editForm[key] || ''}
                  onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    [key]: e.target.value
                  })
                  }
                  placeholder={
                  listing.assumptions[key]?.value === null ?
                  'Missing' :
                  ''
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
                
                  </div>
              )}
              </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 mt-4">
                <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditModalOpen(false)}>
                
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save & Re-Analyze'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      }

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Facts, Assumptions, Metrics */}
        <div className="space-y-6 lg:col-span-1">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <HomeIcon className="w-5 h-5 text-slate-500" />
                Property Facts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-500 text-sm">Asking Price</span>
                <div className="flex items-center gap-2">
                  <SourceBadge
                    source={listing.facts.asking_price.source}
                    confidence={listing.facts.asking_price.confidence} />
                  
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(listing.facts.asking_price.value)}
                  </span>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-500 text-sm">Bed / Bath</span>
                <div className="flex items-center gap-2">
                  <SourceBadge
                    source={listing.facts.bedrooms.source}
                    confidence={listing.facts.bedrooms.confidence} />
                  
                  <span className="font-semibold text-slate-900">
                    {listing.facts.bedrooms.value ?? '-'} /{' '}
                    {listing.facts.bathrooms.value ?? '-'}
                  </span>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-500 text-sm">Square Feet</span>
                <div className="flex items-center gap-2">
                  <SourceBadge
                    source={listing.facts.square_feet.source}
                    confidence={listing.facts.square_feet.confidence} />
                  
                  <span className="font-semibold text-slate-900">
                    {listing.facts.square_feet.value ?
                    `${listing.facts.square_feet.value.toLocaleString()} sqft` :
                    '-'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUpIcon className="w-5 h-5 text-slate-500" />
                Key Metrics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {llm?.ui_highlights?.map((highlight, idx) =>
              <div
                key={idx}
                className={`p-4 rounded-lg border ${getToneColor(highlight.tone)}`}>
                
                  <p className="text-sm font-medium opacity-80">
                    {highlight.label}
                  </p>
                  <p className="text-2xl font-bold mt-1">{highlight.value}</p>
                </div>
              )}
              <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">
                <p className="text-sm font-medium text-slate-500">
                  Projected Return on Cash
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {formatPercent(
                    calc?.results?.combined_projected_return_on_cash?.value
                  )}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Assumptions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-2 text-sm">
                {EDITABLE_ASSUMPTIONS.map(({ key, label, kind }) => {
                  const fv = listing.assumptions[key];
                  const isMissing =
                  fv?.value === null || fv?.value === undefined;
                  return (
                    <div
                      key={key}
                      className="flex justify-between items-center py-1.5 border-b border-slate-50 last:border-0">
                      
                      <span className="text-slate-500">{label}</span>
                      <div className="flex items-center gap-2">
                        {fv && !isMissing &&
                        <SourceBadge
                          source={fv.source}
                          confidence={fv.confidence} />

                        }
                        <span
                          className={`font-medium ${isMissing ? 'text-amber-500' : 'text-slate-900'}`}>
                          
                          {isMissing ?
                          'Missing' :
                          kind === 'currency' ?
                          formatCurrency(fv.value) :
                          kind === 'percent' ?
                          formatPercent(fv.value) :
                          fv.value}
                        </span>
                      </div>
                    </div>);

                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - LLM Analysis & Calculations */}
        <div className="space-y-6 lg:col-span-2">
          {calc?.missing_inputs && calc.missing_inputs.length > 0 &&
          <Card className="border-amber-200 bg-amber-50/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-amber-800 flex items-center gap-2">
                  <AlertTriangleIcon className="w-5 h-5" />
                  Missing Inputs for Calculations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-amber-700 mb-2">
                  The following metrics could not be calculated because required
                  assumptions are missing:
                </p>
                <ul className="list-disc list-inside text-sm text-amber-700 space-y-1">
                  {calc.missing_inputs.map((mi, idx) =>
                <li key={idx}>
                      <strong>{mi.metric.replace(/_/g, ' ')}</strong> requires:{' '}
                      {mi.missing_fields.
                  map((f) => ASSUMPTION_LABELS[f] || f).
                  join(', ')}
                    </li>
                )}
                </ul>
              </CardContent>
            </Card>
          }

          {!llm && calc && !isAnalyzing &&
          <Card className="border-slate-200 bg-slate-50">
              <CardContent className="p-6 text-center text-slate-500">
                LLM Analysis is unavailable for this listing. Deterministic
                metrics are shown.
              </CardContent>
            </Card>
          }

          {isAnalyzing &&
          <Card className="border-slate-200 bg-slate-50 animate-pulse">
              <CardContent className="p-6 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
                <RefreshCwIcon className="w-6 h-6 animate-spin text-blue-500" />
                <span>Analysis in progress...</span>
              </CardContent>
            </Card>
          }

          {llm && !isAnalyzing &&
          <>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Executive Summary</CardTitle>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-500">
                        Overall Fit:
                      </span>
                      <Badge
                      variant={
                      llm.overall_investment_fit.label === 'strong' ?
                      'success' :
                      llm.overall_investment_fit.label === 'weak' ?
                      'destructive' :
                      'warning'
                      }
                      className="capitalize">
                      
                        {llm.overall_investment_fit.label} (
                        {llm.overall_investment_fit.score}/100)
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-slate-700 leading-relaxed">
                    {llm.executive_summary}
                  </p>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex justify-between items-center">
                      Rentability
                      <Badge
                      variant={
                      llm.rentability.label === 'weak' ?
                      'destructive' :
                      llm.rentability.label === 'strong' ?
                      'success' :
                      'warning'
                      }
                      className="capitalize">
                      
                        {llm.rentability.label}
                      </Badge>
                    </CardTitle>
                    <CardDescription>
                      Score: {llm.rentability.score}/100
                    </CardDescription>
                    <ScoreMeter
                    score={llm.rentability.score}
                    label={llm.rentability.label} />
                  
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-slate-600 mt-2">
                      {llm.rentability.summary}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex justify-between items-center">
                      Resale Potential
                      <Badge
                      variant={
                      llm.resale_profit_potential.label === 'weak' ?
                      'destructive' :
                      llm.resale_profit_potential.label === 'strong' ?
                      'success' :
                      'warning'
                      }
                      className="capitalize">
                      
                        {llm.resale_profit_potential.label}
                      </Badge>
                    </CardTitle>
                    <CardDescription>
                      Score: {llm.resale_profit_potential.score}/100
                    </CardDescription>
                    <ScoreMeter
                    score={llm.resale_profit_potential.score}
                    label={llm.resale_profit_potential.label} />
                  
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-slate-600 mt-2">
                      {llm.resale_profit_potential.summary}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="text-base flex items-center gap-2">
                      <CheckCircleIcon className="w-5 h-5 text-emerald-500" />
                      Strengths
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {llm.strengths.length === 0 ?
                  <p className="text-sm text-slate-500">
                        No notable strengths identified.
                      </p> :

                  <ul className="space-y-4">
                        {llm.strengths.map((strength, idx) =>
                    <li key={idx}>
                            <h4 className="font-medium text-slate-900 text-sm">
                              {strength.title}
                            </h4>
                            <p className="text-sm text-slate-600 mt-1">
                              {strength.detail}
                            </p>
                          </li>
                    )}
                      </ul>
                  }
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="text-base flex items-center gap-2">
                      <AlertTriangleIcon className="w-5 h-5 text-amber-500" />
                      Risks
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {llm.risks.length === 0 ?
                  <p className="text-sm text-slate-500">
                        No notable risks identified.
                      </p> :

                  <ul className="space-y-4">
                        {llm.risks.map((risk, idx) =>
                    <li key={idx}>
                            <h4 className="font-medium text-slate-900 text-sm">
                              {risk.title}
                            </h4>
                            <p className="text-sm text-slate-600 mt-1">
                              {risk.detail}
                            </p>
                          </li>
                    )}
                      </ul>
                  }
                  </CardContent>
                </Card>
              </div>

              {llm.due_diligence_questions.length > 0 &&
            <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="text-base">
                      Due Diligence Questions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
                      {llm.due_diligence_questions.map((q, idx) =>
                  <li key={idx}>{q}</li>
                  )}
                    </ul>
                  </CardContent>
                </Card>
            }
            </>
          }

          {calc && !isAnalyzing &&
          <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base">Calculation Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(calc.results).map(([key, metric]) =>
                <div
                  key={key}
                  className="p-3 bg-slate-50 rounded-md border border-slate-100">
                  
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium text-slate-900 text-sm capitalize">
                          {key.replace(/_/g, ' ')}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {metric.value !== null ?
                      metric.value.toLocaleString() :
                      'Missing'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 font-mono bg-slate-100 p-2 rounded">
                        {metric.formula}
                      </div>
                    </div>
                )}
                </div>
              </CardContent>
            </Card>
          }
        </div>
      </div>
    </div>);

}
