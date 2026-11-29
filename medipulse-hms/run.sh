#!/bin/sh
cd "$(dirname "$0")"
echo "===== MediPulse HMS ====="
java -version
echo "Starting... open http://localhost:8080 when you see 'Started HospitalApplication'"
./mvnw clean spring-boot:run
