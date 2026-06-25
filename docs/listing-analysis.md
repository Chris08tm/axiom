# Listing Analysis Specification

## Purpose

Listing analysis converts a listing URL into a structured, repeatable record that combines deterministic calculations with LLM-assisted qualitative review. The analysis is centered on two investment tracks: rentability and future resale profit potential. The deterministic layer should be auditable and reproducible. The LLM layer should explain tradeoffs, flag risks, and produce a concise recommendation that is stored separately from computed facts.

This first pass assumes real estate listings. The model can later be generalized to other listing categories by introducing a `listing_type`-specific schema.

## Analysis Inputs

Minimum user input:

- `listing_url`: Public listing URL supplied by the user.
- `user_notes`: Optional free-text notes about why the listing is interesting.
- `analysis_profile_id`: Defaults to `profile_default` in the MVP. The first version supports one editable profile while preserving the identifier for future multi-profile support.
- `strategy_focus`: Optional user preference of `rental`, `resale`, or `balanced`. Defaults to `balanced`.

Fetched or parsed listing data:

- Address or approximate location.
- Asking price.
- Property type.
- Bedrooms and bathrooms.
- Square footage.
- Lot size when available.
- Year built.
- HOA or condo fees when available.
- Taxes when available.
- Listing description.
- Listing photos metadata when available.
- Days on market when available.
- Seller or agent provided facts.

Manual overrides:

- User can correct parsed facts.
- User can add missing assumptions.
- User can mark a fact as unknown rather than estimated.

## MVP Ingestion Policy

The MVP supports URL capture for Zillow, Redfin, Realtor.com, public MLS or brokerage pages, and generic public listing URLs. Source-specific parsing is best effort. Manual entry and user overrides are part of the core product, not a fallback edge case.

The app should not rely on browser automation or a paid scraping provider for the first version. It should attempt lightweight metadata extraction where available, then ask the user to complete missing fields required for deterministic calculations.

## Default Analysis Profile

The MVP uses one editable default analysis profile:

- Purchase price: listing asking price.
- Down payment: 20 percent.
- Loan term: 30 years.
- Interest rate: blank until configured by the user.
- Closing costs: 3 percent of purchase price.
- Repair budget: 0 dollars.
- Improvement budget: 0 dollars.
- Maintenance reserve: 1 percent of purchase price annually.
- Insurance: user-entered monthly estimate.
- Property taxes: parsed or user-entered annual amount.
- HOA: parsed or user-entered monthly amount, defaulting to 0 only when the user confirms no HOA.
- Expected rent: user-entered monthly estimate.
- Vacancy reserve: 5 percent of monthly rent.
- Property management: 8 percent of monthly rent, user-toggleable.
- Holding period: user-entered number of years.
- Future sale price or annual appreciation rate: user-entered.
- Selling costs: user-entered percentage, defaulting to blank until configured.

Blank assumptions remain missing inputs. The system must not silently substitute hidden values for financing, taxes, insurance, HOA, rent, repair costs, improvement costs, holding period, sale price, appreciation, or selling costs.

## Deterministic Data

Deterministic data is either parsed from the listing, entered by the user, or calculated from known assumptions. The system must store source and confidence metadata for each parsed field.

Core fields:

- `asking_price`
- `bedrooms`
- `bathrooms`
- `square_feet`
- `lot_square_feet`
- `year_built`
- `hoa_monthly`
- `annual_property_tax`
- `estimated_monthly_rent`
- `insurance_monthly`
- `maintenance_monthly`
- `vacancy_reserve_percent`
- `property_management_percent`
- `down_payment_percent`
- `loan_interest_rate`
- `loan_term_years`
- `closing_cost_percent`
- `repair_budget`
- `improvement_budget`
- `holding_period_years`
- `annual_appreciation_percent`
- `projected_sale_price`
- `selling_cost_percent`

Required calculations:

