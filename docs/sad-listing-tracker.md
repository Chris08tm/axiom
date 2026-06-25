# SAD: Listing Analysis Tracker

## System Overview

The Listing Analysis Tracker is a web app backed by an API, relational database, deterministic analysis service, listing ingestion service, and external LLM analysis service.

Primary flow:

1. User submits a listing URL.
2. API creates a listing record.
3. Ingestion service attempts lightweight metadata extraction and records missing required facts.
4. Deterministic analysis service calculates auditable metrics.
5. LLM analysis service receives structured inputs and returns structured qualitative analysis.
6. API persists all outputs.
7. UI renders listing status, calculations, and LLM analysis.

## Architecture Components

- Web UI: Listing submission, dashboard, detail view, edit forms, delete action.
- API server: Auth boundary, CRUD endpoints, validation, orchestration.
- Database: Stores listings, facts, assumptions, calculation results, LLM outputs, and status.
- Job worker: Runs ingestion, deterministic calculations, and LLM calls asynchronously.
- Listing parser: Performs best-effort lightweight extraction from public listing URLs. Manual user entry and overrides are required MVP capabilities.
- Calculation engine: Pure deterministic functions with versioned formulas.
- LLM client: Builds prompt payload, calls the model, validates structured output.

## MVP Technical Decisions

- Supported sources: Zillow, Redfin, Realtor.com, public MLS or brokerage listing pages, and generic public listing URLs.
- Parsing strategy: manual entry plus best-effort lightweight metadata extraction. Browser automation and paid scraping providers are out of scope for MVP core functionality.
- Analysis profiles: one editable default profile, represented as `profile_default`. Keep `analysis_profile_id` in contracts and tables for future multiple profile support.
- Delete behavior: soft delete by setting `deleted_at` and hiding deleted listings from default queries.
- Default assumptions: use the profile values defined in the Listing Analysis Specification. Blank financing, taxes, insurance, HOA, rent, repair, improvement, holding-period, and resale values stay blank and produce missing-input calculation results.

## API Contracts

### Create Listing

`POST /api/listings`

Request:

```json
{
  "listing_url": "https://example.com/listing/123",
  "user_notes": "Looks promising because it is near downtown.",
  "analysis_profile_id": "profile_default"
}
```

Response:

```json
{
  "listing_id": "lst_01JZ0000000000000000000000",
  "analysis_id": "ana_01JZ0000000000000000000000",
  "status": "queued"
}
```

### List Listings

`GET /api/listings?approval_status=needs_review&sort=-last_analyzed_at`

Response:

```json
{
  "items": [
    {
      "listing_id": "lst_01JZ0000000000000000000000",
      "listing_url": "https://example.com/listing/123",
      "display_name": "123 Main St",
      "asking_price": 425000,
      "approval_status": "needs_review",
      "analysis_status": "complete",
      "price_per_square_foot": 283.33,
      "estimated_monthly_rental_cash_flow": -126.5,
      "net_resale_profit": 41250,
      "combined_projected_return_percent": 18.4,
      "last_analyzed_at": "2026-06-24T22:15:00Z"
    }
  ],
  "next_cursor": null
}
```

### Get Listing Detail

`GET /api/listings/{listing_id}`

Response:

```json
{
  "listing": {
    "listing_id": "lst_01JZ0000000000000000000000",
    "listing_url": "https://example.com/listing/123",
    "display_name": "123 Main St",
    "status": "active",
    "created_at": "2026-06-24T22:10:00Z",
    "updated_at": "2026-06-24T22:15:00Z"
  },
  "facts": {},
  "assumptions": {},
  "latest_analysis": {}
}
```

### Update Listing

`PATCH /api/listings/{listing_id}`

Request:

```json
{
  "user_notes": "Updated note after reviewing HOA rules.",
  "overrides": {
    "estimated_monthly_rent": {
      "value": 2800,
      "source": "user",
      "confidence": "medium"
    },
    "repair_budget": {
      "value": 12000,
      "source": "user",
      "confidence": "medium"
    },
    "improvement_budget": {
      "value": 18000,
      "source": "user",
      "confidence": "medium"
    },
    "hoa_monthly": {
      "value": 325,
      "source": "user",
      "confidence": "high"
    }
  }
}
```

Response:

```json
{
  "listing_id": "lst_01JZ0000000000000000000000",
  "updated_at": "2026-06-24T22:20:00Z"
}
```

