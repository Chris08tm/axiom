package com.axiom.backend.model;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class ListingRecord {
  public String listing_id;
  public String listing_url;
  public String normalized_url;
  public String display_name;
  public String status;
  public String user_notes;
  public String analysis_profile_id;
  public String parse_status;
  public String created_at;
  public String updated_at;
  public String deleted_at;
  public Map<String, Map<String, Object>> facts = new LinkedHashMap<>();
  public Map<String, Map<String, Object>> assumptions = new LinkedHashMap<>();
  public List<Map<String, Object>> analyses = new ArrayList<>();
}
