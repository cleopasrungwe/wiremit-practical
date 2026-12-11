
from decimal import Decimal

import pytest

from app.fees import calculate_transfer_fee


@pytest.mark.parametrize(
    "amount, expected_fee",
    [
        (Decimal("10.00"), Decimal("2.00")),
        (Decimal("50.00"), Decimal("2.00")),
        (Decimal("66.67"), Decimal("2.00")),
        (Decimal("100.00"), Decimal("3.00")),
        (Decimal("1000.00"), Decimal("30.00")),
    ],
)
def test_calculate_transfer_fee(amount, expected_fee):
    assert calculate_transfer_fee(amount) == expected_fee


def test_fee_is_never_below_two_dollars():
    assert calculate_transfer_fee(Decimal("10.00")) >= Decimal("2.00")


def test_fee_returns_decimal():
    result = calculate_transfer_fee(Decimal("100.00"))

    assert isinstance(result, Decimal)
