package com.axiom.backend.exception;

public class ApiException extends RuntimeException {
  private final int status;
  private final Object details;

  public ApiException(int status, String message) {
    this(status, message, null);
  }

  public ApiException(int status, String message, Object details) {
    super(message);
    this.status = status;
    this.details = details;
  }

  public int status() {
    return status;
  }

  public Object details() {
    return details;
  }
}
