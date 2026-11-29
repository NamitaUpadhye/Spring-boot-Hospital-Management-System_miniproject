# MediPulse HMS - Hospital Management System REST API

Spring Boot 3 (Java 17) + Spring Data JPA + MySQL, with an animated HTML5 / Bootstrap 5 / Vanilla JS (fetch) frontend
served from `src/main/resources/static/`.

## Architecture (4 layers)
| Layer | Classes |
|-------|---------|
| 1. Presentation (REST) | `PatientController`, `GlobalExceptionHandler`, `static/index.html`, `css/style.css`, `js/app.js` |
| 2. Business logic | `PatientService`, `PatientServiceImpl` (age 0-120, non-empty ailment/doctor, patients-per-doctor count) |
| 3. Persistence | `Patient` (@Entity), `PatientRepository` (JpaRepository) |
| 4. Database | MySQL table `Patients` (see `docs/schema.sql`) |

Custom queries: `findByAdmissionDateBetween`, `findByAilmentContainingIgnoreCase`, `findByAssignedDoctorIgnoreCase`.

## Requirements
- **JDK 17 or 21** (Java 21 recommended). Do NOT use Java 25 with this project.
- Internet connection (first run downloads Maven + libraries; the browser loads Bootstrap from a CDN)
- MySQL 8 is optional: if it is not running, the app automatically uses a built-in H2 database

Maven does **not** need to be installed: the project includes the Maven Wrapper (`mvnw`).

## Quick start (Windows)
1. Extract the zip.
2. Double-click **run.bat** (or in Command Prompt: `cd medipulse-hms` then `mvnw.cmd clean spring-boot:run`).
3. Wait for `Started HospitalApplication`, then open **http://localhost:8080**.

Mac / Linux: `./run.sh`

## Database
- **MySQL (default):** the database `hospital_db` is created automatically. Default login is user `root`, password `root`.
  Change it in `src/main/resources/application.properties` or with environment variables `DB_USERNAME`, `DB_PASSWORD`, `DB_URL`.
- **Automatic fallback:** if MySQL cannot be reached, the console prints the reason and the app starts with the built-in
  H2 database (saved in the `data` folder). Set `DB_FALLBACK=false` to disable this and force MySQL.
- Force H2 manually: `mvnw.cmd clean spring-boot:run -Dspring-boot.run.profiles=h2`
- Sample patients are inserted on the first run when the table is empty (`app.seed-data=false` disables this).

## Build a jar
```
mvnw.cmd clean package
java -jar target/medipulse-hms-1.0.0.jar
```

## Postman
Import both files from `docs/postman/` (Postman > Import):
- `MediPulse-HMS.postman_collection.json` - 10 working requests (POST, GET, PUT, DELETE and the reports), plus 12 validation / 404 error cases, each with automatic tests
- `MediPulse-HMS-Local.postman_environment.json` - `baseUrl` = http://localhost:8080 (select it in the top-right environment dropdown)

Start the server first. Run folder **1. CRUD Operations** in order (or use the Collection Runner); the POST request saves the new patient id for the GET, PUT and DELETE requests.

## Troubleshooting
| Problem | Fix |
|---------|-----|
| `UnsupportedClassVersionError ... class file version 69.0` | Code was compiled with Java 25 but run with older Java. Use JDK 21 everywhere (see below), delete the `target` folder, run again. |
| `Cannot connect to the server` in the page | The Spring Boot server is not running. Start it with `run.bat` and wait for `Started HospitalApplication`. |
| `JAVA_HOME ... not defined correctly` | Set `JAVA_HOME` to your JDK 21 folder, e.g. `C:\Program Files\Eclipse Adoptium\jdk-21.0.13.9-hotspot`, then open a new Command Prompt. |
| `Port 8080 was already in use` | Close the other program, or run with `-Dspring-boot.run.arguments=--server.port=9090`. |
| `Access denied for user 'root'` | Wrong MySQL password: update `application.properties` (the app falls back to H2 meanwhile). |
| Page looks unstyled | Browser needs internet for the Bootstrap CDN. |

**IDE users:** set the Project SDK / JRE to 21 (IntelliJ: File > Project Structure; Eclipse: Window > Preferences > Java > Installed JREs;
VS Code: "Java: Configure Java Runtime"), then reload the Maven project and delete `target`.

## REST API
| Operation | Method | Path | Input | Output | Status |
|-----------|--------|------|-------|--------|--------|
| PatientAdd | POST | /api/v1/patients | Body: PatientDTO | PatientDTO | 201 |
| PatientDisplay | GET | /api/v1/patients | - | List<PatientDTO> | 200 |
| PatientGetById | GET | /api/v1/patients/{patientId} | Path | PatientDTO | 200 |
| PatientUpdate | PUT | /api/v1/patients/{patientId} | Path + Body | PatientDTO | 200 |
| PatientDelete | DELETE | /api/v1/patients/{patientId} | Path | - | 204 |
| Rep: Dates | GET | /api/v1/patients/reports/admissions | `start`, `end` (yyyy-MM-dd) | List<PatientDTO> | 200 |
| Rep: Ailment | GET | /api/v1/patients/reports/ailment | `ailment` | List<PatientDTO> | 200 |
| Rep: Doctor | GET | /api/v1/patients/reports/doctor | `doctor` | List<PatientDTO> | 200 |
| Summary | GET | /api/v1/patients/reports/doctor-counts | - | [{doctor, count}] | 200 |

Errors return JSON: `{ timestamp, status, error, message, fieldErrors? }` with 400 (validation) or 404 (not found).

### Sample requests
```
curl -X POST http://localhost:8080/api/v1/patients -H "Content-Type: application/json" \
  -d '{"patientName":"Neha Kulkarni","age":29,"gender":"Female","admissionDate":"2026-11-27","ailment":"Asthma","assignedDoctor":"Dr. Sneha Nair"}'

curl http://localhost:8080/api/v1/patients
curl "http://localhost:8080/api/v1/patients/reports/admissions?start=2026-11-01&end=2026-11-30"
curl "http://localhost:8080/api/v1/patients/reports/ailment?ailment=fever"
curl "http://localhost:8080/api/v1/patients/reports/doctor?doctor=Dr.%20Meera%20Iyer"
```

## UI features
- Animated gradient background, floating medical icons, heartbeat logo, live ECG line, count-up stats
- Add/Edit modal with client-side validation, delete confirmation modal, toast messages
- Report tabs for Admission Dates, Ailment and Doctor, plus quick search
- Click any GET / POST / PUT / DELETE button in the endpoint table to try that request live and see the status and JSON response
- Doctor workload bars (patients grouped by doctor); click a bar to open that doctor's report

## Troubleshooting
- **Access denied for user 'root'**: update the MySQL password in `application.properties`.
- **Port 8080 busy**: change `server.port`.
- **Page looks unstyled**: the browser needs internet for the Bootstrap CDN.
