// Domain types for the Listing Analysis Tracker.
// These mirror the API/JSON contracts in the spec.

export type Source =
'user' |
'listing_parse' |
'calculation' |
'llm' |
'external_provider' |
'profile_default';

export type Confidence = 'high' | 'medium' | 'low' | 'unknown';

export type ListingStatus = 'active' | 'archived' | 'deleted';
export type ParseStatus = 'pending' | 'parsed' | 'partial' | 'failed';
export type AnalysisStatus = 'queued' | 'analyzing' | 'complete' | 'failed';
export type ApprovalStatus = 'approved' | 'needs_review' | 'rejected';
export type ScoreLabel = 'strong' | 'moderate' | 'weak';
export type Tone = 'positive' | 'neutral' | 'warning' | 'negative';

export interface FieldValue<T = number | string> {
  value: T | null;
  source: Source;
  confidence: Confidence;
  last_updated_at: string;
}

export interface ListingFacts {
  address: FieldValue<string>;
  asking_price: FieldValue<number>;
  bedrooms: FieldValue<number>;
  bathrooms: FieldValue<number>;
  square_feet: FieldValue<number>;
}

// Assumptions are stored as resolved field values keyed by assumption name.
// A null value with no user override represents a MISSING input (never zero).
export type Assumptions = Record<string, FieldValue<number>>;

export interface CalcMetric {
  value: number | null;
  source: 'calculation';
  confidence: Confidence;
  last_updated_at: string;
  formula: string;
  inputs: Record<string, number | null>;
}

export interface MissingInput {
  metric: string;
  missing_fields: string[];
}

export interface CalculationResults {
  formula_version: string;
  currency: string;
  results: Record<string, CalcMetric>;
  missing_inputs: MissingInput[];
}

export interface ScoredSection {
  score: number;
  label: ScoreLabel;
  summary: string;
}

export interface TitledDetail {
  title: string;
  detail: string;
}

export interface UiHighlight {
  label: string;
  value: string;
  tone: Tone;
}

export interface LlmResponse {
  approval_status: ApprovalStatus;
  confidence: Confidence;
  executive_summary: string;
  rentability: ScoredSection;
  resale_profit_potential: ScoredSection;
  overall_investment_fit: {score: number;label: ScoreLabel;};
  strengths: TitledDetail[];
  risks: TitledDetail[];
  missing_information: string[];
  due_diligence_questions: string[];
  ui_highlights: UiHighlight[];
}

export interface Analysis {
  id: string;
  status: AnalysisStatus;
  formula_version: string;
  calculation_results: CalculationResults | null;
  llm_request: Record<string, unknown> | null;
  llm_response: LlmResponse | null;
  llm_model: string | null;
  approval_status: ApprovalStatus | null;
  error_message: string | null;
  reason: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface ListingRecord {
  listing_id: string;
  listing_url: string;
  normalized_url: string;
  display_name: string;
  status: ListingStatus;
  user_notes: string;
  analysis_profile_id: string;
  parse_status: ParseStatus;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  facts: ListingFacts;
  assumptions: Assumptions;
  analyses: Analysis[];
}

// Editable assumption keys exposed in the override form (in display order).
export const EDITABLE_ASSUMPTIONS: {
  key: string;
  label: string;
  kind: 'currency' | 'percent' | 'number';
}[] = [
{
  key: 'expected_rent_monthly',
  label: 'Estimated Monthly Rent',
  kind: 'currency'
},
{
  key: 'annual_property_tax',
  label: 'Annual Property Tax',
  kind: 'currency'
},
{ key: 'insurance_monthly', label: 'Insurance (Monthly)', kind: 'currency' },
{ key: 'hoa_monthly', label: 'HOA (Monthly)', kind: 'currency' },
{ key: 'repair_budget', label: 'Repair Budget', kind: 'currency' },
{ key: 'improvement_budget', label: 'Improvement Budget', kind: 'currency' },
{ key: 'loan_interest_rate', label: 'Loan Interest Rate', kind: 'percent' },
{ key: 'down_payment_percent', label: 'Down Payment', kind: 'percent' },
{
  key: 'holding_period_years',
  label: 'Holding Period (Years)',
  kind: 'number'
},
{
  key: 'projected_sale_price',
  label: 'Projected Sale Price',
  kind: 'currency'
},
{ key: 'selling_cost_percent', label: 'Selling Cost', kind: 'percent' },
{
  key: 'annual_appreciation_percent',
  label: 'Annual Appreciation',
  kind: 'percent'
}];


// Human-readable labels for assumption keys (used across the UI).
export const ASSUMPTION_LABELS: Record<string, string> = {
  purchase_price_source: 'Purchase Price Source',
  down_payment_percent: 'Down Payment %',
  loan_term_years: 'Loan Term (Years)',
  loan_interest_rate: 'Loan Interest Rate',
  closing_cost_percent: 'Closing Cost %',
  repair_budget: 'Repair Budget',
  improvement_budget: 'Improvement Budget',
  maintenance_reserve_annual_percent: 'Maintenance Reserve %',
  insurance_monthly: 'Insurance (Monthly)',
  annual_property_tax: 'Annual Property Tax',
  hoa_monthly: 'HOA (Monthly)',
  expected_rent_monthly: 'Expected Rent (Monthly)',
  vacancy_reserve_percent: 'Vacancy Reserve %',
  property_management_percent: 'Property Management %',
  holding_period_years: 'Holding Period (Years)',
  annual_appreciation_percent: 'Annual Appreciation %',
  projected_sale_price: 'Projected Sale Price',
  selling_cost_percent: 'Selling Cost %'
};
