package com.example.demo.controller;

import com.example.demo.model.Department;
import com.example.demo.model.User;
import com.example.demo.model.AcademicYear;
import com.example.demo.repository.DepartmentRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.repository.AcademicYearRepository;
import com.example.demo.repository.FacultyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*") // CrossOrigin is handled globally, but local override ensures security settings
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private AcademicYearRepository academicYearRepository;

    @Autowired
    private FacultyRepository facultyRepository;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> request) {
        String username = request.get("username");
        String password = request.get("password");
        String role = request.get("role"); // "STUDENT" or "FACULTY"
        String fullName = request.get("fullName");
        String email = request.get("email");
        String rollNumber = request.get("rollNumber");
        String departmentIdStr = request.get("departmentId");
        String academicYearIdStr = request.get("academicYearId");
        String facultyIdStr = request.get("facultyId");

        if (username == null || username.trim().isEmpty() ||
            password == null || password.trim().isEmpty() ||
            role == null || role.trim().isEmpty() ||
            fullName == null || fullName.trim().isEmpty() ||
            email == null || email.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Missing required fields"));
        }

        if (userRepository.findByUsername(username).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username already exists"));
        }

        if (userRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email already registered"));
        }

        // Password strength validation: at least 8 characters, uppercase, lowercase, number, special character
        if (password.length() < 8) {
            return ResponseEntity.badRequest().body(Map.of("message", "Password must be at least 8 characters long"));
        }
        if (!password.matches(".*[A-Z].*")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Password must contain at least one uppercase letter"));
        }
        if (!password.matches(".*[a-z].*")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Password must contain at least one lowercase letter"));
        }
        if (!password.matches(".*\\d.*")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Password must contain at least one number"));
        }
        if (!password.matches(".*[!@#$%^&*(),.?\":{}|<>].*")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Password must contain at least one special character"));
        }

        User user = new User();
        user.setUsername(username);
        user.setPassword(password); // Simplified for demo (plain text)
        user.setRole(role.toUpperCase());
        user.setFullName(fullName);
        user.setEmail(email);

        if ("STUDENT".equalsIgnoreCase(role)) {
            if (rollNumber == null || rollNumber.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Roll number is required for Student role"));
            }
            if (userRepository.existsByRollNumber(rollNumber)) {
                return ResponseEntity.badRequest().body(Map.of("message", "Student with same registration/roll number is already registered"));
            }
            user.setRollNumber(rollNumber);

            if (departmentIdStr != null) {
                try {
                    Long deptId = Long.parseLong(departmentIdStr);
                    Optional<Department> deptOpt = departmentRepository.findById(deptId);
                    if (deptOpt.isPresent()) {
                        user.setDepartment(deptOpt.get());
                    } else {
                        return ResponseEntity.badRequest().body(Map.of("message", "Invalid department ID"));
                    }
                } catch (NumberFormatException e) {
                    return ResponseEntity.badRequest().body(Map.of("message", "Department ID must be a number"));
                }
            }

            if (academicYearIdStr != null) {
                try {
                    Long yrId = Long.parseLong(academicYearIdStr);
                    Optional<AcademicYear> yrOpt = academicYearRepository.findById(yrId);
                    if (yrOpt.isPresent()) {
                        user.setAcademicYear(yrOpt.get());
                    } else {
                        return ResponseEntity.badRequest().body(Map.of("message", "Invalid academic year ID"));
                    }
                } catch (NumberFormatException e) {
                    return ResponseEntity.badRequest().body(Map.of("message", "Academic year ID must be a number"));
                }
            }
        } else if ("FACULTY".equalsIgnoreCase(role)) {
            if (facultyIdStr == null || facultyIdStr.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Faculty ID (registration number) is required for Faculty role"));
            }
            try {
                Long facId = Long.parseLong(facultyIdStr);
                if (userRepository.existsByFacultyId(facId)) {
                    return ResponseEntity.badRequest().body(Map.of("message", "This faculty profile (Registration number) is already linked to another account"));
                }
                Optional<com.example.demo.model.Faculty> facOpt = facultyRepository.findById(facId);
                if (facOpt.isPresent()) {
                    com.example.demo.model.Faculty facultyProfile = facOpt.get();
                    
                    // Verify details match faculty database profile
                    if (!facultyProfile.getName().equalsIgnoreCase(fullName)) {
                        return ResponseEntity.badRequest().body(Map.of("message", "The provided name does not match the faculty record"));
                    }
                    if (!facultyProfile.getEmail().equalsIgnoreCase(email)) {
                        return ResponseEntity.badRequest().body(Map.of("message", "The provided email does not match the faculty record"));
                    }

                    user.setFaculty(facultyProfile);
                    user.setDepartment(facultyProfile.getDepartment());
                    user.setRollNumber(facultyIdStr); // Store faculty registration number in rollNumber column too
                } else {
                    return ResponseEntity.badRequest().body(Map.of("message", "Invalid Faculty ID / Registration number"));
                }
            } catch (NumberFormatException e) {
                return ResponseEntity.badRequest().body(Map.of("message", "Faculty ID must be a number"));
            }
        }

        User savedUser = userRepository.save(user);
        
        Map<String, Object> response = new HashMap<>();
        response.put("id", savedUser.getId());
        response.put("username", savedUser.getUsername());
        response.put("fullName", savedUser.getFullName());
        response.put("email", savedUser.getEmail());
        response.put("rollNumber", savedUser.getRollNumber());
        response.put("role", savedUser.getRole());
        if (savedUser.getDepartment() != null) {
            response.put("department", savedUser.getDepartment());
        }
        if (savedUser.getAcademicYear() != null) {
            response.put("academicYear", savedUser.getAcademicYear());
        }
        if (savedUser.getFaculty() != null) {
            response.put("faculty", savedUser.getFaculty());
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> request) {
        String usernameOrEmail = request.get("username") != null ? request.get("username") : request.get("usernameOrEmail");
        String password = request.get("password");

        if (usernameOrEmail == null || password == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Missing username/email or password"));
        }

        Optional<User> userOpt = userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail);
        if (userOpt.isEmpty() || !userOpt.get().getPassword().equals(password)) {
            return ResponseEntity.status(401).body(Map.of("message", "Invalid username/email or password"));
        }

        User user = userOpt.get();
        Map<String, Object> response = new HashMap<>();
        response.put("id", user.getId());
        response.put("username", user.getUsername());
        response.put("fullName", user.getFullName());
        response.put("email", user.getEmail());
        response.put("rollNumber", user.getRollNumber());
        response.put("role", user.getRole());
        if (user.getDepartment() != null) {
            response.put("department", user.getDepartment());
        }
        if (user.getAcademicYear() != null) {
            response.put("academicYear", user.getAcademicYear());
        }
        if (user.getFaculty() != null) {
            response.put("faculty", user.getFaculty());
        }
        return ResponseEntity.ok(response);
    }
}
