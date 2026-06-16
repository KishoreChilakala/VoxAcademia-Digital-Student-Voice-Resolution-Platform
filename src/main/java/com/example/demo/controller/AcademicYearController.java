package com.example.demo.controller;

import com.example.demo.model.AcademicYear;
import com.example.demo.repository.AcademicYearRepository;
import com.example.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/academic-years")
@CrossOrigin(origins = "*")
public class AcademicYearController {

    @Autowired
    private AcademicYearRepository academicYearRepository;

    @GetMapping
    public List<AcademicYear> getAllAcademicYears() {
        return academicYearRepository.findAll();
    }

    @PostMapping
    public ResponseEntity<?> createAcademicYear(@RequestBody Map<String, String> request) {
        String name = request.get("name");
        if (name == null || name.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Academic year name cannot be empty"));
        }

        if (academicYearRepository.findByName(name).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Academic year already exists"));
        }

        List<AcademicYear> academicYears = academicYearRepository.findAll();
        long nextId = 1;
        while (true) {
            boolean found = false;
            for (AcademicYear ay : academicYears) {
                if (ay.getId() != null && ay.getId().equals(nextId)) {
                    found = true;
                    break;
                }
            }
            if (!found) {
                break;
            }
            nextId++;
        }

        AcademicYear academicYear = new AcademicYear();
        academicYear.setId(nextId);
        academicYear.setName(name);
        AcademicYear saved = academicYearRepository.save(academicYear);

        return ResponseEntity.ok(saved);
    }

    @Autowired
    private UserRepository userRepository;

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteAcademicYear(@PathVariable Long id) {
        if (!academicYearRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        if (userRepository.existsByAcademicYearId(id)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Cannot delete studying year because it is assigned to one or more students."));
        }
        academicYearRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Studying year deleted successfully"));
    }
}
