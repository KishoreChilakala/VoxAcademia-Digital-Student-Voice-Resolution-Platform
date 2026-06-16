package com.example.demo.controller;

import com.example.demo.model.Department;
import com.example.demo.model.Faculty;
import com.example.demo.model.Feedback;
import com.example.demo.repository.DepartmentRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.repository.FacultyRepository;
import com.example.demo.repository.SubjectRepository;
import com.example.demo.repository.FeedbackRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/departments")
@CrossOrigin(origins = "*")
public class DepartmentController {

    @Autowired
    private DepartmentRepository departmentRepository;

    @GetMapping
    public List<Department> getAllDepartments() {
        return departmentRepository.findAll();
    }

    @PostMapping
    public ResponseEntity<?> createDepartment(@RequestBody Map<String, String> request) {
        String name = request.get("name");
        if (name == null || name.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Department name cannot be empty"));
        }

        if (departmentRepository.findByName(name).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Department already exists"));
        }

        List<Department> departments = departmentRepository.findAll();
        long nextId = 1;
        while (true) {
            boolean found = false;
            for (Department d : departments) {
                if (d.getId() != null && d.getId().equals(nextId)) {
                    found = true;
                    break;
                }
            }
            if (!found) {
                break;
            }
            nextId++;
        }

        Department department = new Department();
        department.setId(nextId);
        department.setName(name);
        Department saved = departmentRepository.save(department);

        return ResponseEntity.ok(saved);
    }

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private FacultyRepository facultyRepository;
    @Autowired
    private SubjectRepository subjectRepository;
    @Autowired
    private FeedbackRepository feedbackRepository;

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteDepartment(@PathVariable Long id) {
        if (!departmentRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        if (userRepository.existsByDepartmentId(id) || 
            facultyRepository.existsByDepartmentId(id) || 
            subjectRepository.existsByDepartmentId(id) || 
            feedbackRepository.existsByDepartmentId(id)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Cannot delete department because it has associated students, faculty, subjects, or feedback."));
        }
        departmentRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Department deleted successfully"));
    }

    @PutMapping("/{id}/assign-facility-in-charge")
    public ResponseEntity<?> assignFacilityInCharge(@PathVariable Long id, @RequestBody Map<String, String> request) {
        Optional<Department> deptOpt = departmentRepository.findById(id);
        if (deptOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Department department = deptOpt.get();
        String facultyIdStr = request.get("facultyId");

        Faculty faculty = null;
        if (facultyIdStr != null && !facultyIdStr.trim().isEmpty()) {
            try {
                Long facId = Long.parseLong(facultyIdStr);
                Optional<Faculty> facOpt = facultyRepository.findById(facId);
                if (facOpt.isPresent()) {
                    faculty = facOpt.get();
                    if (faculty.getDepartment() == null || !faculty.getDepartment().getId().equals(id)) {
                        return ResponseEntity.badRequest().body(Map.of("message", "Selected faculty does not belong to this department"));
                    }
                } else {
                    return ResponseEntity.badRequest().body(Map.of("message", "Faculty member not found"));
                }
            } catch (NumberFormatException e) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid faculty ID format"));
            }
        }

        department.setFacilityInCharge(faculty);
        Department savedDept = departmentRepository.save(department);

        // Bulk-update all facility feedbacks of this department
        List<Feedback> facilityFeedbacks = feedbackRepository.findByDepartmentIdAndFacultyIsNull(id);
        for (Feedback fb : facilityFeedbacks) {
            fb.setAssignedFaculty(faculty);
        }
        feedbackRepository.saveAll(facilityFeedbacks);

        return ResponseEntity.ok(savedDept);
    }
}
