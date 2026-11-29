package com.medipulse.hms.repository;

import com.medipulse.hms.model.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface PatientRepository extends JpaRepository<Patient, Integer> {

    List<Patient> findByAdmissionDateBetween(LocalDate startDate, LocalDate endDate);

    List<Patient> findByAilmentContainingIgnoreCase(String ailment);

    List<Patient> findByAssignedDoctorIgnoreCase(String doctorName);

    /** Patient count grouped by doctor: each row is [doctorName, count]. */
    @Query("SELECT p.assignedDoctor, COUNT(p) FROM Patient p GROUP BY p.assignedDoctor ORDER BY COUNT(p) DESC, p.assignedDoctor ASC")
    List<Object[]> countPatientsByDoctor();
}
