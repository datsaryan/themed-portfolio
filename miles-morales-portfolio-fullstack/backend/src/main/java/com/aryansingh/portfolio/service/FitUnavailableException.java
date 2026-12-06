package com.aryansingh.portfolio.service;

/** The AI provider failed, timed out, or returned something unusable. Maps to HTTP 502. */
public class FitUnavailableException extends RuntimeException {
    public FitUnavailableException(String message) { super(message); }
    public FitUnavailableException(String message, Throwable cause) { super(message, cause); }
}
