package com.example.demo.repository;

import com.example.demo.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    Optional<User> findByRollNumber(String rollNumber);
    Optional<User> findByUsernameOrEmail(String username, String email);
    boolean existsByDepartmentId(Long departmentId);
    boolean existsByAcademicYearId(Long academicYearId);
    boolean existsByFacultyId(Long facultyId);
    boolean existsByRollNumber(String rollNumber);
    boolean existsByEmail(String email);
}