### Re-Analyze Listing

`POST /api/listings/{listing_id}/analyses`

Request:

```json
{
  "reason": "assumptions_updated",
  "run_llm": true
}
```

Response:

```json
{
  "analysis_id": "ana_01JZ0000000000000000000001",
  "status": "queued"
}
```

### Delete Listing

`DELETE /api/listings/{listing_id}`

Response:

```json
{
  "listing_id": "lst_01JZ0000000000000000000000",
  "deleted": true,
  "deleted_at": "2026-06-24T22:25:00Z"
}
```

## JSON Structures

### Field Value

```json
{
  "value": 425000,
  "source": "listing_parse",
  "confidence": "high",
  "last_updated_at": "2026-06-24T22:12:00Z"
}
```

Allowed sources:

- `user`
- `listing_parse`
- `calculation`
- `llm`
- `external_provider`

Allowed confidence values:

- `high`
- `medium`
- `low`
- `unknown`

### Listing Facts

```json
{
  "address": {
    "value": "123 Main St, Example, NY 10001",
    "source": "listing_parse",
    "confidence": "medium",
    "last_updated_at": "2026-06-24T22:12:00Z"
  },
  "asking_price": {
    "value": 425000,
    "source": "listing_parse",
    "confidence": "high",
    "last_updated_at": "2026-06-24T22:12:00Z"
  },
  "bedrooms": {
    "value": 3,
    "source": "listing_parse",
    "confidence": "high",
    "last_updated_at": "2026-06-24T22:12:00Z"
  },
  "bathrooms": {
    "value": 2,
    "source": "listing_parse",
    "confidence": "high",
    "last_updated_at": "2026-06-24T22:12:00Z"
  },
  "square_feet": {
    "value": 1500,
    "source": "listing_parse",
    "confidence": "medium",
    "last_updated_at": "2026-06-24T22:12:00Z"
  }
}
```

### Calculation Result

```json
{
  "formula_version": "real_estate_v1",
  "currency": "USD",
  "results": {
    "price_per_square_foot": {
      "value": 283.33,
      "source": "calculation",
      "confidence": "high",
      "last_updated_at": "2026-06-24T22:13:00Z",
      "formula": "asking_price / square_feet",
      "inputs": {
        "asking_price": 425000,
        "square_feet": 1500
      }
    },
    "estimated_monthly_rental_cash_flow": {
      "value": -126.5,
      "source": "calculation",
      "confidence": "medium",
      "last_updated_at": "2026-06-24T22:13:00Z",
      "formula": "estimated_monthly_rent - estimated_monthly_all_in_cost",
      "inputs": {
        "estimated_monthly_rent": 2800,
        "estimated_monthly_all_in_cost": 2926.5
      }
    },
    "net_resale_profit": {
      "value": 41250,
      "source": "calculation",
      "confidence": "medium",
      "last_updated_at": "2026-06-24T22:13:00Z",
      "formula": "projected_sale_price - estimated_selling_costs - remaining_loan_balance - total_cash_needed",
      "inputs": {
        "projected_sale_price": 520000,
        "estimated_selling_costs": 31200,
        "remaining_loan_balance": 331550,
        "total_cash_needed": 116000
      }
    },
    "combined_projected_return_on_cash": {
      "value": 0.184,
      "source": "calculation",
      "confidence": "medium",
      "last_updated_at": "2026-06-24T22:13:00Z",
      "formula": "(annual_rental_cash_flow * holding_period_years + net_resale_profit) / total_cash_needed",
      "inputs": {
        "annual_rental_cash_flow": -1518,
        "holding_period_years": 5,
        "net_resale_profit": 41250,
        "total_cash_needed": 116000
      }
    }
  },
  "missing_inputs": [
    {
      "metric": "cap_rate",
      "missing_fields": ["operating_expenses_annual"]
    }
  ]
}
```

### LLM Output

