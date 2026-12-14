"""
Zonas de envío.

Cada zona junta varios destinos con el mismo precio y plazo. Por ejemplo:
    «Canarias»        → ES-CN
    «Unión Europea»   → FR, DE, IT, ES, ES-IB...
    «Resto del mundo» → US, GB, CH...

Se crean y se cambian desde el panel. Un destino solo puede estar en una zona activa.
Los precios se guardan en céntimos (ver apps/core/money.py).
"""

from django.contrib.postgres.fields import ArrayField
from django.core.exceptions import ValidationError
from django.db import models

from apps.core.money import format_euros

from .destinations import destination_name, is_valid_destination


class ShippingZoneQuerySet(models.QuerySet):
    def active(self):
        return self.filter(is_active=True)

    def for_destination(self, destination: str):
        """La zona activa que incluye este destino (o None)."""
        return self.active().filter(destinations__contains=[destination]).first()


class ShippingZone(models.Model):
    name = models.CharField(
        "nombre",
        max_length=80,
        help_text="Solo se ve en el panel. Por ejemplo: «Unión Europea».",
    )
    destinations = ArrayField(
        models.CharField(max_length=5),
        verbose_name="destinos",
        help_text="Países (y partes de España) a los que se envía con este precio.",
    )
    price_cents = models.PositiveIntegerField("precio del envío (céntimos)")
    free_shipping_from_cents = models.PositiveIntegerField(
        "envío gratis desde (céntimos)",
        null=True,
        blank=True,
        help_text="Vacío: esta zona no tiene envío gratis.",
    )
    delivery_estimate_es = models.CharField(
        "plazo de entrega (español)",
        max_length=60,
        blank=True,
        help_text="Lo ve el cliente al pagar. Por ejemplo: «3–5 días laborables».",
    )
    delivery_estimate_en = models.CharField(
        "plazo de entrega (inglés)",
        max_length=60,
        blank=True,
        help_text="Por ejemplo: «3–5 business days».",
    )
    customs_notice = models.BooleanField(
        "avisar de aduanas",
        default=False,
        help_text=(
            "Si está marcado, antes de pagar se avisa al cliente de que puede tener "
            "que pagar impuestos o aranceles al recibir el paquete."
        ),
    )
    is_active = models.BooleanField(
        "activa",
        default=True,
        help_text="Desmárcala para dejar de enviar a estos destinos sin borrar la zona.",
    )
    created_at = models.DateTimeField("creada", auto_now_add=True)
    updated_at = models.DateTimeField("modificada", auto_now=True)

    objects = ShippingZoneQuerySet.as_manager()

    class Meta:
        verbose_name = "zona de envío"
        verbose_name_plural = "zonas de envío"
        ordering = ["name"]

    def __str__(self):
        return self.name

    def clean(self):
        """Comprobaciones antes de guardar desde el panel."""
        destinations = self.destinations or []
        if not destinations:
            raise ValidationError({"destinations": "Elige al menos un destino."})

        unknown = [code for code in destinations if not is_valid_destination(code)]
        if unknown:
            raise ValidationError(
                {"destinations": f"Destinos que no existen: {', '.join(unknown)}"}
            )

        # Un destino solo puede estar en una zona activa: si no, no sabríamos qué precio cobrar
        if self.is_active:
            others = ShippingZone.objects.active().filter(destinations__overlap=destinations)
            if self.pk:
                others = others.exclude(pk=self.pk)
            for other in others:
                repeated = sorted(set(destinations) & set(other.destinations))
                names = ", ".join(destination_name(code) for code in repeated)
                raise ValidationError(
                    {"destinations": f"Ya están en la zona activa «{other.name}»: {names}."}
                )

    def shipping_cents(self, subtotal_cents: int) -> int:
        """Lo que cuesta el envío para una cesta de este subtotal (0 si es gratis)."""
        if (
            self.free_shipping_from_cents is not None
            and subtotal_cents >= self.free_shipping_from_cents
        ):
            return 0
        return self.price_cents

    @property
    def price_display(self) -> str:
        return format_euros(self.price_cents)
