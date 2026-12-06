package com.aryansingh.portfolio.dto;

import java.util.List;

/**
 * Result of a job-fit check. Everything here is validated and trimmed by
 * FitService before it reaches the client — the model's raw output is never
 * passed through as-is.
 *
 * verdict is one of STRONG, PARTIAL, WEAK, NOT_A_JOB.
 */
public record FitResult(String verdict, String summary, List<Match> matches, List<Gap> gaps) {

    /** A job requirement the candidate data supports. missionId is set only when the evidence is one of the portfolio's projects. */
    public record Match(String requirement, String evidence, String missionId) {}

    /** A job requirement the candidate data does not clearly support. */
    public record Gap(String requirement, String note) {}
}
