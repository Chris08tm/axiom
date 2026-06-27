package com.axiom.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class ListingCalculationService {
  public static final String FORMULA_VERSION = "real_estate_v1";

  public Map<String, Object> calculate(
      Map<String, Map<String, Object>> facts,
      Map<String, Map<String, Object>> assumptions,
      String now) {
    List<Map<String, Object>> missingInputs = new ArrayList<>();
    Map<String, Object> results = new LinkedHashMap<>();

    Double askingPrice = number(facts, "asking_price");
    Double squareFeet = number(facts, "square_feet");
    Double downPct = number(assumptions, "down_payment_percent");
    Double rate = number(assumptions, "loan_interest_rate");
    Double term = number(assumptions, "loan_term_years");
    Double closingPct = number(assumptions, "closing_cost_percent");
    double repair = defaultZero(number(assumptions, "repair_budget"));
    double improvement = defaultZero(number(assumptions, "improvement_budget"));

    List<String> priceMissing = new ArrayList<>();
    if (askingPrice == null) priceMissing.add("asking_price");
    if (squareFeet == null || squareFeet == 0) priceMissing.add("square_feet");
    putMetric(results, missingInputs, "price_per_square_foot", priceMissing,
        priceMissing.isEmpty() ? round2(askingPrice / squareFeet) : null,
        "asking_price / square_feet",
        map("asking_price", askingPrice, "square_feet", squareFeet),
        "high", now);

    Double downPayment = askingPrice != null && downPct != null ? askingPrice * downPct : null;
    Double loanAmount = askingPrice != null && downPayment != null ? askingPrice - downPayment : null;
    Double closingCosts = askingPrice != null && closingPct != null ? askingPrice * closingPct : null;
    Double totalCashNeeded = downPayment != null && closingCosts != null
        ? downPayment + closingCosts + repair + improvement
        : null;
    List<String> totalCashMissing = new ArrayList<>();
    if (askingPrice == null) totalCashMissing.add("asking_price");
    if (downPct == null) totalCashMissing.add("down_payment_percent");
    if (closingPct == null) totalCashMissing.add("closing_cost_percent");
    putMetric(results, missingInputs, "total_cash_needed", totalCashMissing,
        totalCashNeeded == null ? null : round2(totalCashNeeded),
        "down_payment_amount + estimated_closing_costs + repair_budget + improvement_budget",
        map(
            "down_payment_amount", downPayment,
            "estimated_closing_costs", closingCosts,
            "repair_budget", repair,
            "improvement_budget", improvement),
        "high", now);

    Double rent = number(assumptions, "expected_rent_monthly");
    Double tax = number(assumptions, "annual_property_tax");
    Double insurance = number(assumptions, "insurance_monthly");
    Double hoa = number(assumptions, "hoa_monthly");
    Double vacancyPct = number(assumptions, "vacancy_reserve_percent");
    Double managementPct = number(assumptions, "property_management_percent");
    boolean managementEnabled =
        !Double.valueOf(0).equals(number(assumptions, "property_management_enabled"));
    Double maintenancePct = number(assumptions, "maintenance_reserve_annual_percent");

    List<String> rentalMissing = new ArrayList<>();
    if (rent == null) rentalMissing.add("expected_rent_monthly");
    if (askingPrice == null) rentalMissing.add("asking_price");
    if (loanAmount == null) rentalMissing.add("loan_amount");
    if (rate == null) rentalMissing.add("loan_interest_rate");
    if (term == null) rentalMissing.add("loan_term_years");
    if (tax == null) rentalMissing.add("annual_property_tax");
    if (insurance == null) rentalMissing.add("insurance_monthly");

    Double allInCost = null;
    Double annualRentalCashFlow = null;
    if (rentalMissing.isEmpty()) {
      double mortgage = monthlyMortgage(loanAmount, rate, term);
      double maintenanceMonthly = maintenancePct == null ? 0 : askingPrice * maintenancePct / 12;
      double vacancy = vacancyPct == null ? 0 : rent * vacancyPct;
      double management = managementEnabled && managementPct != null ? rent * managementPct : 0;
      allInCost = mortgage + tax / 12 + insurance + defaultZero(hoa)
          + maintenanceMonthly + vacancy + management;
      annualRentalCashFlow = round2((rent - allInCost) * 12);
    }
    putMetric(results, missingInputs, "estimated_monthly_rental_cash_flow", rentalMissing,
        rentalMissing.isEmpty() ? round2(rent - allInCost) : null,
        "estimated_monthly_rent - estimated_monthly_all_in_cost",
        map(
            "estimated_monthly_rent", rent,
            "estimated_monthly_all_in_cost", allInCost == null ? null : round2(allInCost)),
        "medium", now);

    List<String> breakEvenMissing =
        allInCost == null ? List.of("estimated_monthly_all_in_cost") : List.of();
    putMetric(results, missingInputs, "break_even_rent", breakEvenMissing,
        allInCost == null ? null : round2(allInCost),
        "estimated_monthly_all_in_cost",
        map("estimated_monthly_all_in_cost", allInCost == null ? null : round2(allInCost)),
        "medium", now);

    List<String> cashOnCashMissing = new ArrayList<>();
    if (annualRentalCashFlow == null) cashOnCashMissing.add("annual_rental_cash_flow");
    if (totalCashNeeded == null || totalCashNeeded == 0) cashOnCashMissing.add("total_cash_needed");
    putMetric(results, missingInputs, "rental_cash_on_cash_return", cashOnCashMissing,
        cashOnCashMissing.isEmpty() ? round4(annualRentalCashFlow / totalCashNeeded) : null,
        "annual_rental_cash_flow / total_cash_needed",
        map("annual_rental_cash_flow", annualRentalCashFlow, "total_cash_needed", totalCashNeeded),
        "medium", now);

    Double projectedSale = projectedSalePrice(askingPrice, assumptions);
    Double sellingPct = number(assumptions, "selling_cost_percent");
    Double holdingYears = number(assumptions, "holding_period_years");
    List<String> resaleMissing = new ArrayList<>();
    if (projectedSale == null) resaleMissing.add("projected_sale_price");
    if (sellingPct == null) resaleMissing.add("selling_cost_percent");
    if (holdingYears == null) resaleMissing.add("holding_period_years");
    if (loanAmount == null) resaleMissing.add("loan_amount");
    if (rate == null) resaleMissing.add("loan_interest_rate");
    if (term == null) resaleMissing.add("loan_term_years");
    if (totalCashNeeded == null) resaleMissing.add("total_cash_needed");

    Double sellingCosts = null;
    Double remainingLoanBalance = null;
    Double netResaleProfit = null;
    if (resaleMissing.isEmpty()) {
      sellingCosts = projectedSale * sellingPct;
      remainingLoanBalance = remainingBalance(loanAmount, rate, term, holdingYears);
      netResaleProfit = round2(projectedSale - sellingCosts - remainingLoanBalance - totalCashNeeded);
    }
    putMetric(results, missingInputs, "net_resale_profit", resaleMissing,
        netResaleProfit,
        "projected_sale_price - estimated_selling_costs - remaining_loan_balance - total_cash_needed",
        map(
            "projected_sale_price", projectedSale,
            "estimated_selling_costs", sellingCosts == null ? null : round2(sellingCosts),
            "remaining_loan_balance", remainingLoanBalance == null ? null : round2(remainingLoanBalance),
            "total_cash_needed", totalCashNeeded),
        "medium", now);

    List<String> resaleReturnMissing = new ArrayList<>();
    if (netResaleProfit == null) resaleReturnMissing.add("net_resale_profit");
    if (totalCashNeeded == null || totalCashNeeded == 0) resaleReturnMissing.add("total_cash_needed");
    putMetric(results, missingInputs, "resale_return_on_cash", resaleReturnMissing,
        resaleReturnMissing.isEmpty() ? round4(netResaleProfit / totalCashNeeded) : null,
        "net_resale_profit / total_cash_needed",
        map("net_resale_profit", netResaleProfit, "total_cash_needed", totalCashNeeded),
        "medium", now);

    List<String> combinedMissing = new ArrayList<>();
    if (annualRentalCashFlow == null) combinedMissing.add("annual_rental_cash_flow");
    if (holdingYears == null) combinedMissing.add("holding_period_years");
    if (netResaleProfit == null) combinedMissing.add("net_resale_profit");
    if (totalCashNeeded == null || totalCashNeeded == 0) combinedMissing.add("total_cash_needed");
    putMetric(results, missingInputs, "combined_projected_return_on_cash", combinedMissing,
        combinedMissing.isEmpty()
            ? round4((annualRentalCashFlow * holdingYears + netResaleProfit) / totalCashNeeded)
            : null,
        "(annual_rental_cash_flow * holding_period_years + net_resale_profit) / total_cash_needed",
        map(
            "annual_rental_cash_flow", annualRentalCashFlow,
            "holding_period_years", holdingYears,
            "net_resale_profit", netResaleProfit,
            "total_cash_needed", totalCashNeeded),
        "medium", now);

    return map(
        "formula_version", FORMULA_VERSION,
        "currency", "USD",
        "results", results,
        "missing_inputs", missingInputs);
  }

  private void putMetric(
      Map<String, Object> results,
      List<Map<String, Object>> missingInputs,
      String name,
      List<String> missing,
      Double value,
      String formula,
      Map<String, Object> inputs,
      String confidence,
      String now) {
    results.put(name, map(
        "value", value,
        "source", "calculation",
        "confidence", confidence,
        "last_updated_at", now,
        "formula", formula,
        "inputs", inputs));
    if (!missing.isEmpty()) {
      missingInputs.add(map("metric", name, "missing_fields", missing));
    }
  }

  private Double projectedSalePrice(
      Double askingPrice,
      Map<String, Map<String, Object>> assumptions) {
    Double direct = number(assumptions, "projected_sale_price");
    if (direct != null) return direct;
    Double appreciation = number(assumptions, "annual_appreciation_percent");
    Double holdingYears = number(assumptions, "holding_period_years");
    if (askingPrice == null || appreciation == null || holdingYears == null) return null;
    return round2(askingPrice * Math.pow(1 + appreciation, holdingYears));
  }

  private double monthlyMortgage(double principal, double annualRate, double termYears) {
    if (annualRate <= 0) return principal / (termYears * 12);
    double monthlyRate = annualRate / 12;
    double months = termYears * 12;
    return principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months));
  }

  private double remainingBalance(
      double principal,
      double annualRate,
      double termYears,
      double yearsElapsed) {
    if (annualRate <= 0) {
      return Math.max(0, principal - principal / (termYears * 12) * yearsElapsed * 12);
    }
    double monthlyRate = annualRate / 12;
    double months = termYears * 12;
    double elapsed = yearsElapsed * 12;
    return Math.max(0, principal
        * (Math.pow(1 + monthlyRate, months) - Math.pow(1 + monthlyRate, elapsed))
        / (Math.pow(1 + monthlyRate, months) - 1));
  }

  private Double number(Map<String, Map<String, Object>> fields, String key) {
    Map<String, Object> field = fields.get(key);
    if (field == null || field.get("value") == null) return null;
    Object value = field.get("value");
    if (value instanceof Number number) return number.doubleValue();
    try {
      return Double.parseDouble(value.toString());
    } catch (NumberFormatException exception) {
      return null;
    }
  }

  private double defaultZero(Double value) {
    return value == null ? 0 : value;
  }

  private double round2(double value) {
    return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP).doubleValue();
  }

  private double round4(double value) {
    return BigDecimal.valueOf(value).setScale(4, RoundingMode.HALF_UP).doubleValue();
  }

  private Map<String, Object> map(Object... entries) {
    Map<String, Object> result = new LinkedHashMap<>();
    for (int i = 0; i < entries.length; i += 2) {
      result.put((String) entries[i], entries[i + 1]);
    }
    return result;
  }
}
