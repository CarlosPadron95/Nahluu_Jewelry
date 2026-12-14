"""
Precio del envío de una cesta a un destino.

    quote = quote_shipping("FR", subtotal_cents=4200)
    quote.is_available  → True si alguna zona activa envía a Francia
    quote.price_cents   → lo que cuesta (0 si llega al envío gratis de su zona)

La usa la API de la cesta y, más adelante, el pago.
"""

from dataclasses import dataclass

from apps.core.i18n import translated

from .models import ShippingZone


@dataclass
class ShippingQuote:
    destination: str
    subtotal_cents: int
    # None si no se envía a ese destino
    zone: ShippingZone | None

    @property
    def is_available(self) -> bool:
        return self.zone is not None

    @property
    def price_cents(self) -> int | None:
        return self.zone.shipping_cents(self.subtotal_cents) if self.zone else None

    @property
    def is_free(self) -> bool:
        return self.price_cents == 0

    def as_dict(self, language: str) -> dict:
        """Los datos del envío tal y como los devuelve la API."""
        if not self.zone:
            return {"destination": self.destination, "available": False}
        return {
            "destination": self.destination,
            "available": True,
            "price_cents": self.price_cents,
            "is_free": self.is_free,
            "free_from_cents": self.zone.free_shipping_from_cents,
            "delivery_estimate": translated(self.zone, "delivery_estimate", language),
            "customs_notice": self.zone.customs_notice,
        }


def quote_shipping(destination: str, subtotal_cents: int) -> ShippingQuote:
    """Busca la zona activa del destino y calcula el envío para este subtotal."""
    zone = ShippingZone.objects.for_destination(destination)
    return ShippingQuote(destination=destination, subtotal_cents=subtotal_cents, zone=zone)
