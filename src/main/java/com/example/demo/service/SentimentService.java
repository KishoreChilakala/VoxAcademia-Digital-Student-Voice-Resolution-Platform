package com.example.demo.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class SentimentService {

    @Value("${gemini.api.url}")
    private String apiUrl;

    @Value("${gemini.api.key}")
    private String apiKey;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public static class AnalysisResult {
        public String sentiment;
        public double confidence;
        public String analysis;

        public AnalysisResult(String sentiment, double confidence, String analysis) {
            this.sentiment = sentiment;
            this.confidence = confidence;
            this.analysis = analysis;
        }
    }

    public AnalysisResult analyzeSentiment(String feedbackText) {
        if (apiKey == null || apiKey.trim().isEmpty() || apiKey.equals("${GEMINI_API_KEY}") || apiKey.equals("YOUR_API_KEY")) {
            System.out.println("[SentimentService] Gemini API key not configured. Using rule-based fallback analyzer.");
            return analyzeFallback(feedbackText);
        }

        try {
            String prompt = "You are a student feedback sentiment analyzer. Analyze the following feedback from a student and classify its sentiment as POSITIVE, NEUTRAL, or NEGATIVE.\n" +
                    "Guidelines:\n" +
                    "- If the feedback is balanced or mixed (contains both positive and negative comments/aspects, e.g., 'No practical learning, but good at concept teaching'), classify it as NEUTRAL.\n" +
                    "- If the feedback expresses general satisfaction or appreciation, classify it as POSITIVE.\n" +
                    "- If the feedback expresses dissatisfaction, complaints, or clear issues, classify it as NEGATIVE.\n" +
                    "Provide a confidence score between 0.0 and 1.0.\n" +
                    "Also provide a brief (1-2 sentences) analysis explaining your classification.\n" +
                    "Return your output ONLY as a valid JSON object with the exact keys: 'sentiment', 'confidence', 'analysis'.\n" +
                    "Do not wrap the JSON in markdown code blocks. Just return the raw JSON string.\n\n" +
                    "Feedback: \"" + feedbackText + "\"";

            // Prepare Gemini Request Body
            Map<String, Object> requestBody = new HashMap<>();
            Map<String, Object> textPart = new HashMap<>();
            textPart.put("text", prompt);
            
            Map<String, Object> partContainer = new HashMap<>();
            partContainer.put("parts", List.of(textPart));
            
            requestBody.put("contents", List.of(partContainer));

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

            String fullUrl = apiUrl + "?key=" + apiKey;
            ResponseEntity<String> response = restTemplate.postForEntity(fullUrl, entity, String.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                JsonNode root = objectMapper.readTree(response.getBody());
                JsonNode candidateTextNode = root.path("candidates").get(0).path("content").path("parts").get(0).path("text");
                if (!candidateTextNode.isMissingNode()) {
                    String rawText = candidateTextNode.asText();
                    return parseGeminiJson(rawText);
                }
            }
        } catch (Exception e) {
            System.err.println("[SentimentService] Error calling Gemini API: " + e.getMessage() + ". Falling back to rule-based analysis.");
        }

        return analyzeFallback(feedbackText);
    }

    private AnalysisResult parseGeminiJson(String rawText) {
        try {
            String cleanJson = rawText.trim();
            if (cleanJson.startsWith("```json")) {
                cleanJson = cleanJson.substring(7);
            }
            if (cleanJson.startsWith("```")) {
                cleanJson = cleanJson.substring(3);
            }
            if (cleanJson.endsWith("```")) {
                cleanJson = cleanJson.substring(0, cleanJson.length() - 3);
            }
            cleanJson = cleanJson.trim();

            JsonNode node = objectMapper.readTree(cleanJson);
            String sentiment = node.path("sentiment").asText("NEUTRAL").toUpperCase();
            double confidence = node.path("confidence").asDouble(0.75);
            String analysis = node.path("analysis").asText("Automatic AI analysis generated successfully.");
            
            // Validate sentiment value
            if (!sentiment.equals("POSITIVE") && !sentiment.equals("NEGATIVE") && !sentiment.equals("NEUTRAL")) {
                sentiment = "NEUTRAL";
            }
            
            return new AnalysisResult(sentiment, confidence, analysis);
        } catch (Exception e) {
            System.err.println("[SentimentService] Failed to parse JSON from Gemini: " + e.getMessage());
            return new AnalysisResult("NEUTRAL", 0.5, "Unable to parse AI response. Classified as Neutral.");
        }
    }

    private AnalysisResult analyzeFallback(String text) {
        if (text == null || text.trim().isEmpty()) {
            return new AnalysisResult("NEUTRAL", 0.5, "Empty feedback provided.");
        }

        String lower = text.toLowerCase().trim();

        // 1. Define negation keywords
        Set<String> negations = Set.of(
            "not", "no", "never", "neither", "nor", "hardly", "scarcely", "barely", 
            "unable", "don't", "dont", "doesn't", "doesnt", "didn't", "didnt", 
            "isn't", "isnt", "wasn't", "wasnt", "aren't", "arent", "weren't", "werent", 
            "cannot", "can't", "cant", "without"
        );

        // 2. Define positive / negative phrases
        Map<String, Integer> positivePhrases = Map.ofEntries(
            Map.entry("explain well", 2),
            Map.entry("explains well", 2),
            Map.entry("easy to understand", 2), 
            Map.entry("clears doubts", 2),
            Map.entry("clear doubts", 2),
            Map.entry("clear explanation", 2), 
            Map.entry("interactive lectures", 2),
            Map.entry("great teaching", 2),
            Map.entry("good teaching", 2),
            Map.entry("teaching is good", 2),
            Map.entry("teaching is great", 2),
            Map.entry("teaching is clear", 2),
            Map.entry("explanation is good", 2),
            Map.entry("explanations are good", 2),
            Map.entry("highly recommend", 2), 
            Map.entry("highly recommended", 2),
            Map.entry("helpful lectures", 2),
            Map.entry("very supportive", 2), 
            Map.entry("always helpful", 2),
            Map.entry("well prepared", 2),
            Map.entry("great job", 2),
            Map.entry("clean classroom", 2),
            Map.entry("clean classrooms", 2),
            Map.entry("fast wifi", 2),
            Map.entry("fast internet", 2),
            Map.entry("very clean", 2),
            Map.entry("well maintained", 2)
        );

        Map<String, Integer> negativePhrases = Map.ofEntries(
            Map.entry("too fast", 2),
            Map.entry("very fast", 2),
            Map.entry("runs fast", 2),
            Map.entry("just reading", 2), 
            Map.entry("just reads", 2),
            Map.entry("simply reading", 2),
            Map.entry("reading it out", 2), 
            Map.entry("read from slides", 2),
            Map.entry("just show slides", 2),
            Map.entry("shows presentation", 1), 
            Map.entry("showing the presentation", 2),
            Map.entry("no explanation", 2),
            Map.entry("no explanations", 2), 
            Map.entry("ignores questions", 2),
            Map.entry("ignores students", 2),
            Map.entry("not explaining", 2), 
            Map.entry("dont understand", 2),
            Map.entry("don't understand", 2),
            Map.entry("could not understand", 2),
            Map.entry("couldn't understand", 2),
            Map.entry("cannot understand", 2),
            Map.entry("unable to understand", 2),
            Map.entry("does not understand", 2),
            Map.entry("doesn't understand", 2),
            Map.entry("did not understand", 2),
            Map.entry("didn't understand", 2),
            Map.entry("hard to understand", 2), 
            Map.entry("difficult to understand", 2),
            Map.entry("unresolved doubts", 2),
            Map.entry("doubts not cleared", 2), 
            Map.entry("boring lectures", 2),
            Map.entry("dry lectures", 2),
            Map.entry("waste of time", 3),
            Map.entry("not clean", 2),
            Map.entry("very dirty", 2),
            Map.entry("too dirty", 2),
            Map.entry("not working", 2),
            Map.entry("no wifi", 2),
            Map.entry("wifi down", 2),
            Map.entry("internet down", 2),
            Map.entry("no water", 2),
            Map.entry("poor hygiene", 2)
        );

        // Stand-alone words
        Set<String> positiveWords = Set.of(
            "good", "great", "excellent", "amazing", "love", "perfect", "enjoy", 
            "helpful", "clear", "clearly", "interesting", "satisfied", "satisfactory", 
            "best", "like", "awesome", "perfectly", "wonderful", "supportive", 
            "friendly", "approachable", "encouraging", "knowledgeable", "patient", 
            "understanding", "passionate", "intelligent", "clean", "tidy", "incredible", 
            "fantastic", "superb", "brilliant", "outstanding", "neat", "nice", 
            "comfortable", "quiet", "spacious", "fast", "speedy", "working", "efficient", 
            "responsive", "polite", "well-maintained", "delicious", "fresh",
            "practical", "practicals", "practice"
        );

        Set<String> negativeWords = Set.of(
            "bad", "terrible", "worst", "waste", "poor", "poorly", "difficult", 
            "hard", "confusing", "boring", "disappointed", "disappointing", "slow", 
            "hate", "useless", "unfair", "unclear", "frustrated", "frustrating", 
            "fail", "failed", "failure", "rude", "unsupportive", "unfriendly", 
            "unapproachable", "impatient", "monotone", "dry", "harsh", "dirty", 
            "unclean", "filthy", "messy", "dusty", "broken", "damaged", "dysfunctional", 
            "disconnected", "loud", "noisy", "crowded", "cramped", "smelly", "stale", 
            "unhygienic", "late", "delayed"
        );

        int positiveScore = 0;
        int negativeScore = 0;
        List<String> matchedDetails = new ArrayList<>();

        // Match and count phrases
        String textForPhrases = lower;
        for (Map.Entry<String, Integer> entry : positivePhrases.entrySet()) {
            String phrase = entry.getKey();
            while (textForPhrases.contains(phrase)) {
                int idx = textForPhrases.indexOf(phrase);
                int score = entry.getValue();
                boolean negated = false;
                
                int start = Math.max(0, idx - 15);
                String prefix = textForPhrases.substring(start, idx);
                String[] words = prefix.split("[\\s\\p{Punct}]+");
                for (String w : words) {
                    if (negations.contains(w.trim())) {
                        negated = true;
                        break;
                    }
                }
                
                if (negated) {
                    negativeScore += score;
                    matchedDetails.add("negated positive phrase '" + phrase + "'");
                } else {
                    positiveScore += score;
                    matchedDetails.add("positive phrase '" + phrase + "'");
                }
                // Replace this occurrence with spaces of the same length to keep offsets clean
                textForPhrases = textForPhrases.substring(0, idx) + " ".repeat(phrase.length()) + textForPhrases.substring(idx + phrase.length());
            }
        }
        for (Map.Entry<String, Integer> entry : negativePhrases.entrySet()) {
            String phrase = entry.getKey();
            while (textForPhrases.contains(phrase)) {
                int idx = textForPhrases.indexOf(phrase);
                int score = entry.getValue();
                boolean negated = false;
                
                int start = Math.max(0, idx - 15);
                String prefix = textForPhrases.substring(start, idx);
                String[] words = prefix.split("[\\s\\p{Punct}]+");
                for (String w : words) {
                    if (negations.contains(w.trim())) {
                        negated = true;
                        break;
                    }
                }
                
                if (negated) {
                    positiveScore += score;
                    matchedDetails.add("negated negative phrase '" + phrase + "'");
                } else {
                    negativeScore += score;
                    matchedDetails.add("negative phrase '" + phrase + "'");
                }
                // Replace this occurrence with spaces of the same length to keep offsets clean
                textForPhrases = textForPhrases.substring(0, idx) + " ".repeat(phrase.length()) + textForPhrases.substring(idx + phrase.length());
            }
        }

        // Split text into clauses to check for negations
        String[] clauses = textForPhrases.split("[,\\.\\?!;]|\\band\\b|\\bbut\\b");
        for (String clause : clauses) {
            String[] tokens = clause.trim().split("\\s+");
            boolean negated = false;
            int negationDistance = 0;

            for (String token : tokens) {
                if (token.isEmpty()) continue;
                
                token = token.replaceAll("[^a-zA-Z']", "");
                
                if (negations.contains(token)) {
                    negated = true;
                    negationDistance = 0;
                    continue;
                }

                if (negated) {
                    negationDistance++;
                    if (negationDistance > 3) {
                        negated = false;
                    }
                }

                if (positiveWords.contains(token)) {
                    if (negated) {
                        negativeScore += 1;
                        matchedDetails.add("negated positive '" + token + "'");
                    } else {
                        positiveScore += 1;
                        matchedDetails.add("positive word '" + token + "'");
                    }
                } else if (negativeWords.contains(token)) {
                    if (negated) {
                        positiveScore += 1;
                        matchedDetails.add("negated negative '" + token + "'");
                    } else {
                        negativeScore += 1;
                        matchedDetails.add("negative word '" + token + "'");
                    }
                }
            }
        }

        String sentimentResult;
        double confidence;
        String explanation;

        boolean isMixed = false;
        if (positiveScore > 0 && negativeScore > 0) {
            double minScore = Math.min(positiveScore, negativeScore);
            double maxScore = Math.max(positiveScore, negativeScore);
            // Mixed if the smaller score is at least 40% of the larger score OR absolute difference is <= 2
            if ((minScore / maxScore) >= 0.4 || Math.abs(positiveScore - negativeScore) <= 2) {
                isMixed = true;
            }
        }

        if (isMixed) {
            sentimentResult = "NEUTRAL";
            confidence = Math.min(0.85, 0.65 + Math.min(positiveScore, negativeScore) * 0.05);
            explanation = "Mixed feedback containing both positive and negative sentiments. Matched: " + String.join(", ", matchedDetails) + ".";
        } else if (positiveScore > negativeScore) {
            sentimentResult = "POSITIVE";
            confidence = Math.min(0.95, 0.70 + (positiveScore - negativeScore) * 0.05);
            explanation = "Analyzed feedback indicates a positive tone. Matched: " + String.join(", ", matchedDetails) + ".";
        } else if (negativeScore > positiveScore) {
            sentimentResult = "NEGATIVE";
            confidence = Math.min(0.95, 0.70 + (negativeScore - positiveScore) * 0.05);
            explanation = "Feedback suggests dissatisfaction or academic difficulties. Matched: " + String.join(", ", matchedDetails) + ".";
        } else {
            sentimentResult = "NEUTRAL";
            confidence = 0.60;
            explanation = "The review contains balanced or descriptive feedback without strong positive or negative indicators.";
        }

        return new AnalysisResult(sentimentResult, confidence, explanation);
    }
}
