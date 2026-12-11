
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.fees import calculate_transfer_fee
from app.models import Customer, Recipient, Transfer
from app.schemas import TransferCreate, TransferResponse

router = APIRouter(tags=["Transfers"])


@router.post(
    "/transfers",
    response_model=TransferResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_transfer(
    transfer_data: TransferCreate,
    db: Session = Depends(get_db),
):
    customer = db.get(Customer, transfer_data.customer_id)

    if customer is None:
        raise HTTPException(
            status_code=400,
            detail="Customer does not exist",
        )

    recipient = db.scalar(
        select(Recipient).where(
            Recipient.id == transfer_data.recipient_id,
            Recipient.customer_id == transfer_data.customer_id,
        )
    )

    if recipient is None:
        raise HTTPException(
            status_code=400,
            detail="Recipient does not belong to this customer or does not exist",
        )

    amount = transfer_data.amount
    fee = calculate_transfer_fee(amount)
    total = amount + fee

    transfer = Transfer(
        customer_id=transfer_data.customer_id,
        recipient_id=transfer_data.recipient_id,
        amount=amount,
        fee=fee,
        total=total,
        status="PENDING",
    )

    db.add(transfer)
    db.commit()
    db.refresh(transfer)

    return transfer


@router.get(
    "/transfers/{transfer_id}",
    response_model=TransferResponse,
)
def get_transfer(
    transfer_id: int,
    db: Session = Depends(get_db),
):
    transfer = db.get(Transfer, transfer_id)

    if transfer is None:
        raise HTTPException(
            status_code=404,
            detail="Transfer not found",
        )

    return transfer


@router.patch(
    "/transfers/{transfer_id}/cancel",
    response_model=TransferResponse,
)
def cancel_transfer(
    transfer_id: int,
    db: Session = Depends(get_db),
):
    transfer = db.get(Transfer, transfer_id)

    if transfer is None:
        raise HTTPException(
            status_code=404,
            detail="Transfer not found",
        )

    if transfer.status != "PENDING":
        raise HTTPException(
            status_code=409,
            detail="Only PENDING transfers can be cancelled",
        )

    transfer.status = "CANCELLED"
    db.commit()
    db.refresh(transfer)

    return transfer


@router.get(
    "/customers/{customer_id}/transfers",
    response_model=list[TransferResponse],
)
def list_customer_transfers(
    customer_id: int,
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
):
    customer = db.get(Customer, customer_id)

    if customer is None:
        raise HTTPException(
            status_code=404,
            detail="Customer not found",
        )

    valid_statuses = {"PENDING", "PAID", "FAILED", "CANCELLED"}

    if status_filter is not None and status_filter not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid status filter",
        )

    query = select(Transfer).where(
        Transfer.customer_id == customer_id
    )

    if status_filter is not None:
        query = query.where(Transfer.status == status_filter)

    query = query.order_by(Transfer.created_at.desc())

    return list(db.scalars(query).all())
