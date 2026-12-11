
import pytest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import get_db
from app.main import app
from app.models import Base, Customer, Recipient


@pytest.fixture
def client():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    Base.metadata.create_all(bind=test_engine)

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )

    db = TestingSessionLocal()

    customer = Customer(
        first_name="Test",
        last_name="Customer",
        email="test@example.com",
    )
    db.add(customer)
    db.flush()

    recipient = Recipient(
        customer_id=customer.id,
        first_name="Test",
        last_name="Recipient",
        phone="+263771234567",
    )
    db.add(recipient)
    db.commit()
    db.close()

    def override_get_db():
        test_db = TestingSessionLocal()
        try:
            yield test_db
        finally:
            test_db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


def test_create_transfer(client):
    response = client.post(
        "/transfers",
        json={
            "customerId": 1,
            "recipientId": 1,
            "amount": 100.00,
        },
    )

    assert response.status_code == 201
    assert response.json()["fee"] == "3.00"
    assert response.json()["total"] == "103.00"
    assert response.json()["status"] == "PENDING"


def test_invalid_amount_returns_400(client):
    response = client.post(
        "/transfers",
        json={
            "customerId": 1,
            "recipientId": 1,
            "amount": 5.00,
        },
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid input"


def test_cancel_transfer(client):
    create_response = client.post(
        "/transfers",
        json={
            "customerId": 1,
            "recipientId": 1,
            "amount": 100.00,
        },
    )

    transfer_id = create_response.json()["id"]

    cancel_response = client.patch(
        f"/transfers/{transfer_id}/cancel"
    )

    assert cancel_response.status_code == 200
    assert cancel_response.json()["status"] == "CANCELLED"

    second_cancel = client.patch(
        f"/transfers/{transfer_id}/cancel"
    )

    assert second_cancel.status_code == 409


def test_customer_transfer_status_filter(client):
    create_response = client.post(
        "/transfers",
        json={
            "customerId": 1,
            "recipientId": 1,
            "amount": 50.00,
        },
    )

    transfer_id = create_response.json()["id"]

    client.patch(f"/transfers/{transfer_id}/cancel")

    response = client.get(
        "/customers/1/transfers?status=CANCELLED"
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["status"] == "CANCELLED"
