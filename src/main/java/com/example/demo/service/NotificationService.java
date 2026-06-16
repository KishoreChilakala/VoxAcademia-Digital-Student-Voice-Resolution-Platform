package com.example.demo.service;

import com.example.demo.model.Feedback;
import com.example.demo.model.Notification;
import com.example.demo.repository.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired(required = false)
    private JavaMailSender mailSender;

    public void triggerAlert(Feedback feedback, String sentiment, double confidence, String analysis) {
        // Only trigger alerts for high-priority negative feedback
        if ("NEGATIVE".equals(sentiment) && confidence >= 0.75) {
            String courseInfo = feedback.getSubject();
            String deptInfo = feedback.getDepartment() != null ? feedback.getDepartment().getName() : "N/A";
            String facultyInfo = feedback.getFaculty() != null ? feedback.getFaculty().getName() : "N/A";
            String studentName = feedback.isAnonymous() ? "Anonymous Student" : (feedback.getStudent().getFullName() != null && !feedback.getStudent().getFullName().trim().isEmpty() ? feedback.getStudent().getFullName() : feedback.getStudent().getUsername());

            String alertMessage = String.format(
                "CRITICAL ALERT: Negative feedback detected with high confidence (%.2f) in Department: %s, Course: %s, Instructor: %s. Student: %s. Description: \"%s\". Justification: %s",
                confidence, deptInfo, courseInfo, facultyInfo, studentName, feedback.getContent(), analysis
            );

            // 1. Save Notification to Database
            Notification notification = new Notification();
            notification.setMessage(alertMessage);
            notification.setSubmissionDate(LocalDateTime.now());
            notification.setRead(false);
            notification.setFeedbackId(feedback.getId());
            notificationRepository.save(notification);

            System.out.println("[NotificationService] Stored high-priority alert in database.");

            // 2. Dispatch Email alert to Faculty and/or Admin (Asynchronously)
            String facultyEmail = feedback.getFaculty() != null ? feedback.getFaculty().getEmail() : null;
            sendEmailAlert(facultyEmail, "High-Priority Student Sentiment Alert: " + courseInfo, alertMessage);
        }
    }

    public void sendAssignmentAlert(Feedback feedback) {
        if (feedback.getAssignedFaculty() != null) {
            String facultyEmail = feedback.getAssignedFaculty().getEmail();
            String facultyName = feedback.getAssignedFaculty().getName();
            String issueSubject = feedback.getSubject();
            String content = feedback.getContent();
            String deptName = feedback.getDepartment() != null ? feedback.getDepartment().getName() : "N/A";
            
            String subject = "New Issue Assignment: " + issueSubject;
            String messageText = String.format(
                "Dear %s,\n\n" +
                "You have been assigned as the In-Charge for a classroom/facility issue by the System Administrator.\n\n" +
                "Issue Details:\n" +
                "- Category: %s\n" +
                "- Description: \"%s\"\n" +
                "- Submission Date: %s\n\n" +
                "Please log in to your VoxAcademia Faculty Portal to update the resolution status and record action plan notes.\n\n" +
                "Best regards,\n" +
                "VoxAcademia Admin System",
                facultyName, deptName, content, feedback.getSubmissionDate()
            );

            // Send email
            sendEmailAlert(facultyEmail, subject, messageText);
        }
    }

    public void sendReminderWarningAlert(Feedback feedback) {
        com.example.demo.model.Faculty recipient = feedback.getAssignedFaculty() != null ? feedback.getAssignedFaculty() : feedback.getFaculty();
        if (recipient != null) {
            String facultyEmail = recipient.getEmail();
            String facultyName = recipient.getName();
            String issueSubject = feedback.getSubject();
            String content = feedback.getContent();
            String status = feedback.getStatus();
            
            String subject = "URGENT WARNING: Action Required on Overdue Issue - " + issueSubject;
            String messageText = String.format(
                "Dear %s,\n\n" +
                "This is an administrative warning reminder regarding a student feedback/issue assigned to you that is now OVERDUE.\n\n" +
                "Issue Details:\n" +
                "- Subject/Category: %s\n" +
                "- Description: \"%s\"\n" +
                "- Current Status: %s\n" +
                "- Submission Date: %s\n\n" +
                "Please take action immediately to resolve or update the progress of this feedback in the Faculty Portal.\n\n" +
                "Best regards,\n" +
                "VoxAcademia Admin System",
                facultyName, issueSubject, content, status, feedback.getSubmissionDate()
            );

            // Send warning email
            sendEmailAlert(facultyEmail, subject, messageText);
            System.out.println("[NotificationService] Dispatched admin warning reminder to faculty: " + facultyName);
        }
    }

    private void sendEmailAlert(String toEmail, String subject, String messageText) {
        if (mailSender == null) {
            System.out.println("[NotificationService] SMTP JavaMailSender not configured. (Skipping email dispatch, alert logged to console)");
            return;
        }

        if (toEmail == null || toEmail.trim().isEmpty()) {
            System.out.println("[NotificationService] No instructor email provided. Sending alert to general admin mailbox instead.");
            toEmail = "admin@university.edu"; // Fallback email
        }

        final String finalEmail = toEmail;
        new Thread(() -> {
            try {
                SimpleMailMessage mailMessage = new SimpleMailMessage();
                mailMessage.setTo(finalEmail);
                mailMessage.setSubject(subject);
                mailMessage.setText(messageText);
                mailMessage.setFrom("sentiment-dashboard@university.edu");

                mailSender.send(mailMessage);
                System.out.println("[NotificationService] Email alert dispatched successfully to: " + finalEmail);
            } catch (Exception e) {
                System.err.println("[NotificationService] Failed to send email alert: " + e.getMessage());
            }
        }).start();
    }
}
