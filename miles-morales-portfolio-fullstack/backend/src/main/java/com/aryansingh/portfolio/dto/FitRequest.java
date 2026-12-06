package com.aryansingh.portfolio.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class FitRequest {

    @NotBlank(message = "Paste a job description")
    @Size(min = 40, max = 6000, message = "Job description must be between 40 and 6000 characters")
    private String jobDescription;

    public String getJobDescription() { return jobDescription; }
    public void setJobDescription(String jobDescription) { this.jobDescription = jobDescription; }
}
