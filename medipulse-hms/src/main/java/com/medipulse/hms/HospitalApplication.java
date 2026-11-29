package com.medipulse.hms;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.sql.Connection;
import java.sql.DriverManager;

@SpringBootApplication
public class HospitalApplication {

    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(HospitalApplication.class);

        // If MySQL is not running (or the password is wrong) start with the built-in H2 database
        // instead of crashing, so the website always works. Set DB_FALLBACK=false to disable this.
        if (!profileChosen(args) && !"false".equalsIgnoreCase(env("DB_FALLBACK", "true")) && !mysqlReachable()) {
            System.out.println();
            System.out.println("[MediPulse] >>> Falling back to the built-in H2 database (data saved in ./data). <<<");
            System.out.println("[MediPulse] To use MySQL: start MySQL and set the password in application.properties.");
            System.out.println();
            app.setAdditionalProfiles("h2");
        }
        app.run(args);
    }

    private static boolean profileChosen(String[] args) {
        if (System.getProperty("spring.profiles.active") != null || System.getenv("SPRING_PROFILES_ACTIVE") != null) {
            return true;
        }
        for (String a : args) {
            if (a.startsWith("--spring.profiles.active")) return true;
        }
        return false;
    }

    private static boolean mysqlReachable() {
        String url = env("DB_URL",
                "jdbc:mysql://localhost:3306/hospital_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC");
        if (!url.startsWith("jdbc:mysql")) {
            return true; // some other database was configured: let Spring Boot handle it
        }
        try {
            DriverManager.setLoginTimeout(3);
            try (Connection ignored = DriverManager.getConnection(url, env("DB_USERNAME", "root"), env("DB_PASSWORD", "root"))) {
                System.out.println("[MediPulse] Connected to MySQL.");
                return true;
            }
        } catch (Exception e) {
            String msg = e.getMessage() == null ? e.toString() : e.getMessage().split("\n")[0];
            System.out.println("[MediPulse] MySQL not available: " + msg);
            return false;
        }
    }

    private static String env(String name, String def) {
        String v = System.getenv(name);
        return (v == null || v.isBlank()) ? def : v;
    }
}
