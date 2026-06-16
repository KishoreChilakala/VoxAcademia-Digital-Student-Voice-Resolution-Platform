package com.example.demo.repository;

import com.example.demo.model.FacilityAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface FacilityAssignmentRepository extends JpaRepository<FacilityAssignment, Long> {
    List<FacilityAssignment> findByDepartmentId(Long departmentId);
    Optional<FacilityAssignment> findByDepartmentIdAndAssignmentDate(Long departmentId, LocalDate assignmentDate);
}
