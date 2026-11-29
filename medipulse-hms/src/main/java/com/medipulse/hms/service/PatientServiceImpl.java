package com.medipulse.hms.service;

import com.medipulse.hms.dto.DoctorCountDTO;
import com.medipulse.hms.dto.PatientDTO;
import com.medipulse.hms.exception.InvalidPatientException;
import com.medipulse.hms.exception.ResourceNotFoundException;
import com.medipulse.hms.model.Patient;
import com.medipulse.hms.repository.PatientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class PatientServiceImpl implements PatientService {

    private final PatientRepository repository;

    public PatientServiceImpl(PatientRepository repository) {
        this.repository = repository;
    }

    // ---------- CRUD ----------

    @Override
    public PatientDTO addPatient(PatientDTO dto) {
        validate(dto);
        Patient patient = new Patient();
        copy(dto, patient);
        return toDto(repository.save(patient));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PatientDTO> getAllPatients() {
        return repository.findAll().stream()
                .sorted((a, b) -> b.getPatientId().compareTo(a.getPatientId()))
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public PatientDTO getPatientById(Integer patientId) {
        return toDto(find(patientId));
    }

    @Override
    public PatientDTO updatePatient(Integer patientId, PatientDTO dto) {
        validate(dto);
        Patient patient = find(patientId);
        copy(dto, patient);
        return toDto(repository.save(patient));
    }

    @Override
    public void deletePatient(Integer patientId) {
        repository.delete(find(patientId));
    }

    // ---------- Reports ----------

    @Override
    @Transactional(readOnly = true)
    public List<PatientDTO> getPatientsByAdmissionDates(LocalDate start, LocalDate end) {
        if (start == null || end == null) {
            throw new InvalidPatientException("Both start and end dates are required");
        }
        if (start.isAfter(end)) {
            throw new InvalidPatientException("Start date must not be after end date");
        }
        return toDtos(repository.findByAdmissionDateBetween(start, end));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PatientDTO> getPatientsByAilment(String ailment) {
        if (isBlank(ailment)) {
            throw new InvalidPatientException("Ailment keyword must not be empty");
        }
        return toDtos(repository.findByAilmentContainingIgnoreCase(ailment.trim()));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PatientDTO> getPatientsByDoctor(String doctor) {
        if (isBlank(doctor)) {
            throw new InvalidPatientException("Doctor name must not be empty");
        }
        return toDtos(repository.findByAssignedDoctorIgnoreCase(doctor.trim()));
    }

    @Override
    @Transactional(readOnly = true)
    public List<DoctorCountDTO> getPatientCountByDoctor() {
        return repository.countPatientsByDoctor().stream()
                .map(row -> new DoctorCountDTO((String) row[0], ((Number) row[1]).longValue()))
                .collect(Collectors.toList());
    }

    // ---------- Helpers ----------

    private void validate(PatientDTO dto) {
        if (dto == null) throw new InvalidPatientException("Patient data is required");
        if (isBlank(dto.getPatientName())) throw new InvalidPatientException("Patient name is required");
        if (dto.getAge() == null || dto.getAge() < 0 || dto.getAge() > 120) {
            throw new InvalidPatientException("Age must be between 0 and 120");
        }
        if (isBlank(dto.getGender())) throw new InvalidPatientException("Gender is required");
        if (dto.getAdmissionDate() == null) throw new InvalidPatientException("Admission date is required");
        if (isBlank(dto.getAilment())) throw new InvalidPatientException("Ailment must not be empty");
        if (isBlank(dto.getAssignedDoctor())) throw new InvalidPatientException("Assigned doctor must not be empty");
    }

    private Patient find(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with id " + id));
    }

    private void copy(PatientDTO dto, Patient p) {
        p.setPatientName(dto.getPatientName().trim());
        p.setAge(dto.getAge());
        p.setGender(dto.getGender().trim());
        p.setAdmissionDate(dto.getAdmissionDate());
        p.setAilment(dto.getAilment().trim());
        p.setAssignedDoctor(dto.getAssignedDoctor().trim());
    }

    private PatientDTO toDto(Patient p) {
        PatientDTO dto = new PatientDTO();
        dto.setPatientId(p.getPatientId());
        dto.setPatientName(p.getPatientName());
        dto.setAge(p.getAge());
        dto.setGender(p.getGender());
        dto.setAdmissionDate(p.getAdmissionDate());
        dto.setAilment(p.getAilment());
        dto.setAssignedDoctor(p.getAssignedDoctor());
        return dto;
    }

    private List<PatientDTO> toDtos(List<Patient> list) {
        return list.stream().map(this::toDto).collect(Collectors.toList());
    }

    private boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }
}
