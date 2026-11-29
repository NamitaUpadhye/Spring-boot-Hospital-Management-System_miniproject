package com.medipulse.hms.controller;

import com.medipulse.hms.dto.DoctorCountDTO;
import com.medipulse.hms.dto.PatientDTO;
import com.medipulse.hms.service.PatientService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/patients")
public class PatientController {

    private final PatientService service;

    public PatientController(PatientService service) {
        this.service = service;
    }

    // ---------- CRUD ----------

    @PostMapping
    public ResponseEntity<PatientDTO> add(@Valid @RequestBody PatientDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addPatient(dto));
    }

    @GetMapping
    public ResponseEntity<List<PatientDTO>> getAll() {
        return ResponseEntity.ok(service.getAllPatients());
    }

    @GetMapping("/{patientId}")
    public ResponseEntity<PatientDTO> getById(@PathVariable Integer patientId) {
        return ResponseEntity.ok(service.getPatientById(patientId));
    }

    @PutMapping("/{patientId}")
    public ResponseEntity<PatientDTO> update(@PathVariable Integer patientId,
                                             @Valid @RequestBody PatientDTO dto) {
        return ResponseEntity.ok(service.updatePatient(patientId, dto));
    }

    @DeleteMapping("/{patientId}")
    public ResponseEntity<Void> delete(@PathVariable Integer patientId) {
        service.deletePatient(patientId);
        return ResponseEntity.noContent().build();
    }

    // ---------- Reports ----------

    @GetMapping("/reports/admissions")
    public ResponseEntity<List<PatientDTO>> admissions(
            @RequestParam("start") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam("end") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(service.getPatientsByAdmissionDates(start, end));
    }

    @GetMapping("/reports/ailment")
    public ResponseEntity<List<PatientDTO>> ailment(@RequestParam("ailment") String ailment) {
        return ResponseEntity.ok(service.getPatientsByAilment(ailment));
    }

    @GetMapping("/reports/doctor")
    public ResponseEntity<List<PatientDTO>> doctor(@RequestParam("doctor") String doctor) {
        return ResponseEntity.ok(service.getPatientsByDoctor(doctor));
    }

    /** Aggregate summary: patient count grouped by doctor. */
    @GetMapping("/reports/doctor-counts")
    public ResponseEntity<List<DoctorCountDTO>> doctorCounts() {
        return ResponseEntity.ok(service.getPatientCountByDoctor());
    }
}
