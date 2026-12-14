"""
python manage.py crear_zonas_de_prueba

Crea cuatro zonas de envío DE PRUEBA para poder probar la tienda en tu ordenador.
Sus precios (1, 2, 3 y 4 €) y plazos son inventados: todas se llaman «PRUEBA · ...»
para que nadie las confunda con las de verdad.

Solo funciona con DJANGO_DEBUG=true (en tu ordenador). En producción, las zonas
de verdad se crean a mano en el panel, con los precios que decidáis.
Se puede ejecutar varias veces: si ya existen, las deja como aquí.
"""

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from apps.shipping.models import ShippingZone

# Países de la Unión Europea menos España (España va por partes, ver destinations.py)
EU_WITHOUT_SPAIN = [
    "AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "FI", "FR", "GR", "HR", "HU",
    "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "PT", "RO", "SE", "SI", "SK",
]  # fmt: skip

FREE_FROM_CENTS = 5000  # envío gratis desde 50 € (solo Europa), como en el plan

TEST_ZONES = [
    {
        "name": "PRUEBA · Canarias",
        "destinations": ["ES-CN"],
        "price_cents": 100,
        "free_shipping_from_cents": FREE_FROM_CENTS,
        "delivery_estimate_es": "Plazo de prueba: 1–2 días",
        "delivery_estimate_en": "Test estimate: 1–2 days",
        "customs_notice": False,
    },
    {
        "name": "PRUEBA · Península y Baleares",
        "destinations": ["ES", "ES-IB"],
        "price_cents": 200,
        "free_shipping_from_cents": FREE_FROM_CENTS,
        "delivery_estimate_es": "Plazo de prueba: 3–5 días",
        "delivery_estimate_en": "Test estimate: 3–5 days",
        "customs_notice": True,
    },
    {
        "name": "PRUEBA · Unión Europea",
        "destinations": EU_WITHOUT_SPAIN,
        "price_cents": 300,
        "free_shipping_from_cents": FREE_FROM_CENTS,
        "delivery_estimate_es": "Plazo de prueba: 5–8 días",
        "delivery_estimate_en": "Test estimate: 5–8 days",
        "customs_notice": True,
    },
    {
        "name": "PRUEBA · Resto del mundo",
        "destinations": ["CA", "CH", "GB", "NO", "US"],
        "price_cents": 400,
        "free_shipping_from_cents": None,
        "delivery_estimate_es": "Plazo de prueba: 7–15 días",
        "delivery_estimate_en": "Test estimate: 7–15 days",
        "customs_notice": True,
    },
]


class Command(BaseCommand):
    help = "Crea zonas de envío de prueba (solo en tu ordenador, con DJANGO_DEBUG=true)."

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError(
                "Solo se puede usar con DJANGO_DEBUG=true. "
                "En producción, las zonas se crean a mano en el panel."
            )

        for zone in TEST_ZONES:
            fields = {key: value for key, value in zone.items() if key != "name"}
            _zone, created = ShippingZone.objects.update_or_create(
                name=zone["name"], defaults=fields
            )
            action = "Creada" if created else "Actualizada"
            self.stdout.write(f"{action}: {zone['name']}")

        self.stdout.write(self.style.SUCCESS("Zonas de prueba listas."))
