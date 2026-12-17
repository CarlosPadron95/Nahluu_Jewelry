"""
Cosas comunes de los tests de pedidos.

En los tests NUNCA se llama a Stripe de verdad: fake_stripe sustituye el cliente
de Stripe por uno de mentira que apunta lo que le piden y responde lo que digamos.
"""

from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from django.core.cache import cache

from apps.catalog.models import Category
from apps.catalog.tests.utils import make_published_product
from apps.shipping.models import ShippingZone


@pytest.fixture(autouse=True)
def clear_throttle():
    """
    El límite de intentos de pago (10 por minuto) se apunta en la caché:
    se vacía antes de cada test para que unos tests no gasten los intentos de otros.
    """
    cache.clear()


@pytest.fixture
def fake_stripe(monkeypatch, settings):
    """Cliente de Stripe de mentira. Devuelve el MagicMock para mirar qué se le pidió."""
    settings.STRIPE_SECRET_KEY = "sk_test_de_mentira"
    client = MagicMock()
    client.v1.checkout.sessions.create.return_value = SimpleNamespace(
        id="cs_test_123", client_secret="cs_test_123_secret_abc"
    )
    monkeypatch.setattr("apps.orders.payments.get_stripe_client", lambda: client)
    return client


def stripe_session(status="open", payment_status="unpaid", payment_intent=None):
    """Una sesión de pago como las que devuelve Stripe al preguntarle."""
    return SimpleNamespace(
        id="cs_test_123",
        status=status,
        payment_status=payment_status,
        payment_intent=payment_intent,
    )


@pytest.fixture
def zones(db):
    ShippingZone.objects.create(
        name="Canarias", destinations=["ES-CN"], price_cents=300, free_shipping_from_cents=5000
    )
    ShippingZone.objects.create(
        name="Europa",
        destinations=["ES", "FR", "DE"],
        price_cents=900,
        free_shipping_from_cents=5000,
        customs_notice=True,
    )


@pytest.fixture
def necklace(db):
    category = Category.objects.get(slug="collares")
    return make_published_product(category, "Collar Marea", price_cents=2000, stock=3)


@pytest.fixture
def earrings(db):
    category = Category.objects.get(slug="pendientes")
    return make_published_product(category, "Pendientes Brisa", price_cents=1500, stock=5)
