# Axiom Backend

Spring Boot backend for the Listing Analysis Tracker MVP.

It implements the initial SAD-aligned API with in-memory storage:

- `GET /health`
- `POST /api/listings`
- `GET /api/listings`
- `GET /api/listings/:listing_id`
- `PATCH /api/listings/:listing_id`
- `POST /api/listings/:listing_id/analyses`
- `DELETE /api/listings/:listing_id`

Run locally:

```sh
mvn spring-boot:run
```

Default port: `4000`.

## Backend logs

The backend logs missing calculation inputs, complete structured LLM payloads,
web-search activity, sources, and token consumption at `INFO`.

Useful event names:

- `analysis.completed`
- `ai.openai.request_payload`
- `ai.openai.response_payload`
- `ai.openai.token_usage`

Fact extraction and qualitative listing analysis happen in one OpenAI Responses
API request using strict structured output and mandatory hosted `web_search`.
The model retrieves the listing URL, returns extracted facts and financial
inputs, and performs the investment analysis. Consulted URLs are stored in
`llm_web_sources` and logged with the `ai.openai.web_search` event.

The default model is `gpt-5.5` and can be changed with
`OPENAI_ANALYSIS_MODEL`. Sensitive URL query values are redacted from logs.
Because user notes and model payloads are logged, production log access and
retention should be restricted. If the OpenAI request fails, the analysis is
marked `failed`; no local or simulated response is generated.

```sh
export OPENAI_API_KEY="..."
docker compose up --build
```

Private or signed listing pages may still be unavailable to hosted web search.
Those sources require an authorized MLS API or another authenticated ingestion
method.
