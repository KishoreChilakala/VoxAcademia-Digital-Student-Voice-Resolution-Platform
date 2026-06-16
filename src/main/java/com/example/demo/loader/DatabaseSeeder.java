package com.example.demo.loader;

import com.example.demo.model.User;
import com.example.demo.model.Feedback;
import com.example.demo.model.SentimentResult;
import com.example.demo.service.SentimentService;
import com.example.demo.repository.DepartmentRepository;
import com.example.demo.repository.FeedbackRepository;
import com.example.demo.repository.SentimentResultRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.repository.AcademicYearRepository;
import com.example.demo.repository.FacultyRepository;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DatabaseSeeder implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private FeedbackRepository feedbackRepository;

    @Autowired
    private SentimentResultRepository sentimentResultRepository;

    @Autowired
    private AcademicYearRepository academicYearRepository;

    @Autowired
    private FacultyRepository facultyRepository;

    @Autowired
    private com.example.demo.repository.SubjectRepository subjectRepository;

    @Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    @Autowired
    private SentimentService sentimentService;

    @Override
    public void run(String... args) throws Exception {
        // Re-analyze existing feedbacks to apply upgraded sentiment algorithm
        reanalyzeExistingFeedback();

        // Ensure demo user passwords are updated to secure versions matching the frontend hints
        userRepository.findByUsername("teacher").ifPresent(u -> {
            u.setPassword("Faculty@123");
            userRepository.save(u);
            System.out.println("[DatabaseSeeder] Updated teacher password to Faculty@123");
        });
        userRepository.findByUsername("user").ifPresent(u -> {
            u.setPassword("User@123");
            userRepository.save(u);
            System.out.println("[DatabaseSeeder] Updated user password to User@123");
        });

        if (userRepository.findByUsername("admin").isPresent()) {
            System.out.println("[DatabaseSeeder] Admin user already exists. Enforcing latest passwords and skipping database wipe/reseeding.");
            return;
        }

        System.out.println("[DatabaseSeeder] Database is uninitialized. Clearing tables to remove stale data...");
        
        sentimentResultRepository.deleteAll();
        feedbackRepository.deleteAll();
        userRepository.deleteAll();
        facultyRepository.deleteAll();
        subjectRepository.deleteAll();
        departmentRepository.deleteAll();
        academicYearRepository.deleteAll();

        System.out.println("[DatabaseSeeder] Resetting auto-increment counters to 1...");
        try {
            jdbcTemplate.execute("ALTER TABLE sentiment_results AUTO_INCREMENT = 1");
            jdbcTemplate.execute("ALTER TABLE feedback AUTO_INCREMENT = 1");
            jdbcTemplate.execute("ALTER TABLE users AUTO_INCREMENT = 1");
            jdbcTemplate.execute("ALTER TABLE faculties AUTO_INCREMENT = 1");
            jdbcTemplate.execute("ALTER TABLE subjects AUTO_INCREMENT = 1");
            jdbcTemplate.execute("ALTER TABLE departments AUTO_INCREMENT = 1");
            jdbcTemplate.execute("ALTER TABLE academic_years AUTO_INCREMENT = 1");
        } catch (Exception e) {
            System.err.println("[DatabaseSeeder] Error resetting auto-increment counters: " + e.getMessage());
        }

        System.out.println("[DatabaseSeeder] Seeding database with admin user...");

        // Seed Admin User
        User admin = new User();
        admin.setUsername("admin");
        admin.setPassword("admin123");
        admin.setRole("ADMIN");
        admin.setFullName("System Admin");
        admin.setEmail("admin@example.com");
        userRepository.save(admin);

        System.out.println("[DatabaseSeeder] Admin user seeded successfully (admin / admin123).");
    }

    private void reanalyzeExistingFeedback() {
        System.out.println("[DatabaseSeeder] Checking and updating existing feedback sentiment analysis...");
        try {
            Iterable<Feedback> feedbacks = feedbackRepository.findAll();
            int updatedCount = 0;
            for (Feedback fb : feedbacks) {
                Optional<SentimentResult> resOpt = sentimentResultRepository.findByFeedbackId(fb.getId());
                if (resOpt.isPresent()) {
                    SentimentResult sr = resOpt.get();
                    String oldSentiment = sr.getSentiment();
                    SentimentService.AnalysisResult newResult = sentimentService.analyzeSentiment(fb.getContent());
                    
                    if (!oldSentiment.equals(newResult.sentiment) || !sr.getAnalysis().equals(newResult.analysis)) {
                        sr.setSentiment(newResult.sentiment);
                        sr.setConfidence(newResult.confidence);
                        sr.setAnalysis(newResult.analysis);
                        sentimentResultRepository.save(sr);
                        System.out.println("[DatabaseSeeder] Updated feedback ID " + fb.getId() + " from " + oldSentiment + " to " + newResult.sentiment);
                        updatedCount++;
                    }
                } else {
                    SentimentService.AnalysisResult newResult = sentimentService.analyzeSentiment(fb.getContent());
                    SentimentResult sr = new SentimentResult();
                    sr.setFeedback(fb);
                    sr.setSentiment(newResult.sentiment);
                    sr.setConfidence(newResult.confidence);
                    sr.setAnalysis(newResult.analysis);
                    sentimentResultRepository.save(sr);
                    System.out.println("[DatabaseSeeder] Created missing sentiment analysis for feedback ID " + fb.getId());
                    updatedCount++;
                }
            }
            System.out.println("[DatabaseSeeder] Re-analysis complete. Updated " + updatedCount + " records.");
        } catch (Exception e) {
            System.err.println("[DatabaseSeeder] Error during feedback re-analysis: " + e.getMessage());
        }
    }
}