- Price per square foot: `asking_price / square_feet`.
- Estimated loan amount: `asking_price - down_payment_amount`.
- Down payment amount: `asking_price * down_payment_percent`.
- Estimated closing costs: `asking_price * closing_cost_percent`.
- Repair and improvement budget: `repair_budget + improvement_budget`.
- Total acquisition basis: `asking_price + estimated_closing_costs + repair_budget + improvement_budget`.
- Total cash needed: `down_payment_amount + estimated_closing_costs + repair_budget + improvement_budget`.
- Monthly principal and interest using standard amortization.
- Estimated monthly taxes: `annual_property_tax / 12`.
- Estimated monthly vacancy reserve: `estimated_monthly_rent * vacancy_reserve_percent`.
- Estimated monthly property management: `estimated_monthly_rent * property_management_percent` when enabled.
- Estimated monthly operating cost: taxes, insurance, HOA, maintenance, vacancy reserve, property management, and any other recurring fixed costs.
- Estimated monthly all-in cost: principal, interest, taxes, insurance, HOA, maintenance, vacancy reserve, and property management.
- Estimated rental cash flow: `estimated_monthly_rent - estimated_monthly_all_in_cost`.
- Gross rent multiplier: `asking_price / annual_gross_rent`.
- Gross yield: `annual_gross_rent / asking_price`.
- Simple cap rate when operating expenses are available: `net_operating_income / total_acquisition_basis`.
- Break-even rent: estimated monthly all-in cost.
- Rental cash-on-cash return when rent and cash needed are available: `annual_cash_flow / total_cash_needed`.
- Projected sale price from appreciation when sale price is not directly supplied: `asking_price * (1 + annual_appreciation_percent) ^ holding_period_years`.
- Estimated selling costs: `projected_sale_price * selling_cost_percent`.
- Net resale proceeds before loan payoff: `projected_sale_price - estimated_selling_costs`.
- Estimated remaining loan balance at sale using amortization schedule.
- Net resale proceeds after loan payoff: `projected_sale_price - estimated_selling_costs - remaining_loan_balance`.
- Net resale profit: `net_resale_proceeds_after_loan_payoff - total_cash_needed`.
- Resale return on invested cash: `net_resale_profit / total_cash_needed`.
- Combined projected profit: cumulative rental cash flow during holding period plus net resale profit.
- Combined return on invested cash: `combined_projected_profit / total_cash_needed`.
- Age of property: current year minus `year_built`.

Optional deterministic calculations:

- Comparable price range if comparable sales data is integrated later.
- Commute duration to saved locations if a maps provider is integrated later.
- Repair reserve based on age, property type, or user profile.
- Improvement value-add estimate if comparable resale data is integrated later.
- Risk flags based on deterministic thresholds, such as high HOA, missing square footage, unusually low price per square foot, negative rental cash flow, excessive repair burden, or resale return below target.

## LLM-Assisted Analysis

The LLM must not be treated as the source of truth for numeric facts. It should receive structured deterministic facts and calculations, then return structured analysis.

LLM responsibilities:

- Summarize the opportunity in plain language.
- Identify strengths, risks, and missing information.
- Explain which deterministic metrics drive rental viability and resale profit potential.
- Suggest due diligence questions.
- Produce an approval status for the listing analysis.
- Produce a short UI-ready recommendation.

LLM output categories:

- `executive_summary`
- `strengths`
- `risks`
- `missing_information`
- `due_diligence_questions`
- `rentability`
- `resale_profit_potential`
- `overall_investment_fit`
- `approval_status`
- `confidence`
- `ui_highlights`

Approval statuses:

- `approved`: Listing appears worth continued review as a rental, resale investment, or both based on supplied assumptions.
- `needs_review`: Listing has enough potential to track, but missing data or risk requires user review.
- `rejected`: Listing does not meet the configured rental or resale investment profile or has clear red flags.

## Data Provenance

Every material field should include:

- `value`
- `source`: `user`, `listing_parse`, `calculation`, `llm`, or `external_provider`
- `confidence`: `high`, `medium`, `low`, or `unknown`
- `last_updated_at`

Calculated fields should additionally store:

- Formula identifier.
- Inputs used.
- Calculation version.

## UI Formatting Goals

The analysis UI should be structured for scanning:

- Header with address, price, listing status, and approval status.
- Metric grids for rental viability and resale profit potential.
- Financial breakdown section.
- Repair and improvement assumptions with their impact on returns.
- LLM summary with strengths, risks, and missing information.
- Due diligence checklist.
- Raw parsed facts and calculation audit panel.
- Change history for user overrides and re-analysis.
