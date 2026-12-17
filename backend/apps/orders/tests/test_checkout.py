"""
Tests de POST /api/checkout/: crear el pedido, reservar las piezas y abrir el pago en Stripe.

client es un navegador de pruebas sin iniciar sesión, como cualquier visitante.
"""

import time

import pytest
import stripe
from django.urls import reverse

from apps.catalog.models import Product
from apps.orders.models import Order

CHECKOUT_URL = reverse("orders:checkout")


def checkout_data(**changes):
    """Lo que manda la página de pago, con datos de ejemplo."""
    data = {
        "items": [{"slug": "collar-marea", "quantity": 2}],
        "email": "cliente@example.com",
        "name": "Ana Pérez",
        "phone": "+34 600 000 000",
        "address_line1": "Calle Triana 1",
        "address_line2": "",
        "postal_code": "35002",
        "city": "Las Palmas de Gran Canaria",
        "region": "Las Palmas",
        "destination": "ES-CN",
    }
    data.update(changes)
    return data


def pay(client, lang="es", **changes):
    return client.post(
        f"{CHECKOUT_URL}?lang={lang}", checkout_data(**changes), content_type="application/json"
    )


def stock_of(slug):
    return Product.objects.get(slug=slug).stock


# --- Pedido correcto ---


def test_crea_el_pedido_y_devuelve_el_client_secret(client, fake_stripe, zones, necklace):
    response = pay(client)

    assert response.status_code == 201
    order = Order.objects.get()
    assert response.json() == {
        "client_secret": "cs_test_123_secret_abc",
        "order_number": order.number,
    }
    assert order.number == f"NH-{order.created_at.year}-{order.pk:05d}"
    assert order.status == Order.Status.PENDING_PAYMENT
    assert order.stripe_checkout_session_id == "cs_test_123"


def test_el_pedido_guarda_la_foto_de_la_compra(client, fake_stripe, zones, necklace):
    pay(client)

    order = Order.objects.get()
    assert (order.subtotal_cents, order.shipping_cents, order.total_cents) == (4000, 300, 4300)
    assert order.destination == "ES-CN"
    assert order.country == "ES"
    assert order.shipping_zone_name == "Canarias"
    assert order.customs_notice is False
    assert order.email == "cliente@example.com"
    item = order.items.get()
    assert (item.product_name, item.unit_price_cents, item.quantity) == ("Collar Marea", 2000, 2)
    assert item.line_total_cents == 4000


def test_reserva_las_piezas(client, fake_stripe, zones, necklace):
    pay(client)

    assert stock_of("collar-marea") == 1


def test_envio_gratis_desde_el_umbral(client, fake_stripe, zones, necklace, earrings):
    pay(
        client,
        items=[
            {"slug": "collar-marea", "quantity": 2},
            {"slug": "pendientes-brisa", "quantity": 1},
        ],
    )

    order = Order.objects.get()
    assert (order.subtotal_cents, order.shipping_cents, order.total_cents) == (5500, 0, 5500)


def test_en_ingles_guarda_el_nombre_en_ingles(client, fake_stripe, zones, necklace):
    pay(client, lang="en")

    order = Order.objects.get()
    assert order.language == "en"
    assert order.items.get().product_name == "Collar Marea (EN)"


# --- Lo que se manda a Stripe ---


def test_lo_que_se_manda_a_stripe(client, fake_stripe, zones, necklace, settings):
    settings.FRONTEND_URL = "https://nahluu.example"
    before = int(time.time())

    pay(client)

    params = fake_stripe.v1.checkout.sessions.create.call_args.kwargs["params"]
    order = Order.objects.get()
    assert params["ui_mode"] == "embedded_page"
    assert params["mode"] == "payment"
    assert params["locale"] == "es"
    assert params["customer_email"] == "cliente@example.com"
    assert params["client_reference_id"] == order.number
    assert params["metadata"] == {"order_number": order.number}
    assert (
        params["return_url"] == "https://nahluu.example/es/pedido?session_id={CHECKOUT_SESSION_ID}"
    )
    # Las piezas y el envío, con los precios de nuestra base de datos
    assert params["line_items"] == [
        {
            "price_data": {
                "currency": "eur",
                "unit_amount": 2000,
                "product_data": {"name": "Collar Marea"},
            },
            "quantity": 2,
        },
        {
            "price_data": {
                "currency": "eur",
                "unit_amount": 300,
                "product_data": {"name": "Envío a España (Canarias)"},
            },
            "quantity": 1,
        },
    ]
    # 31 minutos para pagar
    assert before + 31 * 60 - 5 <= params["expires_at"] <= int(time.time()) + 31 * 60


def test_la_direccion_va_en_el_pago_sin_campos_vacios(client, fake_stripe, zones, necklace):
    pay(client, phone="", address_line2="", region="")

    params = fake_stripe.v1.checkout.sessions.create.call_args.kwargs["params"]
    assert params["payment_intent_data"]["shipping"] == {
        "name": "Ana Pérez",
        "address": {
            "line1": "Calle Triana 1",
            "postal_code": "35002",
            "city": "Las Palmas de Gran Canaria",
            "country": "ES",
        },
    }


