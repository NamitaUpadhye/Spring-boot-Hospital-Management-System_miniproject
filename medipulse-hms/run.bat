@echo off
cd /d "%~dp0"
echo ===== MediPulse HMS =====
echo Java in use:
java -version
echo.
echo Starting... open http://localhost:8080 when you see "Started HospitalApplication"
call mvnw.cmd clean spring-boot:run
pause
