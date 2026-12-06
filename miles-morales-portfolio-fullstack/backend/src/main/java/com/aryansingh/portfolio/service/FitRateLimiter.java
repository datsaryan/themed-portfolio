package com.aryansingh.portfolio.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

/**
 * Keeps the (paid) AI endpoint from being abused:
 *   - per-visitor limit: at most N checks per rolling window (default 4 / hour)
 *   - global daily cap: at most M checks per UTC day (default 150), which puts
 *     a hard ceiling on spend even if someone rotates IPs.
 * In-memory on purpose: one small instance, no extra infrastructure. A restart
 * resets the counters, which only ever makes it more lenient by a few calls.
 */
@Component
public class FitRateLimiter {

    public record Decision(boolean allowed, long retryAfterSeconds) {}

    private static final int MAX_TRACKED_VISITORS = 10_000;

    private final int perVisitorLimit;
    private final Duration window;
    private final int dailyLimit;
    private final Clock clock;

    private final Map<String, Deque<Instant>> hits = new HashMap<>();
    private LocalDate currentDay;
    private int dayCount;

    @Autowired
    public FitRateLimiter(
            @Value("${app.fit.per-ip-limit:4}") int perVisitorLimit,
            @Value("${app.fit.per-ip-window-minutes:60}") int windowMinutes,
            @Value("${app.fit.daily-limit:150}") int dailyLimit) {
        this(perVisitorLimit, Duration.ofMinutes(windowMinutes), dailyLimit, Clock.systemUTC());
    }

    /** Test seam: lets tests control time. */
    FitRateLimiter(int perVisitorLimit, Duration window, int dailyLimit, Clock clock) {
        this.perVisitorLimit = perVisitorLimit;
        this.window = window;
        this.dailyLimit = dailyLimit;
        this.clock = clock;
    }

    public synchronized Decision tryAcquire(String visitorKey) {
        Instant now = clock.instant();

        LocalDate today = LocalDate.ofInstant(now, ZoneOffset.UTC);
        if (!today.equals(currentDay)) {
            currentDay = today;
            dayCount = 0;
        }
        if (dayCount >= dailyLimit) {
            long untilMidnight = Duration.between(now, today.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC)).getSeconds();
            return new Decision(false, Math.max(1, untilMidnight));
        }

        if (hits.size() > MAX_TRACKED_VISITORS) evictStale(now);

        Deque<Instant> q = hits.computeIfAbsent(visitorKey, k -> new ArrayDeque<>());
        Instant cutoff = now.minus(window);
        while (!q.isEmpty() && q.peekFirst().isBefore(cutoff)) q.pollFirst();

        if (q.size() >= perVisitorLimit) {
            long wait = Duration.between(now, q.peekFirst().plus(window)).getSeconds();
            return new Decision(false, Math.max(1, wait));
        }

        q.addLast(now);
        dayCount++;
        return new Decision(true, 0);
    }

    private void evictStale(Instant now) {
        Instant cutoff = now.minus(window);
        hits.values().removeIf(q -> q.isEmpty() || q.peekLast().isBefore(cutoff));
    }
}
