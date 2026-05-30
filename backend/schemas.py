from pydantic import BaseModel, EmailStr, field_validator
from datetime import date, datetime
from typing import Optional

class PatientBase(BaseModel):
    full_name: str
    email: EmailStr
    dob: date
    glucose: float
    haemoglobin: float
    cholesterol: float

    @field_validator("full_name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Full Name cannot be empty")
        if len(stripped) < 2:
            raise ValueError("Full Name must be at least 2 characters long")
        return stripped

    @field_validator("dob")
    @classmethod
    def validate_dob(cls, value: date) -> date:
        if value > date.today():
            raise ValueError("Date of Birth cannot be in the future")
        # Check if age is reasonably within human bounds (e.g., <= 120 years)
        if (date.today().year - value.year) > 120:
            raise ValueError("Please enter a realistic Date of Birth")
        return value

    @field_validator("glucose")
    @classmethod
    def validate_glucose(cls, value: float) -> float:
        if value <= 0:
            raise ValueError("Glucose level must be greater than 0")
        if value > 1000:
            raise ValueError("Glucose level is outside realistic clinical bounds (>1000 mg/dL)")
        return value

    @field_validator("haemoglobin")
    @classmethod
    def validate_haemoglobin(cls, value: float) -> float:
        if value <= 0:
            raise ValueError("Haemoglobin level must be greater than 0")
        if value > 30:
            raise ValueError("Haemoglobin level is outside realistic clinical bounds (>30 g/dL)")
        return value

    @field_validator("cholesterol")
    @classmethod
    def validate_cholesterol(cls, value: float) -> float:
        if value <= 0:
            raise ValueError("Cholesterol level must be greater than 0")
        if value > 1000:
            raise ValueError("Cholesterol level is outside realistic clinical bounds (>1000 mg/dL)")
        return value

class PatientCreate(PatientBase):
    pass

class PatientUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    dob: Optional[date] = None
    glucose: Optional[float] = None
    haemoglobin: Optional[float] = None
    cholesterol: Optional[float] = None

    @field_validator("full_name")
    @classmethod
    def validate_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        stripped = value.strip()
        if not stripped:
            raise ValueError("Full Name cannot be empty")
        if len(stripped) < 2:
            raise ValueError("Full Name must be at least 2 characters long")
        return stripped

    @field_validator("dob")
    @classmethod
    def validate_dob(cls, value: Optional[date]) -> Optional[date]:
        if value is None:
            return value
        if value > date.today():
            raise ValueError("Date of Birth cannot be in the future")
        if (date.today().year - value.year) > 120:
            raise ValueError("Please enter a realistic Date of Birth")
        return value

    @field_validator("glucose")
    @classmethod
    def validate_glucose(cls, value: Optional[float]) -> Optional[float]:
        if value is None:
            return value
        if value <= 0:
            raise ValueError("Glucose level must be greater than 0")
        if value > 1000:
            raise ValueError("Glucose level is outside realistic clinical bounds")
        return value

    @field_validator("haemoglobin")
    @classmethod
    def validate_haemoglobin(cls, value: Optional[float]) -> Optional[float]:
        if value is None:
            return value
        if value <= 0:
            raise ValueError("Haemoglobin level must be greater than 0")
        if value > 30:
            raise ValueError("Haemoglobin level is outside realistic clinical bounds")
        return value

    @field_validator("cholesterol")
    @classmethod
    def validate_cholesterol(cls, value: Optional[float]) -> Optional[float]:
        if value is None:
            return value
        if value <= 0:
            raise ValueError("Cholesterol level must be greater than 0")
        if value > 1000:
            raise ValueError("Cholesterol level is outside realistic clinical bounds")
        return value

class PatientResponse(PatientBase):
    id: int
    remarks: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True  # Pydantic v2 configuration to read ORM models
