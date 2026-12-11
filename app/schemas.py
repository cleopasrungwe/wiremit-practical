
from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class TransferCreate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    customer_id: int = Field(alias="customerId", gt=0)
    recipient_id: int = Field(alias="recipientId", gt=0)
    amount: Decimal = Field(
        ge=Decimal("10.00"),
        le=Decimal("1000.00"),
        max_digits=12,
        decimal_places=2,
    )


class TransferResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: int
    customer_id: int = Field(alias="customerId")
    recipient_id: int = Field(alias="recipientId")
    amount: Decimal
    fee: Decimal
    total: Decimal
    status: Literal["PENDING", "PAID", "FAILED", "CANCELLED"]
    created_at: datetime
