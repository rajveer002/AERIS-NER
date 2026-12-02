from fastapi import APIRouter
from ..schemas.risk import RiskResponse

router = APIRouter()

@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "aeris-ner"}

@router.get("/api/v1/risk/demo", response_model=RiskResponse)
def demo_risk() -> RiskResponse:
    return RiskResponse(
        location_id="demo-zone-001",
        risk_score=34.0,
        risk_level="LOW",
        trend="stable",
        mode="DEMO",
        drivers=[
            {"name": "Rainfall accumulation", "value": 42.0, "unit": "mm/24h"},
            {"name": "Soil moisture", "value": 61.0, "unit": "%"},
            {"name": "Ground movement", "value": 2.1, "unit": "mm"},
        ],
        disclaimer="Synthetic demo only; hardcoded values, not measured conditions or a validated hazard assessment. Do not use for safety decisions.",
    )
