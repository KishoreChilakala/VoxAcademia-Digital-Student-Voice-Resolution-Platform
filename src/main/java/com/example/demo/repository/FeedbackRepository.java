package com.example.demo.repository;

import com.example.demo.model.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {
    List<Feedback> findByStudentId(Long studentId);
    List<Feedback> findAllByOrderBySubmissionDateDesc();
    List<Feedback> findByFacultyIdOrderBySubmissionDateDesc(Long facultyId);
    List<Feedback> findByAssignedFacultyIdOrderBySubmissionDateDesc(Long assignedFacultyId);
    boolean existsByDepartmentId(Long departmentId);
    boolean existsByFacultyId(Long facultyId);
    boolean existsBySubject(String subject);
    List<Feedback> findByDepartmentIdAndFacultyIsNull(Long departmentId);
    List<Feedback> findByDepartmentIdAndFacultyIsNullAndSubmissionDateBetween(
        Long departmentId, java.time.LocalDateTime start, java.time.LocalDateTime end);
}
