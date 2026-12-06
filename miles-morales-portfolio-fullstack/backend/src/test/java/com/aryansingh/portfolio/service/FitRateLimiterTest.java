package com.aryansingh.portfolio.service;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;

class FitRateLimiterTest {

    /** A clock the test can move. */
    static class MutableClock extends Clock {
        final AtomicReference<Instant> now;
        MutableClock(Instant start) { this.now = new AtomicReference<>(start); }
        void advance(Duration d) { now.updateAndGet(t -> t.plus(d)); }
        @Override public ZoneOffset getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(java.time.ZoneId zone) { return this; }
        @Override public Instant instant() { return now.get(); }
    }

    @Test
    void blocksAVisitorAfterTheLimitAndAllowsThemAgainWhenTheWindowPasses() {
        MutableClock clock = new MutableClock(Instant.parse("2026-12-06T10:00:00Z"));
        FitRateLimiter limiter = new FitRateLimiter(3, Duration.ofHours(1), 100, clock);

        for (int i = 0; i < 3; i++) assertThat(limiter.tryAcquire("1.2.3.4").allowed()).isTrue();

        FitRateLimiter.Decision blocked = limiter.tryAcquire("1.2.3.4");
        assertThat(blocked.allowed()).isFalse();
        assertThat(blocked.retryAfterSeconds()).isBetween(1L, 3600L);

        clock.advance(Duration.ofMinutes(61));
        assertThat(limiter.tryAcquire("1.2.3.4").allowed()).isTrue();
    }

    @Test
    void visitorsAreCountedSeparately() {
        MutableClock clock = new MutableClock(Instant.parse("2026-12-06T10:00:00Z"));
        FitRateLimiter limiter = new FitRateLimiter(1, Duration.ofHours(1), 100, clock);

        assertThat(limiter.tryAcquire("a").allowed()).isTrue();
        assertThat(limiter.tryAcquire("a").allowed()).isFalse();
        assertThat(limiter.tryAcquire("b").allowed()).isTrue();
    }

    @Test
    void dailyCapStopsEveryoneAndResetsAtMidnightUtc() {
        MutableClock clock = new MutableClock(Instant.parse("2026-12-06T23:00:00Z"));
        FitRateLimiter limiter = new FitRateLimiter(50, Duration.ofHours(1), 2, clock);

        assertThat(limiter.tryAcquire("a").allowed()).isTrue();
        assertThat(limiter.tryAcquire("b").allowed()).isTrue();
        FitRateLimiter.Decision capped = limiter.tryAcquire("c");
        assertThat(capped.allowed()).isFalse();
        assertThat(capped.retryAfterSeconds()).isLessThanOrEqualTo(3600L);

        clock.advance(Duration.ofHours(1).plusSeconds(1));
        assertThat(limiter.tryAcquire("c").allowed()).isTrue();
    }
}
