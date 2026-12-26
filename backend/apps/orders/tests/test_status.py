"""
Tests de GET /api/checkout/status/ (la página a la que vuelve Stripe)
y de lo que se hace con el pedido: pagado, caducado y stock devuelto.
"""

import pytest
import stripe
from django.urls import reverse

from apps.catalog.models import Product
from apps.orders.models import Order
from apps.orders.services import mark_expired, mark_paid, release_stock

from .conftest import stripe_session

CHECKOUT_URL = reverse("orders:checkout")
STATUS_URL = reverse("orders:status")
CANCEL_URL = reverse("orders:cancel")


@pytest.fixture
def order(client, fake_stripe, zones, necklace):
    """Un pedido de 2 collares recién creado (quedan 1 en la tienda)."""
    client.post(
        CHECKOUT_URL,
        {
            "items": [{"slug": "collar-marea", "quantity": 2}],
            "email": "cliente@example.com",
            "name": "Ana Pérez",
            "address_line1": "Calle Triana 1",
            "postal_code": "35002",
            "city": "Las Palmas de Gran Canaria",
            "destination": "ES-CN",
        },
        content_type="application/json",
    )
    return Order.objects.get()


def status_of(client, session_id="cs_test_123"):
    return client.get(STATUS_URL, {"session_id": session_id})


def stock():
    return Product.objects.get(slug="collar-marea").stock


# --- Página de vuelta ---


def test_pago_completado_marca_el_pedido_como_pagado(client, fake_stripe, order):
    fake_stripe.v1.checkout.sessions.retrieve.return_value = stripe_session(
        "complete", "paid", "pi_test_456"
    )

    response = status_of(client)

    assert response.status_code == 200
    assert response.json() == {
        "status": "complete",
        "order": {
            "number": order.number,
            "status": "paid",
            "email": "cliente@example.com",
            "total_cents": 4300,
            "currency": "EUR",
        },
    }
    order.refresh_from_db()
    assert order.paid_at is not None
    assert order.stripe_payment_intent_id == "pi_test_456"
    # Las piezas siguen reservadas: ya son del cliente
    assert stock() == 1


def test_volver_a_mirar_un_pedido_pagado_no_cambia_nada(client, fake_stripe, order):
    fake_stripe.v1.checkout.sessions.retrieve.return_value = stripe_session("complete", "paid")
    status_of(client)
    order.refresh_from_db()
    first_paid_at = order.paid_at

    status_of(client)

    order.refresh_from_db()
    assert order.paid_at == first_paid_at


def test_pago_sin_completar_sigue_pendiente(client, fake_stripe, order):
    fake_stripe.v1.checkout.sessions.retrieve.return_value = stripe_session("open")

    data = status_of(client).json()

    assert data["status"] == "open"
    assert data["order"]["status"] == "pending_payment"
    assert stock() == 1


def test_sesion_caducada_devuelve_las_piezas(client, fake_stripe, order):
    fake_stripe.v1.checkout.sessions.retrieve.return_value = stripe_session("expired")

    data = status_of(client).json()

    assert data["order"]["status"] == "expired"
    assert stock() == 3


def test_sesion_que_no_es_nuestra(client, fake_stripe, order):
    assert status_of(client, "cs_test_otra").status_code == 404


@pytest.mark.parametrize("session_id", ["", "pi_123", "cs_<script>", "cs_" + "a" * 300])
def test_session_id_raro_da_error_400(client, fake_stripe, order, session_id):
    assert status_of(client, session_id).status_code == 400


def test_si_stripe_no_responde(client, fake_stripe, order):
    fake_stripe.v1.checkout.sessions.retrieve.side_effect = stripe.APIConnectionError(
        "sin conexión"
    )

    assert status_of(client).status_code == 502


# --- Cancelar (el cliente vuelve atrás para cambiar sus datos) ---


def cancel(client, session_id="cs_test_123"):
    return client.post(CANCEL_URL, {"session_id": session_id}, content_type="application/json")


def test_cancelar_cierra_el_pago_y_devuelve_las_piezas(client, fake_stripe, order):
    fake_stripe.v1.checkout.sessions.retrieve.return_value = stripe_session("expired")

    response = cancel(client)

    assert response.status_code == 200
    assert response.json() == {"order_status": "expired"}
    fake_stripe.v1.checkout.sessions.expire.assert_called_once_with("cs_test_123")
    assert stock() == 3


def test_cancelar_un_pedido_ya_pagado_no_lo_toca(client, fake_stripe, order):
    mark_paid(order)

    response = cancel(client)

    assert response.json() == {"order_status": "paid"}
    assert not fake_stripe.v1.checkout.sessions.expire.called
    assert stock() == 1


def test_si_justo_se_acaba_de_pagar_se_marca_como_pagado(client, fake_stripe, order):
    # Stripe no deja cerrar una sesión ya pagada: el pedido se pone al día
    fake_stripe.v1.checkout.sessions.expire.side_effect = stripe.InvalidRequestError(
        "La sesión no está abierta", param=None
    )
    fake_stripe.v1.checkout.sessions.retrieve.return_value = stripe_session("complete", "paid")

    response = cancel(client)

    assert response.json() == {"order_status": "paid"}
    assert stock() == 1


def test_cancelar_una_sesion_que_no_es_nuestra(client, fake_stripe, order):
    assert cancel(client, "cs_test_otra").status_code == 404


def test_cancelar_sin_session_id_valido(client, fake_stripe, order):
    assert cancel(client, "nada").status_code == 400


# --- Estados del pedido y stock ---


def test_el_stock_solo_se_devuelve_una_vez(order):
    assert release_stock(order) is True
    assert release_stock(order) is False

    assert stock() == 3


def test_un_pedido_pagado_no_caduca(order):
    mark_paid(order)

    assert mark_expired(order) is False
    order.refresh_from_db()
    assert order.status == Order.Status.PAID
    assert stock() == 1


def test_si_se_borra_el_producto_el_pedido_se_queda(order):
    Product.objects.filter(slug="collar-marea").delete()

    item = order.items.get()
    assert item.product is None
    assert item.product_name == "Collar Marea"
    # Devolver el stock no falla aunque el producto ya no exista
    assert release_stock(order) is True
