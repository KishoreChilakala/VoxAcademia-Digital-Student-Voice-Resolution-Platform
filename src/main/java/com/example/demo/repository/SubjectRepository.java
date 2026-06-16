package com.example.demo.repository;

import com.example.demo.model.Subject;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SubjectRepository extends JpaRepository<Subject, Long> {
    List<Subject> findByDepartmentId(Long departmentId);
    Optional<Subject> findByNameAndDepartmentId(String name, Long departmentId);
    boolean existsByDepartmentId(Long departmentId);
}
