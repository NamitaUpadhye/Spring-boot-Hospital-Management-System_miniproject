package com.medipulse.hms.dto;

public class DoctorCountDTO {
    private String doctor;
    private long count;

    public DoctorCountDTO() {}

    public DoctorCountDTO(String doctor, long count) {
        this.doctor = doctor;
        this.count = count;
    }

    public String getDoctor() { return doctor; }
    public void setDoctor(String doctor) { this.doctor = doctor; }
    public long getCount() { return count; }
    public void setCount(long count) { this.count = count; }
}
