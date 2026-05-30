import os
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date

# Import local backend modules
from backend.database import engine, get_db
from backend.models import Base, Patient
from backend.schemas import PatientCreate, PatientUpdate, PatientResponse
from backend.ml_model import MLHealthAnalyzer

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="HealthPredict AI Dashboard",
    description="Basic Health Prediction Application using patient blood test results and a custom ML Health Analyzer.",
    version="1.0.0"
)

# Enable CORS for development flexibility
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Endpoints

@app.post("/api/patients", response_model=PatientResponse, status_code=status.HTTP_201_CREATED)
def create_patient(patient_in: PatientCreate, db: Session = Depends(get_db)):
    # 1. Check if email is already registered
    existing_patient = db.query(Patient).filter(Patient.email == patient_in.email).first()
    if existing_patient:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Patient with email '{patient_in.email}' is already registered."
        )
    
    # 2. Run custom AI/ML model to generate remarks
    remarks = MLHealthAnalyzer.analyze_metrics(
        glucose=patient_in.glucose,
        haemoglobin=patient_in.haemoglobin,
        cholesterol=patient_in.cholesterol
    )

    # 3. Create database record
    db_patient = Patient(
        full_name=patient_in.full_name,
        email=patient_in.email,
        dob=patient_in.dob,
        glucose=patient_in.glucose,
        haemoglobin=patient_in.haemoglobin,
        cholesterol=patient_in.cholesterol,
        remarks=remarks
    )
    
    db.add(db_patient)
    db.commit()
    db.refresh(db_patient)
    return db_patient

@app.get("/api/patients", response_model=List[PatientResponse])
def get_patients(search: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Patient)
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            (Patient.full_name.like(search_filter)) | 
            (Patient.email.like(search_filter))
        )
    return query.order_by(Patient.created_at.desc()).all()

@app.get("/api/patients/{patient_id}", response_model=PatientResponse)
def get_patient(patient_id: int, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient with ID {patient_id} not found."
        )
    return patient

@app.put("/api/patients/{patient_id}", response_model=PatientResponse)
def update_patient(patient_id: int, patient_in: PatientUpdate, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient with ID {patient_id} not found."
        )
    
    # Check email uniqueness if email is being updated
    if patient_in.email and patient_in.email != patient.email:
        email_check = db.query(Patient).filter(Patient.email == patient_in.email).first()
        if email_check:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Email '{patient_in.email}' is already taken by another patient."
            )
            
    # Track if blood test values changed to re-run AI evaluation
    blood_test_changed = False
    
    update_data = patient_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field in ["glucose", "haemoglobin", "cholesterol"] and getattr(patient, field) != value:
            blood_test_changed = True
        setattr(patient, field, value)
        
    # Re-evaluate remarks if necessary
    if blood_test_changed:
        patient.remarks = MLHealthAnalyzer.analyze_metrics(
            glucose=patient.glucose,
            haemoglobin=patient.haemoglobin,
            cholesterol=patient.cholesterol
        )
        
    db.commit()
    db.refresh(patient)
    return patient

@app.delete("/api/patients/{patient_id}", status_code=status.HTTP_200_OK)
def delete_patient(patient_id: int, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient with ID {patient_id} not found."
        )
    db.delete(patient)
    db.commit()
    return {"message": f"Patient with ID {patient_id} successfully deleted."}

# Setup Frontend static serving
# Ensure frontend directory exists
os.makedirs("frontend", exist_ok=True)

# Route to serve landing index.html at root
@app.get("/")
def serve_index():
    index_path = os.path.join("frontend", "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return {"message": "Welcome to HealthPredict AI API. Frontend index.html not found yet. Write frontend files to see the UI."}

# Mount rest of frontend static files
app.mount("/", StaticFiles(directory="frontend", html=True), name="frontend")

if __name__ == "__main__":
    import uvicorn
    # Automatically start uvicorn when running file directly
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
