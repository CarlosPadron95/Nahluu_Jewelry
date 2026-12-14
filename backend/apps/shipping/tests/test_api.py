"""
Tests de la API de envíos y del envío en la API de la cesta.

client es un navegador de pruebas sin iniciar sesión, como cualquier visitante.
"""

import pytest
from django.urls import reverse

from apps.catalog.models import Category
from apps.catalog.tests.utils import make_published_product
from apps.shipping.models import ShippingZone

DESTINATIONS_URL = reverse("shipping:destinations")
CART_URL = reverse("cart:check")


@pytest.fixture
def zones(db):
    ShippingZone.objects.create(
        name="Canarias",
        destinations=["ES-CN"],
        price_cents=300,
        free_shipping_from_cents=5000,
        delivery_estimate_es="1–2 días laborables",
        delivery_estimate_en="1–2 business days",
    )
    ShippingZone.objects.create(
        name="Europa",
        destinations=["FR", "DE", "ES"],
        price_cents=900,
        free_shipping_from_cents=5000,
        customs_notice=True,
    )
    ShippingZone.objects.create(
        name="Japón (desactivada)", destinations=["JP"], price_cents=2000, is_active=False
    )


@pytest.fixture
def necklace(db):
    category = Category.objects.get(slug="collares")
    return make_published_product(category, "Collar Marea", price_cents=4000)


def check(client, items, destination=None, lang=None):
    body = {"items": items}
    if destination:
        body["destination"] = destination
    url = f"{CART_URL}?lang={lang}" if lang else CART_URL
    return client.post(url, body, content_type="application/json")


# --- Lista de destinos ---


def test_solo_los_destinos_de_zonas_activas_y_por_nombre(client, zones):
    data = client.get(DESTINATIONS_URL).json()

    assert data["destinations"] == [
        {"code": "DE", "name": "Alemania"},
        {"code": "ES-CN", "name": "España (Canarias)"},
        {"code": "ES", "name": "España (península)"},
        {"code": "FR", "name": "Francia"},
    ]


def test_destinos_en_ingles(client, zones):
    names = [
        item["name"] for item in client.get(f"{DESTINATIONS_URL}?lang=en").json()["destinations"]
    ]

    assert names == ["France", "Germany", "Spain (Canary Islands)", "Spain (mainland)"]


def test_sin_zonas_no_hay_destinos(client, db):
    assert client.get(DESTINATIONS_URL).json() == {"destinations": []}


# --- Envío en la cesta ---


def test_la_cesta_sin_destino_no_calcula_el_envio(client, zones, necklace):
    data = check(client, [{"slug": "collar-marea", "quantity": 1}]).json()

    assert data["shipping"] is None
    assert data["total_cents"] is None


def test_la_cesta_con_destino_suma_el_envio(client, zones, necklace):
    data = check(client, [{"slug": "collar-marea", "quantity": 1}], destination="ES-CN").json()

    assert data["shipping"] == {
        "destination": "ES-CN",
        "available": True,
        "price_cents": 300,
        "is_free": False,
        "free_from_cents": 5000,
        "delivery_estimate": "1–2 días laborables",
        "customs_notice": False,
    }
    assert data["total_cents"] == 4300


def test_envio_gratis_desde_el_umbral_de_la_zona(client, zones, necklace):
    data = check(client, [{"slug": "collar-marea", "quantity": 2}], destination="FR").json()

    assert data["shipping"]["is_free"] is True
    assert data["shipping"]["customs_notice"] is True
    assert data["total_cents"] == 8000


def test_plazo_en_ingles(client, zones, necklace):
    data = check(client, [{"slug": "collar-marea", "quantity": 1}], "ES-CN", lang="en").json()

    assert data["shipping"]["delivery_estimate"] == "1–2 business days"


def test_destino_al_que_no_se_envia(client, zones, necklace):
    data = check(client, [{"slug": "collar-marea", "quantity": 1}], destination="JP").json()

    assert data["shipping"] == {"destination": "JP", "available": False}
    assert data["total_cents"] is None


@pytest.mark.parametrize("destination", ["XX", "ES-XX", "francia", ""])
def test_destino_inventado_da_error_400(client, zones, destination):
    response = client.post(
        CART_URL,
        {"items": [], "destination": destination},
        content_type="application/json",
    )

    assert response.status_code == 400


def test_con_destino_sigue_haciendo_pocas_consultas(
    client, zones, necklace, django_assert_max_num_queries
):
    # Piezas, sus fotos y la zona de envío
    with django_assert_max_num_queries(3):
        check(client, [{"slug": "collar-marea", "quantity": 1}], destination="FR")
