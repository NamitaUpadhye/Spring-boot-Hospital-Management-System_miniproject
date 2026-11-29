-- Optional: Hibernate (ddl-auto=update) creates this automatically.
CREATE DATABASE IF NOT EXISTS hospital_db;
USE hospital_db;

CREATE TABLE IF NOT EXISTS Patients (
    PatientID      INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
    PatientName    VARCHAR(100) NOT NULL,
    Age            INT          NOT NULL,
    Gender         VARCHAR(10)  NOT NULL,
    AdmissionDate  DATE         NOT NULL,
    Ailment        VARCHAR(255) NOT NULL,
    AssignedDoctor VARCHAR(100) NOT NULL
);
