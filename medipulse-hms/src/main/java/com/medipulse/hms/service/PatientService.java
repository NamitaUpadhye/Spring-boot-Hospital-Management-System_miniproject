package com.medipulse.hms.service;

import com.medipulse.hms.dto.DoctorCountDTO;
import com.medipulse.hms.dto.PatientDTO;

import java.time.LocalDate;
import java.util.List;

public interface PatientService {

    PatientDTO addPatient(PatientDTO dto);

    List<PatientDTO> getAllPatients();

    PatientDTO getPatientById(Integer patientId);

    PatientDTO updatePatient(Integer patientId, PatientDTO dto);

    void deletePatient(Integer patientId);

    List<PatientDTO> getPatientsByAdmissionDates(LocalDate start, LocalDate end);

    List<PatientDTO> getPatientsByAilment(String ailment);

    List<PatientDTO> getPatientsByDoctor(String doctor);

    List<DoctorCountDTO> getPatientCountByDoctor();
}
