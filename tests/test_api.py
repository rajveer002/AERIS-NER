from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_health() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_demo_risk() -> None:
    response = client.get("/api/v1/risk/demo")
    assert response.status_code == 200
    body = response.json()
    assert 0 <= body["risk_score"] <= 100
    assert body["mode"] == "DEMO"
