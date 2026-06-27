package com.axiom.backend.service;

import com.axiom.backend.exception.ApiException;
import com.axiom.backend.model.ListingRecord;
import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class ListingService {
  private static final Logger log = LoggerFactory.getLogger(ListingService.class);

  private final ListingCalculationService calculationService;
  private final OpenAiListingAnalysisService analysisService;
  private final List<ListingRecord> listings = new ArrayList<>();

  public ListingService(
      ListingCalculationService calculationService,
      OpenAiListingAnalysisService analysisService) {
    this.calculationService = calculationService;
    this.analysisService = analysisService;
  }

  public synchronized Map<String, Object> createListing(Map<String, Object> input) {
    String listingUrl = stringValue(input.get("listing_url"));
    if (!isValidHttpUrl(listingUrl)) {
      throw new ApiException(400, "listing_url must be a valid http or https URL");
    }

    String normalizedUrl = normalizeUrl(listingUrl);
    listings.stream()
        .filter(listing -> listing.deleted_at == null)
        .filter(listing -> listing.normalized_url.equals(normalizedUrl))
        .findFirst()
        .ifPresent(listing -> {
          throw new ApiException(
              409,
              "An active listing with this URL already exists",
              Map.of("listing_id", listing.listing_id));
        });

    ListingRecord listing = newListing(input);
    Map<String, Object> analysis = analyze(listing, "initial", true);
    listing.analyses.add(analysis);
    listings.add(0, listing);

    return map(
        "listing_id", listing.listing_id,
        "analysis_id", analysis.get("id"),
        "status", analysis.get("status"));
  }

  public synchronized Map<String, Object> listListings(Map<String, String> query) {
    boolean includeDeleted = "true".equals(query.get("include_deleted"));
    String approval = query.get("approval_status");
    String sort = query.getOrDefault("sort", "-last_analyzed_at");

    List<ListingRecord> rows = listings.stream()
        .filter(listing -> includeDeleted || listing.deleted_at == null)
        .filter(listing ->
            approval == null || approval.equals(latestAnalysis(listing).get("approval_status")))
        .sorted(summaryComparator(sort))
        .toList();
    return map("items", rows.stream().map(this::summary).toList(), "next_cursor", null);
  }

  public synchronized Map<String, Object> getListing(String id) {
    ListingRecord listing = findListing(id);
    return map(
        "listing", map(
            "listing_id", listing.listing_id,
            "listing_url", listing.listing_url,
            "normalized_url", listing.normalized_url,
            "display_name", listing.display_name,
            "status", listing.status,
            "user_notes", listing.user_notes,
            "analysis_profile_id", listing.analysis_profile_id,
            "parse_status", listing.parse_status,
            "created_at", listing.created_at,
            "updated_at", listing.updated_at,
            "deleted_at", listing.deleted_at),
        "facts", listing.facts,
        "assumptions", listing.assumptions,
        "analyses", listing.analyses);
  }

  public synchronized Map<String, Object> updateListing(
      String id,
      Map<String, Object> input) {
    ListingRecord listing = findListing(id);
    String now = now();

    if ("active".equals(input.get("status"))) {
      listing.status = "active";
      listing.deleted_at = null;
    } else if ("archived".equals(input.get("status"))) {
      listing.status = "archived";
    }
    if (input.get("user_notes") instanceof String notes) {
      listing.user_notes = notes;
    }

    applyFieldUpdates(listing.facts, input.get("facts"), now, "user");
    applyFieldUpdates(listing.assumptions, input.get("overrides"), now, "user");
    listing.updated_at = now;

    Map<String, Object> analysis = analyze(listing, "inputs_updated", true);
    listing.analyses.add(0, analysis);
    return map(
        "listing_id", listing.listing_id,
        "analysis_id", analysis.get("id"),
        "updated_at", listing.updated_at);
  }

  public synchronized Map<String, Object> createAnalysis(
      String id,
      Map<String, Object> input) {
    ListingRecord listing = findListing(id);
    String reason =
        input == null
            ? "manual_reanalyze"
            : stringValue(input.getOrDefault("reason", "manual_reanalyze"));
    boolean runLlm = input == null || !Boolean.FALSE.equals(input.get("run_llm"));
    Map<String, Object> analysis = analyze(listing, reason, runLlm);
    listing.analyses.add(0, analysis);
    listing.updated_at = now();
    return map("analysis_id", analysis.get("id"), "status", analysis.get("status"));
  }

  public synchronized Map<String, Object> deleteListing(String id) {
    ListingRecord listing = findListing(id);
    String now = now();
    listing.status = "deleted";
    listing.deleted_at = now;
    listing.updated_at = now;
    return map("listing_id", listing.listing_id, "deleted", true, "deleted_at", now);
  }

  private ListingRecord newListing(Map<String, Object> input) {
    String now = now();
    String listingUrl = stringValue(input.get("listing_url"));
    ListingRecord listing = new ListingRecord();
    listing.listing_id = id("lst");
    listing.listing_url = listingUrl;
    listing.normalized_url = normalizeUrl(listingUrl);
    listing.display_name = deriveDisplayName(listingUrl);
    listing.status = "active";
    listing.user_notes = stringValue(input.getOrDefault("user_notes", ""));
    listing.analysis_profile_id =
        stringValue(input.getOrDefault("analysis_profile_id", "profile_default"));
    listing.parse_status = "pending";
    listing.created_at = now;
    listing.updated_at = now;
    listing.deleted_at = null;
    listing.facts = defaultFacts(now);
    listing.assumptions = defaultAssumptions(now);
    return listing;
  }

  private Map<String, Object> analyze(
      ListingRecord listing,
      String reason,
      boolean runLlm) {
    String now = now();
    String analysisId = id("ana");
    Map<String, Object> analysisContext = map(
        "task", "analyze_real_estate_listing",
        "schema_version", "listing_web_analysis_v1",
        "strategy_focus", "balanced",
        "listing", map(
            "listing_id", listing.listing_id,
            "listing_url", safeUrl(listing.listing_url)),
        "facts", listing.facts,
        "assumptions", listing.assumptions,
        "user_notes", listing.user_notes);

    log.info(
        "analysis.started listing_id={} analysis_id={} reason={} run_llm={}",
        listing.listing_id,
        analysisId,
        reason,
        runLlm);

    OpenAiListingAnalysisService.AnalysisResult llmResult =
        runLlm
            ? analysisService.analyze(
                listing.listing_id,
                analysisId,
                listing.listing_url,
                analysisContext)
            : new OpenAiListingAnalysisService.AnalysisResult(
                null, Map.of(), Map.of(), Map.of(), List.of(), null, null);
    boolean failed = runLlm && llmResult.error() != null;
    if (!failed) {
      mergeExtractedFields(listing.facts, llmResult.extractedFacts(), now);
      mergeExtractedFields(listing.assumptions, llmResult.extractedAssumptions(), now);
      updateParseStatusAndDisplayName(listing);
    }
    Map<String, Object> calculations =
        calculationService.calculate(listing.facts, listing.assumptions, now);
    Map<String, Object> response = llmResult.response();

    Map<String, Object> analysis = map(
        "id", analysisId,
        "status", failed ? "failed" : "complete",
        "formula_version", ListingCalculationService.FORMULA_VERSION,
        "calculation_results", calculations,
        "llm_request", runLlm ? map("context", analysisContext) : null,
        "llm_response", response,
        "llm_model", llmResult.model(),
        "llm_token_usage", llmResult.tokenUsage(),
        "llm_web_sources", llmResult.webSources(),
        "approval_status", response == null ? null : response.get("approval_status"),
        "error_message", llmResult.error(),
        "reason", reason,
        "created_at", now,
        "completed_at", now());
    log.info(
        "analysis.completed listing_id={} analysis_id={} status={} model={} error={}",
        listing.listing_id,
        analysisId,
        analysis.get("status"),
        llmResult.model(),
        llmResult.error());
    return analysis;
  }

  private void mergeExtractedFields(
      Map<String, Map<String, Object>> target,
      Map<String, Object> extracted,
      String now) {
    extracted.forEach((key, rawField) -> {
      if (!(rawField instanceof Map<?, ?> sourceField)) return;
      String origin = stringValue(sourceField.get("origin"));
      if (!"web".equals(origin)) return;
      Object value = sourceField.get("value");
      if (value == null) return;
      Map<String, Object> current = target.get(key);
      if (current != null && "user".equals(current.get("source"))) return;
      String confidence = stringValue(sourceField.get("confidence"));
      target.put(
          key,
          map(
              "value", value,
              "source", "llm_web_extraction",
              "confidence", confidence.isBlank() ? "unknown" : confidence,
              "last_updated_at", now,
              "evidence", sourceField.get("evidence")));
    });
  }

  private void updateParseStatusAndDisplayName(ListingRecord listing) {
    long extractedCount = listing.facts.values().stream()
        .filter(field -> field.get("value") != null)
        .count();
    listing.parse_status =
        hasNumber(listing.facts, "asking_price") && hasNumber(listing.facts, "square_feet")
            ? "parsed"
            : extractedCount > 0 ? "partial" : "failed";
    Object address = listing.facts.get("address").get("value");
    if (address != null) listing.display_name = address.toString();
  }

  private ListingRecord findListing(String id) {
    return listings.stream()
        .filter(listing -> listing.listing_id.equals(id))
        .findFirst()
        .orElseThrow(() -> new ApiException(404, "Listing not found"));
  }

  private Map<String, Object> summary(ListingRecord listing) {
    Map<String, Object> latest = latestAnalysis(listing);
    Map<String, Object> calculations = castMap(latest.get("calculation_results"));
    Map<String, Object> results = castMap(calculations.get("results"));
    Double combined = metricValue(results, "combined_projected_return_on_cash");
    return map(
        "listing_id", listing.listing_id,
        "listing_url", listing.listing_url,
        "display_name", listing.display_name,
        "asking_price", fieldNumber(listing.facts, "asking_price"),
        "approval_status", latest.get("approval_status"),
        "analysis_status", latest.get("status"),
        "price_per_square_foot", metricValue(results, "price_per_square_foot"),
        "estimated_monthly_rental_cash_flow",
            metricValue(results, "estimated_monthly_rental_cash_flow"),
        "net_resale_profit", metricValue(results, "net_resale_profit"),
        "combined_projected_return_percent", combined == null ? null : combined * 100,
        "last_analyzed_at", latest.get("completed_at"));
  }

  private Comparator<ListingRecord> summaryComparator(String sort) {
    int direction = sort.startsWith("-") ? -1 : 1;
    String key = sort.replaceFirst("^-", "");
    return (left, right) -> {
      int result;
      if ("asking_price".equals(key)) {
        result = Double.compare(
            defaultNegativeInfinity(fieldNumber(left.facts, "asking_price")),
            defaultNegativeInfinity(fieldNumber(right.facts, "asking_price")));
      } else if ("display_name".equals(key)) {
        result = left.display_name.compareToIgnoreCase(right.display_name);
      } else {
        result = stringValue(latestAnalysis(left).get("completed_at"))
            .compareTo(stringValue(latestAnalysis(right).get("completed_at")));
      }
      return direction * result;
    };
  }

  private Map<String, Map<String, Object>> defaultFacts(String now) {
    Map<String, Map<String, Object>> facts = new LinkedHashMap<>();
    for (String key : List.of(
        "address", "asking_price", "bedrooms", "bathrooms", "square_feet")) {
      facts.put(key, field(null, "listing_parse", "unknown", now));
    }
    return facts;
  }

  private Map<String, Map<String, Object>> defaultAssumptions(String now) {
    Map<String, Object> defaults = new LinkedHashMap<>();
    defaults.put("down_payment_percent", 0.2);
    defaults.put("loan_term_years", 30);
    defaults.put("loan_interest_rate", null);
    defaults.put("closing_cost_percent", 0.03);
    defaults.put("repair_budget", 0);
    defaults.put("improvement_budget", 0);
    defaults.put("maintenance_reserve_annual_percent", 0.01);
    defaults.put("insurance_monthly", null);
    defaults.put("annual_property_tax", null);
    defaults.put("hoa_monthly", null);
    defaults.put("expected_rent_monthly", null);
    defaults.put("vacancy_reserve_percent", 0.05);
    defaults.put("property_management_percent", 0.08);
    defaults.put("property_management_enabled", 1);
    defaults.put("holding_period_years", null);
    defaults.put("annual_appreciation_percent", null);
    defaults.put("projected_sale_price", null);
    defaults.put("selling_cost_percent", null);

    Map<String, Map<String, Object>> assumptions = new LinkedHashMap<>();
    defaults.forEach((key, value) -> assumptions.put(
        key,
        field(
            value,
            "profile_default",
            value == null ? "unknown" : "high",
            now)));
    return assumptions;
  }

  private void applyFieldUpdates(
      Map<String, Map<String, Object>> target,
      Object rawUpdates,
      String now,
      String defaultSource) {
    if (!(rawUpdates instanceof Map<?, ?> updates)) return;
    updates.forEach((rawKey, rawValue) -> {
      if (!(rawKey instanceof String key) || !(rawValue instanceof Map<?, ?> input)) return;
      if (!input.containsKey("value")) return;
      String source =
          stringValue(input.containsKey("source") ? input.get("source") : defaultSource);
      String confidence =
          stringValue(input.containsKey("confidence") ? input.get("confidence") : "medium");
      target.put(key, field(input.get("value"), source, confidence, now));
    });
  }

  private Map<String, Object> latestAnalysis(ListingRecord listing) {
    if (listing.analyses.isEmpty()) return Map.of();
    return listing.analyses.get(0);
  }

  private Map<String, Object> field(
      Object value,
      String source,
      String confidence,
      String now) {
    return map(
        "value", value,
        "source", source,
        "confidence", confidence,
        "last_updated_at", now);
  }

  private boolean hasNumber(Map<String, Map<String, Object>> fields, String key) {
    return fieldNumber(fields, key) != null;
  }

  private Double fieldNumber(Map<String, Map<String, Object>> fields, String key) {
    Map<String, Object> field = fields.get(key);
    return field == null ? null : number(field.get("value"));
  }

  private Double metricValue(Map<String, Object> results, String key) {
    return number(castMap(results.get(key)).get("value"));
  }

  private Double number(Object value) {
    if (value == null) return null;
    if (value instanceof Number number) return number.doubleValue();
    try {
      return Double.parseDouble(value.toString());
    } catch (NumberFormatException exception) {
      return null;
    }
  }

  private String normalizeUrl(String url) {
    try {
      URI uri = URI.create(url);
      String host = uri.getHost() == null ? "" : uri.getHost().replaceFirst("^www\\.", "");
      String path = uri.getPath() == null ? "" : uri.getPath();
      return (host + path).replaceFirst("/$", "");
    } catch (IllegalArgumentException exception) {
      return url.trim().toLowerCase(Locale.US);
    }
  }

  private boolean isValidHttpUrl(String url) {
    try {
      URI uri = URI.create(url);
      return "http".equals(uri.getScheme()) || "https".equals(uri.getScheme());
    } catch (IllegalArgumentException exception) {
      return false;
    }
  }

  private String deriveDisplayName(String url) {
    try {
      URI uri = URI.create(url);
      String path = uri.getPath();
      if (path != null) {
        String[] segments = path.split("/");
        for (int index = segments.length - 1; index >= 0; index--) {
          if (!segments[index].isBlank()) {
            return segments[index].replace("-", " ").replace("_", " ");
          }
        }
      }
      return uri.getHost() == null ? "New Listing" : uri.getHost().replaceFirst("^www\\.", "");
    } catch (IllegalArgumentException exception) {
      return "New Listing";
    }
  }

  private String safeUrl(String rawUrl) {
    try {
      URI uri = URI.create(rawUrl);
      return new URI(uri.getScheme(), uri.getAuthority(), uri.getPath(), null, null).toString();
    } catch (Exception exception) {
      return "[invalid-url]";
    }
  }

  private String id(String prefix) {
    return prefix + "_" + UUID.randomUUID().toString().replace("-", "").substring(0, 24);
  }

  private String now() {
    return Instant.now().toString();
  }

  private String stringValue(Object value) {
    return value == null ? "" : value.toString();
  }

  private double defaultNegativeInfinity(Double value) {
    return value == null ? Double.NEGATIVE_INFINITY : value;
  }

  @SuppressWarnings("unchecked")
  private Map<String, Object> castMap(Object value) {
    if (value instanceof Map<?, ?> map) return (Map<String, Object>) map;
    return Map.of();
  }

  private Map<String, Object> map(Object... entries) {
    Map<String, Object> result = new LinkedHashMap<>();
    for (int index = 0; index < entries.length; index += 2) {
      result.put((String) entries[index], entries[index + 1]);
    }
    return result;
  }
}
