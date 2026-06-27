package com.axiom.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class OpenAiListingAnalysisService {
  private static final Logger log = LoggerFactory.getLogger(OpenAiListingAnalysisService.class);
  private static final String RESPONSES_URL = "https://api.openai.com/v1/responses";

  private final ObjectMapper objectMapper;
  private final HttpClient httpClient;
  private final String apiKey;
  private final String model;

  public OpenAiListingAnalysisService(
      ObjectMapper objectMapper,
      @Value("${openai.api-key:}") String apiKey,
      @Value("${openai.analysis-model:gpt-5.5}") String model) {
    this.objectMapper = objectMapper;
    this.apiKey = apiKey;
    this.model = model;
    this.httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();
  }

  public AnalysisResult analyze(
      String listingId,
      String analysisId,
      String listingUrl,
      Map<String, Object> analysisContext) {
    if (apiKey == null || apiKey.isBlank()) {
      return AnalysisResult.failed(model, "OPENAI_API_KEY is not configured");
    }
    long startedAt = System.nanoTime();
    try {
      Map<String, Object> request =
          request(listingUrl, analysisContext);
      log.info(
          "ai.openai.request_payload operation=listing_analysis listing_id={} analysis_id={} payload={}",
          listingId,
          analysisId,
          sanitizeForLog(objectMapper.writeValueAsString(request)));

      HttpRequest httpRequest = HttpRequest.newBuilder(URI.create(RESPONSES_URL))
          .timeout(Duration.ofSeconds(90))
          .header("Authorization", "Bearer " + apiKey)
          .header("Content-Type", "application/json")
          .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(request)))
          .build();
      HttpResponse<String> response =
          httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
      long durationMs = (System.nanoTime() - startedAt) / 1_000_000;

      if (response.statusCode() < 200 || response.statusCode() >= 300) {
        log.warn(
            "ai.openai.analysis.failed listing_id={} analysis_id={} model={} status_code={} duration_ms={} response={}",
            listingId,
            analysisId,
            model,
            response.statusCode(),
            durationMs,
            truncate(response.body(), 1000));
        return AnalysisResult.failed(model, "OpenAI returned HTTP " + response.statusCode());
      }

      JsonNode root = objectMapper.readTree(response.body());
      logTokenUsage(root, listingId, analysisId);
      List<Map<String, Object>> webSources = webSources(root);
      logWebSearch(root, webSources, listingId, analysisId);
      String outputText = findOutputText(root);
      if (outputText == null) {
        return AnalysisResult.failed(model, "OpenAI response did not contain output_text");
      }
      Map<String, Object> output =
          objectMapper.readValue(outputText, new TypeReference<>() {});
      Map<String, Object> extractedFacts = mapValue(output.get("extracted_facts"));
      Map<String, Object> extractedAssumptions = mapValue(output.get("extracted_assumptions"));
      Map<String, Object> analysis = mapValue(output.get("analysis"));
      log.info(
          "ai.openai.response_payload operation=listing_analysis listing_id={} analysis_id={} response_id={} payload={}",
          listingId,
          analysisId,
          root.path("id").asText(),
          outputText);
      log.info(
          "ai.openai.analysis.completed listing_id={} analysis_id={} model={} response_id={} duration_ms={}",
          listingId,
          analysisId,
          model,
          root.path("id").asText(),
          durationMs);
      return new AnalysisResult(
          analysis,
          extractedFacts,
          extractedAssumptions,
          usage(root),
          webSources,
          model,
          null);
    } catch (InterruptedException exception) {
      Thread.currentThread().interrupt();
      return AnalysisResult.failed(model, "OpenAI analysis was interrupted");
    } catch (Exception exception) {
      log.warn(
          "ai.openai.analysis.failed listing_id={} analysis_id={} model={} duration_ms={} error_type={} error={}",
          listingId,
          analysisId,
          model,
          (System.nanoTime() - startedAt) / 1_000_000,
          exception.getClass().getSimpleName(),
          exception.getMessage());
      return AnalysisResult.failed(model, exception.getMessage());
    }
  }

  private Map<String, Object> request(
      String listingUrl,
      Map<String, Object> analysisContext) throws Exception {
    String input = "ANALYSIS CONTEXT\n"
        + objectMapper.writeValueAsString(analysisContext)
        + "\n\nLISTING URL\n"
        + listingUrl;
    Map<String, Object> request = new LinkedHashMap<>();
    request.put("model", model);
    request.put("store", false);
    request.put("reasoning", Map.of("effort", "low"));
    request.put(
        "tools",
        List.of(Map.of(
            "type", "web_search",
            "search_context_size", "high",
            "external_web_access", true)));
    request.put("tool_choice", "required");
    request.put("include", List.of("web_search_call.action.sources"));
    request.put(
        "instructions",
        "Retrieve the exact real-estate listing at the supplied LISTING URL using web search. Prefer the exact "
            + "listing page and corroborate it with the originating MLS or another listing syndication page "
            + "when useful. First extract every requested listing fact and financial input using explicit "
            + "evidence from web sources. Do not infer or estimate missing values. Mark origin web for values "
            + "found through web search, origin context for values copied from current user/profile values, and "
            + "origin missing otherwise. "
            + "Then perform a rental and resale investment analysis using the extracted values plus current "
            + "user/profile values. Never replace a user-supplied value. Prices are USD totals unless explicitly "
            + "labeled otherwise. For asking_price, use the current headline/list price. If the page or search "
            + "results contain price history, select the most recently dated price and never use an older historical "
            + "price as the current asking price. Prefer a current exact-listing page over snippets or neighboring "
            + "properties. Percentages must be decimals. Distinguish interior living square feet from lot "
            + "square feet; never place lot area in square_feet. Scores range from 0 to 100.");
    request.put("input", input);
    request.put(
        "text",
        Map.of(
            "verbosity", "low",
            "format", Map.of(
                "type", "json_schema",
                "name", "listing_html_analysis",
                "strict", true,
                "schema", schema())));
    return request;
  }

  private Map<String, Object> schema() {
    Map<String, Object> extractedValue = object(
        map(
            "value", Map.of("type", List.of("string", "number", "boolean", "null")),
            "confidence", enumString("high", "medium", "low", "unknown"),
            "origin", enumString("web", "context", "missing"),
            "evidence", Map.of("type", List.of("string", "null"))),
        List.of("value", "confidence", "origin", "evidence"));
    Map<String, Object> extractedFacts = fixedFields(
        extractedValue,
        "address", "asking_price", "bedrooms", "bathrooms", "square_feet");
    Map<String, Object> extractedAssumptions = fixedFields(
        extractedValue,
        "down_payment_percent",
        "loan_term_years",
        "loan_interest_rate",
        "closing_cost_percent",
        "repair_budget",
        "improvement_budget",
        "maintenance_reserve_annual_percent",
        "insurance_monthly",
        "annual_property_tax",
        "hoa_monthly",
        "expected_rent_monthly",
        "vacancy_reserve_percent",
        "property_management_percent",
        "property_management_enabled",
        "holding_period_years",
        "annual_appreciation_percent",
        "projected_sale_price",
        "selling_cost_percent");
    Map<String, Object> score = object(
        map(
            "score", Map.of("type", "integer", "minimum", 0, "maximum", 100),
            "label", enumString("strong", "moderate", "weak"),
            "summary", Map.of("type", "string")),
        List.of("score", "label", "summary"));
    Map<String, Object> fit = object(
        map(
            "score", Map.of("type", "integer", "minimum", 0, "maximum", 100),
            "label", enumString("strong", "moderate", "weak")),
        List.of("score", "label"));
    Map<String, Object> titledDetail = object(
        map(
            "title", Map.of("type", "string"),
            "detail", Map.of("type", "string")),
        List.of("title", "detail"));
    Map<String, Object> highlight = object(
        map(
            "label", Map.of("type", "string"),
            "value", Map.of("type", "string"),
            "tone", enumString("positive", "neutral", "warning", "negative")),
        List.of("label", "value", "tone"));

    Map<String, Object> analysisProperties = map(
        "approval_status", enumString("approved", "needs_review", "rejected"),
        "confidence", enumString("high", "medium", "low", "unknown"),
        "executive_summary", Map.of("type", "string"),
        "rentability", score,
        "resale_profit_potential", score,
        "overall_investment_fit", fit,
        "strengths", array(titledDetail),
        "risks", array(titledDetail),
        "missing_information", array(Map.of("type", "string")),
        "due_diligence_questions", array(Map.of("type", "string")),
        "ui_highlights", array(highlight));
    Map<String, Object> analysis = object(
        analysisProperties, List.copyOf(analysisProperties.keySet()));
    Map<String, Object> properties = map(
        "extracted_facts", extractedFacts,
        "extracted_assumptions", extractedAssumptions,
        "analysis", analysis);
    return object(properties, List.copyOf(properties.keySet()));
  }

  private Map<String, Object> fixedFields(
      Map<String, Object> fieldSchema,
      String... names) {
    Map<String, Object> properties = new LinkedHashMap<>();
    for (String name : names) properties.put(name, fieldSchema);
    return object(properties, List.copyOf(properties.keySet()));
  }

  private Map<String, Object> object(
      Map<String, Object> properties,
      List<String> required) {
    return map(
        "type", "object",
        "additionalProperties", false,
        "properties", properties,
        "required", required);
  }

  private Map<String, Object> array(Map<String, Object> items) {
    return Map.of("type", "array", "items", items);
  }

  private Map<String, Object> enumString(String... values) {
    return Map.of("type", "string", "enum", List.of(values));
  }

  private String findOutputText(JsonNode root) {
    for (JsonNode output : root.path("output")) {
      for (JsonNode content : output.path("content")) {
        if ("output_text".equals(content.path("type").asText())) {
          return content.path("text").asText(null);
        }
      }
    }
    return null;
  }

  private String truncate(String value, int max) {
    if (value == null || value.length() <= max) return value;
    return value.substring(0, max);
  }

  private void logTokenUsage(JsonNode root, String listingId, String analysisId) {
    JsonNode usage = root.path("usage");
    log.info(
        "ai.openai.token_usage operation=listing_html_analysis listing_id={} analysis_id={} "
            + "response_id={} model={} input_tokens={} cached_input_tokens={} output_tokens={} "
            + "reasoning_tokens={} total_tokens={}",
        listingId,
        analysisId,
        root.path("id").asText(),
        model,
        usage.path("input_tokens").asLong(0),
        usage.path("input_tokens_details").path("cached_tokens").asLong(0),
        usage.path("output_tokens").asLong(0),
        usage.path("output_tokens_details").path("reasoning_tokens").asLong(0),
        usage.path("total_tokens").asLong(0));
  }

  private Map<String, Object> usage(JsonNode root) {
    JsonNode usage = root.path("usage");
    return map(
        "input_tokens", usage.path("input_tokens").asLong(0),
        "cached_input_tokens",
            usage.path("input_tokens_details").path("cached_tokens").asLong(0),
        "output_tokens", usage.path("output_tokens").asLong(0),
        "reasoning_tokens",
            usage.path("output_tokens_details").path("reasoning_tokens").asLong(0),
        "total_tokens", usage.path("total_tokens").asLong(0));
  }

  private List<Map<String, Object>> webSources(JsonNode root) {
    List<Map<String, Object>> sources = new ArrayList<>();
    for (JsonNode output : root.path("output")) {
      if (!"web_search_call".equals(output.path("type").asText())) continue;
      for (JsonNode source : output.path("action").path("sources")) {
        sources.add(map(
            "url", source.path("url").asText(null),
            "title", source.path("title").asText(null),
            "type", source.path("type").asText(null)));
      }
    }
    return sources;
  }

  private void logWebSearch(
      JsonNode root,
      List<Map<String, Object>> sources,
      String listingId,
      String analysisId) {
    long calls = 0;
    List<String> actions = new ArrayList<>();
    for (JsonNode output : root.path("output")) {
      if (!"web_search_call".equals(output.path("type").asText())) continue;
      calls++;
      actions.add(output.path("action").path("type").asText("unknown"));
    }
    log.info(
        "ai.openai.web_search operation=listing_analysis listing_id={} analysis_id={} "
            + "search_calls={} actions={} source_count={} sources={}",
        listingId,
        analysisId,
        calls,
        actions,
        sources.size(),
        sources);
  }

  private String sanitizeForLog(String payload) {
    if (payload == null) return null;
    return payload
        .replaceAll("(?i)(token|access_token|auth|key|email)(%3D|=)([^&\\\\\"'\\s]+)", "$1$2[REDACTED]")
        .replaceAll("(?i)(https?://[^?\\\\\"'\\s]+)\\?([^\\\\\"'\\s]+)", "$1?[REDACTED]");
  }

  @SuppressWarnings("unchecked")
  private Map<String, Object> mapValue(Object value) {
    if (value instanceof Map<?, ?> map) return (Map<String, Object>) map;
    return Map.of();
  }

  private Map<String, Object> map(Object... entries) {
    Map<String, Object> result = new LinkedHashMap<>();
    for (int i = 0; i < entries.length; i += 2) {
      result.put((String) entries[i], entries[i + 1]);
    }
    return result;
  }

  public record AnalysisResult(
      Map<String, Object> response,
      Map<String, Object> extractedFacts,
      Map<String, Object> extractedAssumptions,
      Map<String, Object> tokenUsage,
      List<Map<String, Object>> webSources,
      String model,
      String error) {
    public static AnalysisResult failed(String model, String error) {
      return new AnalysisResult(null, Map.of(), Map.of(), Map.of(), List.of(), model, error);
    }
  }
}
