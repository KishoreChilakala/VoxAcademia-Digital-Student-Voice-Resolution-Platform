package com.example.demo.repository;

import com.example.demo.model.SentimentResult;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface SentimentResultRepository extends JpaRepository<SentimentResult, Long> {
    Optional<SentimentResult> findByFeedbackId(Long feedbackId);
}
