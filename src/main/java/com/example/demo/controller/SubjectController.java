package com.example.demo.controller;

import com.example.demo.model.Department;
import com.example.demo.model.Subject;
import com.example.demo.repository.DepartmentRepository;
import com.example.demo.repository.SubjectRepository;
import com.example.demo.repository.FeedbackRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/subjects")
@CrossOrigin(origins = "*")
public class SubjectController {

    @Autowired
    private SubjectRepository subjectRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @GetMapping
    public List<Subject> getAllSubjects() {
        return subjectRepository.findAll();
    }

    @GetMapping("/department/{deptId}")
    public List<Subject> getSubjectsByDepartment(@PathVariable Long deptId) {
        return subjectRepository.findByDepartmentId(deptId);
    }

    @PostMapping
    public ResponseEntity<?> createSubject(@RequestBody Map<String, String> request) {
        String name = request.get("name");
        String departmentIdStr = request.get("departmentId");

        if (name == null || name.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Subject name is required"));
        }

        if (departmentIdStr == null || departmentIdStr.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Department ID is required"));
        }

        Long deptId;
        try {
            deptId = Long.parseLong(departmentIdStr);
        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Department ID must be a number"));
        }

        Optional<Department> deptOpt = departmentRepository.findById(deptId);
        if (!deptOpt.isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Department not found"));
        }

        Department department = deptOpt.get();

        // Check duplicate subjects in same department
        if (subjectRepository.findByNameAndDepartmentId(name.trim(), deptId).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Subject already exists in this department"));
        }

        List<Subject> subjects = subjectRepository.findAll();
        long nextId = 1;
        while (true) {
            boolean found = false;
            for (Subject s : subjects) {
                if (s.getId() != null && s.getId().equals(nextId)) {
                    found = true;
                    break;
                }
            }
            if (!found) {
                break;
            }
            nextId++;
        }

        Subject subject = new Subject();
        subject.setId(nextId);
        subject.setName(name.trim());
        subject.setDepartment(department);

        Subject saved = subjectRepository.save(subject);
        return ResponseEntity.ok(saved);
    }

    @Autowired
    private FeedbackRepository feedbackRepository;

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteSubject(@PathVariable Long id) {
        Optional<Subject> subjectOpt = subjectRepository.findById(id);
        if (subjectOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Subject subject = subjectOpt.get();
        if (feedbackRepository.existsBySubject(subject.getName())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Cannot delete subject because there is feedback submitted for it."));
        }
        subjectRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Subject deleted successfully"));
    }
}