def test_en_ingles_vuelve_a_la_pagina_en_ingles(client, fake_stripe, zones, necklace, settings):
    settings.FRONTEND_URL = "https://nahluu.example"

    pay(client, lang="en", destination="FR", postal_code="75001", city="Paris", region="")

    params = fake_stripe.v1.checkout.sessions.create.call_args.kwargs["params"]
    assert params["locale"] == "en"
    assert (
        params["return_url"] == "https://nahluu.example/en/order?session_id={CHECKOUT_SESSION_ID}"
    )
    assert params["line_items"][-1]["price_data"]["product_data"]["name"] == "Shipping to France"


def test_sin_envio_no_hay_linea_de_envio(client, fake_stripe, zones, necklace):
    pay(client, items=[{"slug": "collar-marea", "quantity": 3}])

    params = fake_stripe.v1.checkout.sessions.create.call_args.kwargs["params"]
    assert len(params["line_items"]) == 1


# --- Errores ---


def test_la_cesta_vacia_no_vale(client, fake_stripe, zones):
    response = pay(client, items=[])

    assert response.status_code == 400
    assert not Order.objects.exists()


@pytest.mark.parametrize(
    "changes",
    [
        {"email": "no-es-un-email"},
        {"name": ""},
        {"address_line1": ""},
        {"city": ""},
        {"postal_code": "35002<script>"},
        {"phone": "llámame"},
        {"destination": "XX"},
    ],
)
def test_datos_incorrectos_dan_error_400(client, fake_stripe, zones, necklace, changes):
    response = pay(client, **changes)

    assert response.status_code == 400
    assert not Order.objects.exists()
    assert stock_of("collar-marea") == 3


def test_destino_sin_envio(client, fake_stripe, zones, necklace):
    response = pay(client, destination="JP", postal_code="100-0001", city="Tokyo")

    assert response.status_code == 400
    assert response.json() == {"code": "shipping_unavailable"}


def test_el_codigo_postal_tiene_que_ser_de_esa_parte_de_espana(
    client, fake_stripe, zones, necklace
):
    # Elige «península» pero el código postal es de Las Palmas
    response = pay(client, destination="ES", postal_code="35002")

    assert response.status_code == 400
    assert response.json() == {"code": "postal_code_mismatch", "expected_destination": "ES-CN"}
    assert not Order.objects.exists()


def test_si_quedan_menos_unidades_hay_que_revisar_la_cesta(client, fake_stripe, zones, necklace):
    response = pay(client, items=[{"slug": "collar-marea", "quantity": 5}])

    assert response.status_code == 409
    assert response.json() == {"code": "cart_changed"}
    assert stock_of("collar-marea") == 3


def test_si_una_pieza_se_ha_agotado_hay_que_revisar_la_cesta(
    client, fake_stripe, zones, necklace, earrings
):
    Product.objects.filter(slug="pendientes-brisa").update(stock=0)

    response = pay(
        client,
        items=[
            {"slug": "collar-marea", "quantity": 1},
            {"slug": "pendientes-brisa", "quantity": 1},
        ],
    )

    assert response.status_code == 409
    assert stock_of("collar-marea") == 3
    assert not fake_stripe.v1.checkout.sessions.create.called


def test_la_ultima_unidad_solo_se_la_lleva_uno(client, fake_stripe, zones, necklace):
    first = pay(client, items=[{"slug": "collar-marea", "quantity": 3}])
    second = pay(client, items=[{"slug": "collar-marea", "quantity": 1}])

    assert first.status_code == 201
    assert second.status_code == 409
    assert stock_of("collar-marea") == 0
    assert Order.objects.count() == 1


def test_si_stripe_falla_no_queda_pedido_ni_reserva(client, fake_stripe, zones, necklace):
    fake_stripe.v1.checkout.sessions.create.side_effect = stripe.APIConnectionError("sin conexión")

    response = pay(client)

    assert response.status_code == 502
    assert response.json() == {"code": "payment_provider_error"}
    assert not Order.objects.exists()
    assert stock_of("collar-marea") == 3


def test_sin_clave_de_stripe_no_se_puede_pagar(client, zones, necklace, settings):
    settings.STRIPE_SECRET_KEY = ""

    response = pay(client)

    assert response.status_code == 503
    assert response.json() == {"code": "payments_not_configured"}
    assert not Order.objects.exists()
    assert stock_of("collar-marea") == 3


def test_solo_acepta_post(client, db):
    assert client.get(CHECKOUT_URL).status_code == 405


def test_como_mucho_10_intentos_de_pago_por_minuto(client, fake_stripe, zones, necklace):
    # Cada intento reserva piezas: así nadie puede dejar la tienda «sin stock» a base de intentos
    responses = [pay(client, items=[{"slug": "collar-marea", "quantity": 5}]) for _ in range(11)]

    assert [r.status_code for r in responses[:10]] == [409] * 10
    assert responses[10].status_code == 429
