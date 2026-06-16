package com.example.demo.controller;

import com.example.demo.model.Feedback;
import com.example.demo.model.SentimentResult;
import com.example.demo.repository.FeedbackRepository;
import com.example.demo.repository.SentimentResultRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.format.TextStyle;
import java.util.*;

@RestController
@RequestMapping("/api/dashboard")
@CrossOrigin(origins = "*")
public class DashboardController {

    @Autowired
    private FeedbackRepository feedbackRepository;

    @Autowired
    private SentimentResultRepository sentimentResultRepository;

    @GetMapping("/stats")
    public ResponseEntity<?> getDashboardStats() {
        List<Feedback> feedbacks = feedbackRepository.findAllByOrderBySubmissionDateDesc();
        
        int total = feedbacks.size();
        int positiveCount = 0;
        int neutralCount = 0;
        int negativeCount = 0;

        // Grouping maps
        Map<String, Map<String, Integer>> deptMap = new HashMap<>();
        Map<String, Map<String, Integer>> subjMap = new HashMap<>();
        // Group trends by year-month (e.g. "2026-06" or "Jun")
        // To maintain order, we use a LinkedHashMap keyed by Month Name or Year-Month
        Map<String, Map<String, Integer>> trendMap = new LinkedHashMap<>();

        List<Map<String, Object>> feedbacksList = new ArrayList<>();

        for (Feedback fb : feedbacks) {
            String sentiment = "NEUTRAL";
            double confidence = 0.5;
            String analysis = "";

            Optional<SentimentResult> resOpt = sentimentResultRepository.findByFeedbackId(fb.getId());
            if (resOpt.isPresent()) {
                sentiment = resOpt.get().getSentiment();
                confidence = resOpt.get().getConfidence();
                analysis = resOpt.get().getAnalysis();
            }

            // Global Sentiment counts
            if ("POSITIVE".equals(sentiment)) positiveCount++;
            else if ("NEGATIVE".equals(sentiment)) negativeCount++;
            else neutralCount++;

            // Department group counts
            String deptName = fb.getDepartment().getName();
            deptMap.putIfAbsent(deptName, new HashMap<>(Map.of("POSITIVE", 0, "NEUTRAL", 0, "NEGATIVE", 0)));
            deptMap.get(deptName).put(sentiment, deptMap.get(deptName).get(sentiment) + 1);

            // Subject group counts
            String subject = fb.getSubject();
            subjMap.putIfAbsent(subject, new HashMap<>(Map.of("POSITIVE", 0, "NEUTRAL", 0, "NEGATIVE", 0)));
            subjMap.get(subject).put(sentiment, subjMap.get(subject).get(sentiment) + 1);

            // Monthly Trend group counts
            // Format to "Month" (e.g., "Jan", "Feb") or "Month Yr" (e.g., "Jun 2026")
            String monthName = fb.getSubmissionDate().getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            String year = String.valueOf(fb.getSubmissionDate().getYear());
            String trendKey = monthName + " " + year;
            trendMap.putIfAbsent(trendKey, new HashMap<>(Map.of("POSITIVE", 0, "NEUTRAL", 0, "NEGATIVE", 0)));
            trendMap.get(trendKey).put(sentiment, trendMap.get(trendKey).get(sentiment) + 1);

            // Raw record logs
            Map<String, Object> logItem = new HashMap<>();
            logItem.put("id", fb.getId());
            String actualStudentName = fb.getStudent().getFullName() != null && !fb.getStudent().getFullName().trim().isEmpty() ? fb.getStudent().getFullName() : fb.getStudent().getUsername();
            logItem.put("studentName", fb.isAnonymous() ? (actualStudentName + " (anonymous feedback)") : actualStudentName);
            logItem.put("department", deptName);
            logItem.put("studyingYear", fb.getStudent().getAcademicYear() != null ? fb.getStudent().getAcademicYear().getName() : "N/A");
            logItem.put("subject", subject);
            logItem.put("content", fb.getContent());
            logItem.put("sentiment", sentiment);
            logItem.put("confidence", confidence);
            logItem.put("analysis", analysis);
            logItem.put("submissionDate", fb.getSubmissionDate());
            logItem.put("status", fb.getStatus());
            logItem.put("resolutionNotes", fb.getResolutionNotes());
            logItem.put("isAnonymous", fb.isAnonymous());
            logItem.put("warningSent", fb.isWarningSent());
            if (fb.getFaculty() != null) {
                logItem.put("facultyName", fb.getFaculty().getName());
            } else {
                logItem.put("facultyName", "N/A");
            }
            if (fb.getAssignedFaculty() != null) {
                logItem.put("assignedFaculty", fb.getAssignedFaculty());
            } else {
                logItem.put("assignedFaculty", null);
            }
            feedbacksList.add(logItem);
        }

        // Calculate Global Percentages
        double positivePercent = total > 0 ? (positiveCount * 100.0 / total) : 0.0;
        double neutralPercent = total > 0 ? (neutralCount * 100.0 / total) : 0.0;
        double negativePercent = total > 0 ? (negativeCount * 100.0 / total) : 0.0;

        Map<String, Object> summary = new HashMap<>();
        summary.put("total", total);
        summary.put("positiveCount", positiveCount);
        summary.put("neutralCount", neutralCount);
        summary.put("negativeCount", negativeCount);
        summary.put("positivePercent", Math.round(positivePercent * 10.0) / 10.0);
        summary.put("neutralPercent", Math.round(neutralPercent * 10.0) / 10.0);
        summary.put("negativePercent", Math.round(negativePercent * 10.0) / 10.0);

        // Convert Department map to List
        List<Map<String, Object>> departmentStats = new ArrayList<>();
        for (Map.Entry<String, Map<String, Integer>> entry : deptMap.entrySet()) {
            Map<String, Object> item = new HashMap<>();
            item.put("department", entry.getKey());
            item.put("positive", entry.getValue().get("POSITIVE"));
            item.put("neutral", entry.getValue().get("NEUTRAL"));
            item.put("negative", entry.getValue().get("NEGATIVE"));
            departmentStats.add(item);
        }

        // Convert Subject map to List
        List<Map<String, Object>> subjectStats = new ArrayList<>();
        for (Map.Entry<String, Map<String, Integer>> entry : subjMap.entrySet()) {
            Map<String, Object> item = new HashMap<>();
            item.put("subject", entry.getKey());
            item.put("positive", entry.getValue().get("POSITIVE"));
            item.put("neutral", entry.getValue().get("NEUTRAL"));
            item.put("negative", entry.getValue().get("NEGATIVE"));
            subjectStats.add(item);
        }

        // Convert Trend map to ordered List
        List<Map<String, Object>> monthlyTrends = new ArrayList<>();
        // Sort keys by date logic (or since they're in insertion order, we keep them or sort them chronologically)
        // For standard UI presentation, let's reverse them if they are in descending order of submission,
        // so that trends display chronologically left-to-right.
        List<String> trendKeys = new ArrayList<>(trendMap.keySet());
        Collections.reverse(trendKeys); // Make it chronological (oldest to newest)
        for (String key : trendKeys) {
            Map<String, Object> item = new HashMap<>();
            item.put("month", key);
            item.put("positive", trendMap.get(key).get("POSITIVE"));
            item.put("neutral", trendMap.get(key).get("NEUTRAL"));
            item.put("negative", trendMap.get(key).get("NEGATIVE"));
            monthlyTrends.add(item);
        }

        Map<String, Object> result = new HashMap<>();
        result.put("summary", summary);
        result.put("departmentStats", departmentStats);
        result.put("subjectStats", subjectStats);
        result.put("monthlyTrends", monthlyTrends);
        result.put("feedbacks", feedbacksList);

        return ResponseEntity.ok(result);
    }
}
