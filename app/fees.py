
from decimal import Decimal, ROUND_HALF_UP


def calculate_transfer_fee(amount: Decimal) -> Decimal:
    """
    Calculate a 3% transfer fee with a minimum of USD 2.00.
    """
    amount = Decimal(str(amount))

    fee = amount * Decimal("0.03")

    if fee < Decimal("2.00"):
        fee = Decimal("2.00")

    return fee.quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )
