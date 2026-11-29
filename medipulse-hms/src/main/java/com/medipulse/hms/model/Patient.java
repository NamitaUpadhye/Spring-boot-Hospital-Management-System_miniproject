package com.medipulse.hms.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "Patients")
public class Patient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "PatientID")
    private Integer patientId;

    @Column(name = "PatientName", nullable = false, length = 100)
    private String patientName;

    @Column(name = "Age", nullable = false)
    private Integer age;

    @Column(name = "Gender", nullable = false, length = 10)
    private String gender;

    @Column(name = "AdmissionDate", nullable = false)
    private LocalDate admissionDate;

    @Column(name = "Ailment", nullable = false, length = 255)
    private String ailment;

    @Column(name = "AssignedDoctor", nullable = false, length = 100)
    private String assignedDoctor;

    public Patient() {}

    public Integer getPatientId() { return patientId; }
    public void setPatientId(Integer patientId) { this.patientId = patientId; }
    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }
    public Integer getAge() { return age; }
    public void setAge(Integer age) { this.age = age; }
    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }
    public LocalDate getAdmissionDate() { return admissionDate; }
    public void setAdmissionDate(LocalDate admissionDate) { this.admissionDate = admissionDate; }
    public String getAilment() { return ailment; }
    public void setAilment(String ailment) { this.ailment = ailment; }
    public String getAssignedDoctor() { return assignedDoctor; }
    public void setAssignedDoctor(String assignedDoctor) { this.assignedDoctor = assignedDoctor; }
}
