package com.example.demo.controller;

import com.example.demo.model.Department;
import com.example.demo.model.Faculty;
import com.example.demo.repository.DepartmentRepository;
import com.example.demo.repository.FacultyRepository;
import com.example.demo.repository.FeedbackRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/faculty")
@CrossOrigin(origins = "*")
public class FacultyController {

    @Autowired
    private FacultyRepository facultyRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @GetMapping
    public List<Faculty> getAllFaculty() {
        return facultyRepository.findAll();
    }

    @GetMapping("/department/{deptId}")
    public List<Faculty> getFacultyByDepartment(@PathVariable Long deptId) {
        return facultyRepository.findByDepartmentId(deptId);
    }

    @PostMapping
    public ResponseEntity<?> createFaculty(@RequestBody Map<String, String> request) {
        String name = request.get("name");
        String email = request.get("email");
        String departmentIdStr = request.get("departmentId");

        if (name == null || name.trim().isEmpty() || email == null || email.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Faculty name and email are required"));
        }

        List<Faculty> faculties = facultyRepository.findAll();
        long nextId = 1;
        while (true) {
            boolean found = false;
            for (Faculty f : faculties) {
                if (f.getId() != null && f.getId().equals(nextId)) {
                    found = true;
                    break;
                }
            }
            if (!found) {
                break;
            }
            nextId++;
        }

        Faculty faculty = new Faculty();
        faculty.setId(nextId);
        faculty.setName(name);
        faculty.setEmail(email);

        if (departmentIdStr != null && !departmentIdStr.trim().isEmpty()) {
            try {
                Long deptId = Long.parseLong(departmentIdStr);
                Optional<Department> deptOpt = departmentRepository.findById(deptId);
                if (deptOpt.isPresent()) {
                    faculty.setDepartment(deptOpt.get());
                } else {
                    return ResponseEntity.badRequest().body(Map.of("message", "Invalid department ID"));
                }
            } catch (NumberFormatException e) {
                return ResponseEntity.badRequest().body(Map.of("message", "Department ID must be a number"));
            }
        }

        Faculty saved = facultyRepository.save(faculty);
        return ResponseEntity.ok(saved);
    }

    @Autowired
    private FeedbackRepository feedbackRepository;

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteFaculty(@PathVariable Long id) {
        if (!facultyRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        if (feedbackRepository.existsByFacultyId(id)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Cannot delete faculty member because they have associated student feedback."));
        }
        facultyRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Faculty member deleted successfully"));
    }
}
