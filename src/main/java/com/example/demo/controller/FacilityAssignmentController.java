package com.example.demo.controller;

import com.example.demo.model.Department;
import com.example.demo.model.Faculty;
import com.example.demo.model.Feedback;
import com.example.demo.model.FacilityAssignment;
import com.example.demo.repository.DepartmentRepository;
import com.example.demo.repository.FacultyRepository;
import com.example.demo.repository.FeedbackRepository;
import com.example.demo.repository.FacilityAssignmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/facility-assignments")
@CrossOrigin(origins = "*")
public class FacilityAssignmentController {

    @Autowired
    private FacilityAssignmentRepository facilityAssignmentRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private FacultyRepository facultyRepository;

    @Autowired
    private FeedbackRepository feedbackRepository;

    @GetMapping("/department/{deptId}")
    public List<FacilityAssignment> getAssignmentsByDepartment(@PathVariable Long deptId) {
        return facilityAssignmentRepository.findByDepartmentId(deptId);
    }

    @PostMapping("/assign")
    public ResponseEntity<?> assignDailyCoordinator(@RequestBody Map<String, String> request) {
        String departmentIdStr = request.get("departmentId");
        String dateStr = request.get("date");
        String facultyIdStr = request.get("facultyId");

        if (departmentIdStr == null || dateStr == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Missing departmentId or date"));
        }

        Long deptId;
        LocalDate date;
        try {
            deptId = Long.parseLong(departmentIdStr);
            date = LocalDate.parse(dateStr);
        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid department ID"));
        } catch (DateTimeParseException e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid date format. Expected yyyy-MM-dd"));
        }

        Optional<Department> deptOpt = departmentRepository.findById(deptId);
        if (deptOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Department not found"));
        }
        Department department = deptOpt.get();

        Faculty coordinator = null;
        if (facultyIdStr != null && !facultyIdStr.trim().isEmpty()) {
            try {
                Long facId = Long.parseLong(facultyIdStr);
                Optional<Faculty> facOpt = facultyRepository.findById(facId);
                if (facOpt.isPresent()) {
                    coordinator = facOpt.get();
                    if (coordinator.getDepartment() == null || !coordinator.getDepartment().getId().equals(deptId)) {
                        return ResponseEntity.badRequest().body(Map.of("message", "Selected faculty does not belong to this department"));
                    }
                } else {
                    return ResponseEntity.badRequest().body(Map.of("message", "Faculty member not found"));
                }
            } catch (NumberFormatException e) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid faculty ID format"));
            }
        }

        Optional<FacilityAssignment> existingOpt = facilityAssignmentRepository.findByDepartmentIdAndAssignmentDate(deptId, date);
        FacilityAssignment assignment;

        if (coordinator == null) {
            // Unassign
            if (existingOpt.isPresent()) {
                facilityAssignmentRepository.delete(existingOpt.get());
            }
            // Clear assignedFaculty for existing feedbacks on this day
            bulkUpdateFeedbacks(deptId, date, null);
            return ResponseEntity.ok(Map.of("message", "Daily coordinator unassigned successfully"));
        } else {
            if (existingOpt.isPresent()) {
                assignment = existingOpt.get();
                assignment.setCoordinator(coordinator);
            } else {
                assignment = new FacilityAssignment();
                assignment.setDepartment(department);
                assignment.setAssignmentDate(date);
                assignment.setCoordinator(coordinator);
            }
            FacilityAssignment saved = facilityAssignmentRepository.save(assignment);
            // Bulk update existing feedbacks to this coordinator
            bulkUpdateFeedbacks(deptId, date, coordinator);
            return ResponseEntity.ok(saved);
        }
    }

    private void bulkUpdateFeedbacks(Long deptId, LocalDate date, Faculty coordinator) {
        LocalDateTime startOfDay = date.atStartOfDay();
        LocalDateTime endOfDay = date.atTime(LocalTime.MAX);
        List<Feedback> feedbacks = feedbackRepository.findByDepartmentIdAndFacultyIsNullAndSubmissionDateBetween(
            deptId, startOfDay, endOfDay
        );
        for (Feedback fb : feedbacks) {
            fb.setAssignedFaculty(coordinator);
        }
        feedbackRepository.saveAll(feedbacks);
    }
}
