from typing import Literal
from pydantic import BaseModel, Field

RiskLevel = Literal["LOW", "MODERATE", "HIGH", "CRITICAL"]
Trend = Literal["falling", "stable", "rising"]

class Driver(BaseModel):
    name: str
    value: float
    unit: str

class RiskResponse(BaseModel):
    location_id: str
    risk_score: float = Field(ge=0, le=100)
    risk_level: RiskLevel
    trend: Trend
    mode: Literal["REAL", "DEMO", "OFFLINE"]
    drivers: list[Driver]
    disclaimer: str
