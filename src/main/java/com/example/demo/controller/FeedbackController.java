package com.example.demo.controller;

import com.example.demo.model.Feedback;
import com.example.demo.model.SentimentResult;
import com.example.demo.model.User;
import com.example.demo.model.Faculty;
import com.example.demo.model.FacilityAssignment;
import com.example.demo.repository.FeedbackRepository;
import com.example.demo.repository.SentimentResultRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.repository.FacultyRepository;
import com.example.demo.repository.FacilityAssignmentRepository;
import com.example.demo.service.SentimentService;
import com.example.demo.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/feedback")
@CrossOrigin(origins = "*")
public class FeedbackController {

    @Autowired
    private FeedbackRepository feedbackRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SentimentResultRepository sentimentResultRepository;

    @Autowired
    private FacultyRepository facultyRepository;

    @Autowired
    private FacilityAssignmentRepository facilityAssignmentRepository;

    @Autowired
    private SentimentService sentimentService;

    @Autowired
    private NotificationService notificationService;

    @PostMapping("/submit")
    public ResponseEntity<?> submitFeedback(@RequestBody Map<String, String> request) {
        String studentIdStr = request.get("studentId");
        String subject = request.get("subject");
        String content = request.get("content");
        String facultyIdStr = request.get("facultyId");
        String isAnonymousStr = request.get("isAnonymous");
        boolean isAnonymous = "true".equalsIgnoreCase(isAnonymousStr) || Boolean.parseBoolean(isAnonymousStr);

        if (studentIdStr == null || subject == null || content == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Missing required feedback fields"));
        }

        Long studentId;
        try {
            studentId = Long.parseLong(studentIdStr);
        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid student ID format"));
        }

        Optional<User> studentOpt = userRepository.findById(studentId);
        if (studentOpt.isEmpty() || !"STUDENT".equals(studentOpt.get().getRole())) {
            return ResponseEntity.badRequest().body(Map.of("message", "User is not a valid student"));
        }

        User student = studentOpt.get();
        if (student.getDepartment() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Student must be associated with a department"));
        }

        // Save Feedback
        Feedback feedback = new Feedback();
        feedback.setStudent(student);
        feedback.setDepartment(student.getDepartment());
        feedback.setSubject(subject);
        feedback.setContent(content);
        feedback.setSubmissionDate(LocalDateTime.now());
        feedback.setAnonymous(isAnonymous);
        feedback.setStatus("PENDING");

        if (facultyIdStr != null && !facultyIdStr.trim().isEmpty()) {
            try {
                Long facId = Long.parseLong(facultyIdStr);
                Optional<Faculty> facOpt = facultyRepository.findById(facId);
                if (facOpt.isPresent()) {
                    feedback.setFaculty(facOpt.get());
                }
            } catch (NumberFormatException e) {
                // Ignore or handle
            }
        } else {
            LocalDate today = LocalDate.now();
            Optional<FacilityAssignment> dailyOpt = Optional.empty();
            if (student.getDepartment() != null) {
                dailyOpt = facilityAssignmentRepository.findByDepartmentIdAndAssignmentDate(
                    student.getDepartment().getId(), today
                );
            }

            if (dailyOpt.isPresent()) {
                feedback.setAssignedFaculty(dailyOpt.get().getCoordinator());
            } else if (student.getDepartment() != null && student.getDepartment().getFacilityInCharge() != null) {
                feedback.setAssignedFaculty(student.getDepartment().getFacilityInCharge());
            }
        }

        Feedback savedFeedback = feedbackRepository.save(feedback);

        // Perform Sentiment Analysis
        SentimentService.AnalysisResult analysis = sentimentService.analyzeSentiment(content);

        // Save Sentiment Result
        SentimentResult sentimentResult = new SentimentResult();
        sentimentResult.setFeedback(savedFeedback);
        sentimentResult.setSentiment(analysis.sentiment);
        sentimentResult.setConfidence(analysis.confidence);
        sentimentResult.setAnalysis(analysis.analysis);
        SentimentResult savedResult = sentimentResultRepository.save(sentimentResult);

        // Trigger notifications if needed
        notificationService.triggerAlert(savedFeedback, savedResult.getSentiment(), savedResult.getConfidence(), savedResult.getAnalysis());

        // Build Response
        Map<String, Object> response = new HashMap<>();
        response.put("feedbackId", savedFeedback.getId());
        response.put("subject", savedFeedback.getSubject());
        response.put("content", savedFeedback.getContent());
        response.put("submissionDate", savedFeedback.getSubmissionDate());
        response.put("sentiment", savedResult.getSentiment());
        response.put("confidence", savedResult.getConfidence());
        response.put("analysis", savedResult.getAnalysis());
        response.put("status", savedFeedback.getStatus());
        response.put("resolutionNotes", savedFeedback.getResolutionNotes());
        response.put("isAnonymous", savedFeedback.isAnonymous());
        response.put("warningSent", savedFeedback.isWarningSent());
        if (savedFeedback.getFaculty() != null) {
            response.put("faculty", savedFeedback.getFaculty());
        }

        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/resolve")
    public ResponseEntity<?> resolveFeedback(@PathVariable Long id, @RequestBody Map<String, String> request) {
        Optional<Feedback> fbOpt = feedbackRepository.findById(id);
        if (fbOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Feedback feedback = fbOpt.get();
        String status = request.get("status");
        String resolutionNotes = request.get("resolutionNotes");

        if (status != null) {
            feedback.setStatus(status.toUpperCase());
        }
        if (resolutionNotes != null) {
            feedback.setResolutionNotes(resolutionNotes);
        }
        Feedback saved = feedbackRepository.save(feedback);
        
        Map<String, Object> response = new HashMap<>();
        response.put("id", saved.getId());
        response.put("status", saved.getStatus());
        response.put("resolutionNotes", saved.getResolutionNotes());
        response.put("warningSent", saved.isWarningSent());
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/assign")
    public ResponseEntity<?> assignFeedback(@PathVariable Long id, @RequestBody Map<String, String> request) {
        Optional<Feedback> fbOpt = feedbackRepository.findById(id);
        if (fbOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Feedback feedback = fbOpt.get();
        String facultyIdStr = request.get("facultyId");
        
        if (facultyIdStr == null || facultyIdStr.trim().isEmpty()) {
            feedback.setAssignedFaculty(null);
        } else {
            try {
                Long facId = Long.parseLong(facultyIdStr);
                Optional<Faculty> facOpt = facultyRepository.findById(facId);
                if (facOpt.isPresent()) {
                    feedback.setAssignedFaculty(facOpt.get());
                } else {
                    return ResponseEntity.badRequest().body(Map.of("message", "Faculty profile not found"));
                }
            } catch (NumberFormatException e) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid faculty ID format"));
            }
        }
        
        Feedback saved = feedbackRepository.save(feedback);
        
        // Trigger notification and email alert to the assigned faculty member
        notificationService.sendAssignmentAlert(saved);

        Map<String, Object> response = new HashMap<>();
        response.put("id", saved.getId());
        response.put("assignedFaculty", saved.getAssignedFaculty());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/faculty/{facultyId}/assigned-facilities")
    public ResponseEntity<?> getAssignedFacilities(@PathVariable Long facultyId) {
        List<Feedback> feedbackList = feedbackRepository.findByAssignedFacultyIdOrderBySubmissionDateDesc(facultyId);
        List<Map<String, Object>> responseList = new ArrayList<>();

        for (Feedback fb : feedbackList) {
            Map<String, Object> item = new HashMap<>();
            item.put("id", fb.getId());
            item.put("subject", fb.getSubject());
            item.put("content", fb.getContent());
            item.put("submissionDate", fb.getSubmissionDate());
            item.put("status", fb.getStatus());
            item.put("resolutionNotes", fb.getResolutionNotes());
            item.put("isAnonymous", fb.isAnonymous());
            item.put("warningSent", fb.isWarningSent());
            item.put("department", fb.getDepartment() != null ? fb.getDepartment().getName() : "N/A");
            
            // Redact student details only if anonymous
            if (fb.isAnonymous()) {
                item.put("studentName", "Anonymous Student");
            } else {
                item.put("studentName", fb.getStudent().getFullName() != null && !fb.getStudent().getFullName().trim().isEmpty() ? fb.getStudent().getFullName() : fb.getStudent().getUsername());
            }

            Optional<SentimentResult> resOpt = sentimentResultRepository.findByFeedbackId(fb.getId());
            if (resOpt.isPresent()) {
                item.put("sentiment", resOpt.get().getSentiment());
                item.put("confidence", resOpt.get().getConfidence());
                item.put("analysis", resOpt.get().getAnalysis());
            } else {
                item.put("sentiment", "PENDING");
                item.put("confidence", 0.0);
                item.put("analysis", "Analysis pending.");
            }
            responseList.add(item);
        }

        return ResponseEntity.ok(responseList);
    }

    @GetMapping("/faculty/{facultyId}")
    public ResponseEntity<?> getFacultyFeedbackList(@PathVariable Long facultyId) {
        List<Feedback> feedbackList = feedbackRepository.findByFacultyIdOrderBySubmissionDateDesc(facultyId);
        List<Map<String, Object>> responseList = new ArrayList<>();

        for (Feedback fb : feedbackList) {
            Map<String, Object> item = new HashMap<>();
            item.put("id", fb.getId());
            item.put("subject", fb.getSubject());
            item.put("content", fb.getContent());
            item.put("submissionDate", fb.getSubmissionDate());
            item.put("status", fb.getStatus());
            item.put("resolutionNotes", fb.getResolutionNotes());
            item.put("isAnonymous", fb.isAnonymous());
            item.put("warningSent", fb.isWarningSent());
            item.put("department", fb.getDepartment() != null ? fb.getDepartment().getName() : "N/A");
            
            // Redact student details only if anonymous
            if (fb.isAnonymous()) {
                item.put("studentName", "Anonymous Student");
            } else {
                item.put("studentName", fb.getStudent().getFullName() != null && !fb.getStudent().getFullName().trim().isEmpty() ? fb.getStudent().getFullName() : fb.getStudent().getUsername());
            }

            Optional<SentimentResult> resOpt = sentimentResultRepository.findByFeedbackId(fb.getId());
            if (resOpt.isPresent()) {
                item.put("sentiment", resOpt.get().getSentiment());
                item.put("confidence", resOpt.get().getConfidence());
                item.put("analysis", resOpt.get().getAnalysis());
            } else {
                item.put("sentiment", "PENDING");
                item.put("confidence", 0.0);
                item.put("analysis", "Analysis pending.");
            }
            responseList.add(item);
        }

        return ResponseEntity.ok(responseList);
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<?> getStudentFeedbackHistory(@PathVariable Long studentId) {
        List<Feedback> feedbackList = feedbackRepository.findByStudentId(studentId);
        List<Map<String, Object>> responseList = new ArrayList<>();

        for (Feedback fb : feedbackList) {
            Map<String, Object> item = new HashMap<>();
            item.put("id", fb.getId());
            item.put("subject", fb.getSubject());
            item.put("content", fb.getContent());
            item.put("submissionDate", fb.getSubmissionDate());
            item.put("status", fb.getStatus());
            item.put("resolutionNotes", fb.getResolutionNotes());
            item.put("isAnonymous", fb.isAnonymous());
            item.put("warningSent", fb.isWarningSent());
            if (fb.getFaculty() != null) {
                item.put("faculty", fb.getFaculty());
            }

            Optional<SentimentResult> resOpt = sentimentResultRepository.findByFeedbackId(fb.getId());
            if (resOpt.isPresent()) {
                item.put("sentiment", resOpt.get().getSentiment());
                item.put("confidence", resOpt.get().getConfidence());
                item.put("analysis", resOpt.get().getAnalysis());
            } else {
                item.put("sentiment", "PENDING");
                item.put("confidence", 0.0);
                item.put("analysis", "Analysis pending.");
            }
            responseList.add(item);
        }

        return ResponseEntity.ok(responseList);
    }

    @PostMapping("/{id}/remind")
    public ResponseEntity<?> remindFeedback(@PathVariable Long id) {
        Optional<Feedback> fbOpt = feedbackRepository.findById(id);
        if (fbOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Feedback feedback = fbOpt.get();
        feedback.setWarningSent(true);
        Feedback saved = feedbackRepository.save(feedback);

        // Send alert warning email
        notificationService.sendReminderWarningAlert(saved);

        Map<String, Object> response = new HashMap<>();
        response.put("id", saved.getId());
        response.put("warningSent", saved.isWarningSent());
        response.put("message", "Reminder warning sent to faculty member");
        return ResponseEntity.ok(response);
    }
}
