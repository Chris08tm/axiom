package com.axiom.backend.controller;

import java.util.Map;
import com.axiom.backend.service.ListingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@CrossOrigin(origins = "*")
@RequestMapping
public class ApiController {
  private final ListingService listings;

  public ApiController(ListingService listings) {
    this.listings = listings;
  }

  @GetMapping("/health")
  public Map<String, Object> health() {
    return Map.of("ok", true);
  }

  @PostMapping("/api/listings")
  public ResponseEntity<Map<String, Object>> createListing(@RequestBody Map<String, Object> body) {
    return ResponseEntity.status(HttpStatus.CREATED).body(listings.createListing(body));
  }

  @GetMapping("/api/listings")
  public Map<String, Object> listListings(@RequestParam Map<String, String> query) {
    return listings.listListings(query);
  }

  @GetMapping("/api/listings/{id}")
  public Map<String, Object> getListing(@PathVariable String id) {
    return listings.getListing(id);
  }

  @PatchMapping("/api/listings/{id}")
  public Map<String, Object> updateListing(
      @PathVariable String id,
      @RequestBody Map<String, Object> body) {
    return listings.updateListing(id, body);
  }

  @PostMapping("/api/listings/{id}/analyses")
  public ResponseEntity<Map<String, Object>> createAnalysis(
      @PathVariable String id,
      @RequestBody(required = false) Map<String, Object> body) {
    return ResponseEntity.status(HttpStatus.CREATED).body(listings.createAnalysis(id, body));
  }

  @DeleteMapping("/api/listings/{id}")
  public Map<String, Object> deleteListing(@PathVariable String id) {
    return listings.deleteListing(id);
  }
}
