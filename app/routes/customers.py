from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Customer, Recipient

router = APIRouter(tags=["Customers"])


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    first_name: str
    last_name: str
    email: str


class RecipientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int
    first_name: str
    last_name: str
    phone: str


@router.get("/customers", response_model=list[CustomerResponse])
def get_customers(db: Session = Depends(get_db)):
    statement = select(Customer).order_by(Customer.id)
    return db.scalars(statement).all()


@router.get(
    "/customers/{customer_id}/recipients",
    response_model=list[RecipientResponse],
)
def get_customer_recipients(
    customer_id: int,
    db: Session = Depends(get_db),
):
    customer = db.get(Customer, customer_id)

    if customer is None:
        raise HTTPException(
            status_code=404,
            detail="Customer not found",
        )

    statement = (
        select(Recipient)
        .where(Recipient.customer_id == customer_id)
        .order_by(Recipient.id)
    )

    return db.scalars(statement).all()