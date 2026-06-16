package com.example.demo.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "sentiment_results")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SentimentResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "feedback_id", nullable = false)
    private Feedback feedback;

    @Column(nullable = false)
    private String sentiment; // "POSITIVE", "NEUTRAL", "NEGATIVE"

    @Column(nullable = false)
    private Double confidence; // e.g. 0.85

    @Column(nullable = false, columnDefinition = "TEXT")
    private String analysis; // Justification or details
}
