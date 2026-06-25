# PRD: Listing Analysis Tracker

## Overview

The Listing Analysis Tracker is a web application for capturing residential real estate listing URLs, performing deterministic financial and property calculations, sending structured analysis inputs to an external LLM for qualitative review, and storing the resulting analysis for later management. The core analysis is centered on two use cases: whether the unit can work as a rental, and whether buying the unit could produce a profitable resale outcome in the future.

The MVP supports URL capture for Zillow, Redfin, Realtor.com, public MLS or brokerage pages, and generic public listing URLs. Automated parsing is best effort. Manual entry and user overrides are required parts of the first version so the app remains useful even when a listing page cannot be parsed reliably.

Detailed analysis requirements are defined in [Listing Analysis Specification](./listing-analysis.md).

## Goals

- Let a user submit a listing URL and receive a structured rental and resale investment analysis.
- Separate deterministic calculations from LLM-generated commentary.
- Account for repair, improvement, holding, financing, and selling costs in the analysis.
- Store every listing and analysis in a database so prior work can be searched, reviewed, updated, and deleted.
- Present the analysis in a clean UI that makes financial metrics, risks, missing information, and approval status easy to scan.

## Non-Goals

- Full automated underwriting.
- Guaranteed extraction from every listing site.
- Automated offer generation.
- Real-time MLS integration.
- Multi-user collaboration in the MVP.
- Browser automation or paid scraping provider dependency for core MVP functionality.
- Multiple named analysis profiles in the first version.

## Target User

The MVP is for a single user reviewing many property listings over time. The user needs a repeatable way to compare listings, preserve notes, and understand why a listing was approved, rejected, or marked for review.

## MVP Scope

### 1. Submit Listing URL and Analyze

The user can paste a listing URL into the app. The backend creates a listing record, attempts lightweight metadata extraction where possible, applies deterministic calculations from parsed and user-entered facts, and sends the structured payload to the LLM for additional rental and resale analysis.

Acceptance criteria:

- User can submit a valid URL.
- App stores the submitted URL immediately.
- App supports Zillow, Redfin, Realtor.com, public MLS or brokerage pages, and generic public listing URLs as saved sources.
- App records parsing status: `pending`, `parsed`, `partial`, or `failed`.
- App lets the user manually enter or correct required facts when parsing is partial or failed.
- App performs deterministic calculations when required inputs are present.
- App calculates rental viability metrics such as rent-to-cost, cash flow, break-even rent, cap rate, and cash-on-cash return when inputs are available.
- App calculates resale investment metrics such as total acquisition basis, projected resale value, estimated selling costs, net resale profit, and return on invested cash when inputs are available.
- App includes repair and improvement costs in both rental and resale calculations.
- App marks calculations with missing inputs as unavailable rather than guessing.
- App sends structured deterministic results to the LLM.
- App stores LLM output as structured JSON.
- App displays analysis status: `queued`, `analyzing`, `complete`, or `failed`.

### 2. Access Stored Analyses in the UI

The user can browse saved listings and open a formatted analysis detail view.

Acceptance criteria:

- User can view all saved listings in a list or table.
- List shows address or URL, asking price, approval status, rental cash flow, resale profit potential, price per square foot, and last analyzed date when available.
- Detail view shows deterministic metrics separately from LLM commentary.
- Detail view separates rental viability from resale investment potential.
- Detail view includes a calculation audit panel showing formulas and inputs.
- Detail view includes missing information and due diligence questions.
- Analysis data is stored in database-ready structured fields.

### 3. Manage Listings

The portal allows the user to manage listing records.

Acceptance criteria:

- User can create a listing by URL.
- User can read listing details and prior analyses.
- User can update user notes, assumptions, and manually corrected facts.
- User can re-run deterministic calculations and LLM analysis after updates.
- User can delete a listing.
- Deleted listings are soft deleted and removed from the default UI.

## Key Screens

### Listing Inbox

Purpose: Fast entry and triage.

Content:

- URL input.
- Submit button.
- Recent submissions with status.
- Error states for invalid URL, fetch failure, and LLM failure.

### Listings Dashboard

Purpose: Compare tracked listings.

Content:

- Sortable listings table.
- Filters for approval status, analysis status, price range, rental cash flow range, and resale return range.
- Key metrics: price, price per square foot, estimated rental cash flow, cap rate, total cash needed, projected resale profit, projected resale return, and last analyzed date.

### Listing Detail

Purpose: Inspect one listing deeply.

Content:

- Listing header and source URL.
- Deterministic metrics grid split into rental viability and resale investment potential.
- Financial assumptions and editable overrides.
- Repair, improvement, holding-period, and resale assumptions.
- LLM summary, strengths, risks, and missing information.
- Due diligence checklist.
- Raw facts and calculation audit.
- Actions: edit, re-analyze, archive/delete.

## Data Requirements

The MVP must store:

- Listing URL.
- Parsed listing facts.
- User overrides.
- One editable default analysis profile, stored as `profile_default`.
- Default financing assumptions: 20 percent down payment, 30-year loan term, 3 percent closing costs, 0 dollar repair budget, 0 dollar improvement budget, 1 percent annual maintenance reserve, 5 percent vacancy reserve, and optional 8 percent property management reserve.
- User-entered assumptions for interest rate, insurance, annual property tax, HOA, expected rent, holding period, future sale price or appreciation rate, and selling cost rate unless those values are parsed or explicitly confirmed by the user.
- Deterministic calculation results.
- LLM prompt payload metadata.
- LLM structured output.
- Status fields.
- Timestamps.

## LLM Requirements

The LLM receives structured JSON, not raw UI state. The LLM must return JSON that conforms to the contract defined in the SAD. The app must validate the response before persisting it. Blank financing, taxes, insurance, HOA, rent, repair, improvement, holding-period, and resale values are passed as missing inputs rather than hidden default estimates.

## Success Metrics

- User can analyze a new listing in under one minute after submitting a URL, excluding third-party latency.
- At least 90 percent of analyses produce a valid structured record when required inputs are present.
- User can compare previously analyzed listings without re-running analysis.
- User can identify whether a listing looks stronger as a rental, a future resale investment, both, or neither.
- User can identify missing data and next due diligence steps from the detail screen.
