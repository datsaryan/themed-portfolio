package com.aryansingh.portfolio.controller;

import com.aryansingh.portfolio.dto.FitRequest;
import com.aryansingh.portfolio.dto.FitResult;
import com.aryansingh.portfolio.service.FitRateLimiter;
import com.aryansingh.portfolio.service.FitService;
import com.aryansingh.portfolio.service.FitUnavailableException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

/**
 * Job-fit checker. Status codes the frontend relies on:
 *   400 invalid input - 429 rate limited - 502 AI provider failed - 503 feature not configured.
 */
@RestController
@RequestMapping("/api/fit")
public class FitController {

    private static final Logger log = LoggerFactory.getLogger(FitController.class);

    private final FitService fitService;
    private final FitRateLimiter rateLimiter;

    public FitController(FitService fitService, FitRateLimiter rateLimiter) {
        this.fitService = fitService;
        this.rateLimiter = rateLimiter;
    }

    /** Cheap, free check so the site can hide the feature when no API key is set. */
    @GetMapping("/status")
    public Map<String, Object> status() {
        return Map.of("enabled", fitService.isEnabled());
    }

    @PostMapping
    public ResponseEntity<FitResult> check(@Valid @RequestBody FitRequest request, HttpServletRequest http) {
        if (!fitService.isEnabled()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Fit check is not configured");
        }

        FitRateLimiter.Decision decision = rateLimiter.tryAcquire(clientKey(http));
        if (!decision.allowed()) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header("Retry-After", String.valueOf(decision.retryAfterSeconds()))
                    .build();
        }

        try {
            return ResponseEntity.ok(fitService.assess(request.getJobDescription()));
        } catch (FitUnavailableException e) {
            log.warn("Fit check failed: {}", e.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Fit check is unavailable right now");
        }
    }

    /**
     * Visitor identity for rate limiting. Behind a reverse proxy (Railway, etc.)
     * the proxy appends the real client address as the LAST X-Forwarded-For
     * entry; earlier entries can be forged by the caller, so they are ignored.
     * The global daily cap in FitRateLimiter still bounds spend regardless.
     */
    private static String clientKey(HttpServletRequest http) {
        String xff = http.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            String[] parts = xff.split(",");
            return parts[parts.length - 1].trim();
        }
        return http.getRemoteAddr();
    }
}