```json
{
  "approval_status": "needs_review",
  "confidence": "medium",
  "executive_summary": "The listing has weak near-term rental cash flow but moderate resale upside if the repair and improvement budget leads to the projected future sale price.",
  "rentability": {
    "score": 48,
    "label": "weak",
    "summary": "The unit is close to break-even but does not cover the full all-in monthly cost under the supplied rent, vacancy, and management assumptions."
  },
  "resale_profit_potential": {
    "score": 70,
    "label": "moderate",
    "summary": "The projected resale case can produce a profit after selling costs and loan payoff, but depends on the repair and improvement budget staying controlled."
  },
  "overall_investment_fit": {
    "score": 62,
    "label": "moderate"
  },
  "strengths": [
    {
      "title": "Moderate resale upside",
      "detail": "The projected sale case remains profitable after estimated selling costs, remaining loan payoff, and upfront repair and improvement costs."
    }
  ],
  "risks": [
    {
      "title": "Negative estimated cash flow",
      "detail": "The current calculation shows monthly rental cash flow below zero after vacancy and property management reserves."
    },
    {
      "title": "Repair budget sensitivity",
      "detail": "Resale profit depends on repair and improvement costs staying near the supplied budget."
    }
  ],
  "missing_information": [
    "Confirmed property taxes",
    "HOA rules and rental restrictions"
  ],
  "due_diligence_questions": [
    "Are there rental restrictions in the HOA documents?",
    "What repairs are visible in the inspection report?"
  ],
  "ui_highlights": [
    {
      "label": "Rental cash flow",
      "value": "-$126.50/mo",
      "tone": "warning"
    },
    {
      "label": "Projected resale profit",
      "value": "$41,250",
      "tone": "positive"
    }
  ]
}
```

## Database Design

Recommended database: PostgreSQL.

### `listings`

```sql
CREATE TABLE listings (
  id TEXT PRIMARY KEY,
  listing_url TEXT NOT NULL,
  normalized_url TEXT NOT NULL,
  display_name TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  user_notes TEXT,
  analysis_profile_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
```

Indexes:

```sql
CREATE UNIQUE INDEX listings_normalized_url_active_idx
  ON listings (normalized_url)
  WHERE deleted_at IS NULL;

CREATE INDEX listings_status_updated_idx
  ON listings (status, updated_at DESC);
```

### `listing_facts`

