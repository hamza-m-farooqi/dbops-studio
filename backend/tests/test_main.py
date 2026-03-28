from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_signup():
    # Only test missing data to avoid polluting the local db with duplicates since we don't have test db setup yet
    response = client.post(
        "/signup",
        json={"email": "", "password": "", "org_name": "", "confirm_password": ""}
    )
    # Pydantic validation should fail
    assert response.status_code == 422

def test_login_fail():
    response = client.post(
        "/auth/login",
        json={"email": "not_an_email@example.com", "password": "wrongpassword"}
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "Incorrect email or password"
