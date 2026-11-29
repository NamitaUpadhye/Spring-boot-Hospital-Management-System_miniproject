package com.medipulse.hms.config;

import com.medipulse.hms.model.Patient;
import com.medipulse.hms.repository.PatientRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.LocalDate;
import java.util.List;

/** Inserts a few sample rows into the database the first time the app runs (table empty). */
@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seed(PatientRepository repo, @Value("${app.seed-data:true}") boolean enabled) {
        return args -> {
            if (!enabled || repo.count() > 0) return;
            LocalDate today = LocalDate.now();
            repo.saveAll(List.of(
                    p("Aarav Sharma", 34, "Male", today.minusDays(2), "Typhoid Fever", "Dr. Meera Iyer"),
                    p("Diya Patel", 27, "Female", today.minusDays(5), "Appendicitis", "Dr. Rohan Kulkarni"),
                    p("Rahul Verma", 58, "Male", today.minusDays(9), "Type 2 Diabetes", "Dr. Meera Iyer"),
                    p("Ananya Rao", 8, "Female", today.minusDays(1), "Viral Fever", "Dr. Sneha Nair"),
                    p("Kabir Singh", 45, "Male", today.minusDays(14), "Fractured Wrist", "Dr. Rohan Kulkarni"),
                    p("Meera Joshi", 72, "Female", today.minusDays(20), "Hypertension", "Dr. Arvind Shetty"),
                    p("Ishaan Gupta", 19, "Male", today.minusDays(3), "Dengue Fever", "Dr. Sneha Nair"),
                    p("Saanvi Reddy", 36, "Female", today.minusDays(7), "Migraine", "Dr. Arvind Shetty")
            ));
        };
    }

    private Patient p(String name, int age, String gender, LocalDate date, String ailment, String doctor) {
        Patient p = new Patient();
        p.setPatientName(name);
        p.setAge(age);
        p.setGender(gender);
        p.setAdmissionDate(date);
        p.setAilment(ailment);
        p.setAssignedDoctor(doctor);
        return p;
    }
}