```sql
CREATE TABLE listing_facts (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  facts JSONB NOT NULL,
  parser_name TEXT,
  parser_version TEXT,
  parse_status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### `listing_assumptions`

```sql
CREATE TABLE listing_assumptions (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  analysis_profile_id TEXT NOT NULL DEFAULT 'profile_default',
  assumptions JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Default Assumptions JSON

```json
{
  "analysis_profile_id": "profile_default",
  "profile_name": "Default",
  "purchase_price_source": "asking_price",
  "down_payment_percent": 0.2,
  "loan_term_years": 30,
  "loan_interest_rate": null,
  "closing_cost_percent": 0.03,
  "repair_budget": 0,
  "improvement_budget": 0,
  "maintenance_reserve_annual_percent": 0.01,
  "insurance_monthly": null,
  "annual_property_tax": null,
  "hoa_monthly": null,
  "expected_rent_monthly": null,
  "vacancy_reserve_percent": 0.05,
  "property_management_percent": 0.08,
  "property_management_enabled": true,
  "holding_period_years": null,
  "annual_appreciation_percent": null,
  "projected_sale_price": null,
  "selling_cost_percent": null
}
```

### `listing_analyses`

```sql
CREATE TABLE listing_analyses (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  formula_version TEXT NOT NULL,
  calculation_results JSONB NOT NULL,
  llm_request JSONB,
  llm_response JSONB,
  llm_model TEXT,
  approval_status TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);
```

Indexes:

```sql
CREATE INDEX listing_analyses_listing_created_idx
  ON listing_analyses (listing_id, created_at DESC);

CREATE INDEX listing_analyses_approval_idx
  ON listing_analyses (approval_status);
```

## LLM Call Contract

The app calls the external LLM after deterministic calculations complete. The prompt must clearly separate facts, calculations, assumptions, and requested output.

### LLM Input Payload

```json
{
  "task": "analyze_real_estate_listing",
  "schema_version": "listing_analysis_v1",
  "strategy_focus": "balanced",
  "listing": {
    "listing_id": "lst_01JZ0000000000000000000000",
    "listing_url": "https://example.com/listing/123"
  },
  "facts": {},
  "assumptions": {},
  "calculation_results": {},
  "missing_calculation_inputs": [],
  "user_notes": "Looks promising because it is near downtown."
}
```

### System Prompt

```text
You are a structured real estate listing analysis assistant. Analyze the listing for rental viability and future resale profit potential. Use only the provided facts, assumptions, and deterministic calculations. Do not invent numeric facts. If information is missing, call it out in missing_information. Return only valid JSON matching the requested schema. Distinguish deterministic metrics from qualitative judgment. Be concise and suitable for display in a property analysis UI.
```

### User Prompt Template

```text
Analyze this listing using the supplied JSON.

Rules:
- Do not modify deterministic calculation values.
- Do not infer unavailable numeric fields.
- Explain the key drivers of rentability and resale profit potential.
- Consider repair, improvement, holding, financing, and selling costs when discussing investment quality.
- Use approval_status approved, needs_review, or rejected.
- Return JSON only.

Input JSON:
{{llm_input_payload}}
```

### Required LLM Response Schema

```json
{
  "type": "object",
  "required": [
    "approval_status",
    "confidence",
    "executive_summary",
    "rentability",
    "resale_profit_potential",
    "overall_investment_fit",
    "strengths",
    "risks",
    "missing_information",
    "due_diligence_questions",
    "ui_highlights"
  ],
  "properties": {
    "approval_status": {
      "type": "string",
      "enum": ["approved", "needs_review", "rejected"]
    },
    "confidence": {
      "type": "string",
      "enum": ["high", "medium", "low"]
    },
    "executive_summary": {
      "type": "string"
    },
    "rentability": {
      "type": "object",
      "required": ["score", "label", "summary"],
      "properties": {
        "score": {
          "type": "integer",
          "minimum": 0,
          "maximum": 100
        },
        "label": {
          "type": "string",
          "enum": ["strong", "moderate", "weak"]
        },
        "summary": {
          "type": "string"
        }
      }
    },
    "resale_profit_potential": {
      "type": "object",
      "required": ["score", "label", "summary"],
      "properties": {
        "score": {
          "type": "integer",
          "minimum": 0,
          "maximum": 100
        },
        "label": {
          "type": "string",
          "enum": ["strong", "moderate", "weak"]
        },
        "summary": {
          "type": "string"
        }
      }
    },
    "overall_investment_fit": {
      "type": "object",
      "required": ["score", "label"],
      "properties": {
        "score": {
          "type": "integer",
          "minimum": 0,
          "maximum": 100
        },
        "label": {
          "type": "string",
          "enum": ["strong", "moderate", "weak"]
        }
      }
    },
    "strengths": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["title", "detail"],
        "properties": {
          "title": { "type": "string" },
          "detail": { "type": "string" }
        }
      }
    },
    "risks": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["title", "detail"],
        "properties": {
          "title": { "type": "string" },
          "detail": { "type": "string" }
        }
      }
    },
    "missing_information": {
      "type": "array",
      "items": { "type": "string" }
    },
    "due_diligence_questions": {
      "type": "array",
      "items": { "type": "string" }
    },
    "ui_highlights": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["label", "value", "tone"],
        "properties": {
          "label": { "type": "string" },
          "value": { "type": "string" },
          "tone": {
            "type": "string",
            "enum": ["positive", "neutral", "warning", "negative"]
          }
        }
      }
    }
  }
}
```

## Validation Rules

- Validate listing URL before persistence.
- Normalize URL before duplicate checks.
- Validate LLM output against schema before saving as complete.
- Store failed LLM responses for debugging only if they do not contain sensitive data.
- Never overwrite user overrides with parsed facts.
- Re-run calculations whenever assumptions or facts change.
- Store calculation version with every analysis.
- Exclude rows with `deleted_at IS NOT NULL` from default listing queries.
- Treat null default assumptions as missing inputs, not zero values.
- Keep rental viability calculations separate from resale profit calculations, then derive combined projected profit and return only when both tracks have sufficient inputs.

## Status Model

Listing status:

- `active`
- `archived`
- `deleted`

Parse status:

- `pending`
- `parsed`
- `partial`
- `failed`

Analysis status:

- `queued`
- `analyzing`
- `complete`
- `failed`

Approval status:

- `approved`
- `needs_review`
- `rejected`

## Implementation Notes

- Keep calculation functions pure and unit tested.
- Treat JSONB as the flexible MVP storage layer, but promote frequently queried fields to columns if dashboard performance requires it.
- Use background jobs so URL submission returns quickly.
- Add an idempotency key for listing submission if the UI retries requests.
- Preserve each analysis run instead of mutating old analyses.
- The UI should always render partial results when parsing or LLM analysis fails but deterministic data exists.
