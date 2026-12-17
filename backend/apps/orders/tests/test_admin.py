"""
Tests de los pedidos en el panel: se pueden ver, pero no crear, cambiar ni borrar.

admin_client es un navegador con un superusuario ya identificado y verificado (ver conftest.py).
"""

from django.urls import reverse

from apps.orders.models import Order, OrderItem


def make_order():
    order = Order.objects.create(
        email="cliente@example.com",
        name="Ana Pérez",
        address_line1="Calle Triana 1",
        postal_code="35002",
        city="Las Palmas de Gran Canaria",
        country="ES",
        destination="ES-CN",
        subtotal_cents=4000,
        shipping_cents=300,
        total_cents=4300,
        shipping_zone_name="Canarias",
    )
    OrderItem.objects.create(
        order=order,
        product_slug="collar-marea",
        product_name="Collar Marea",
        unit_price_cents=2000,
        quantity=2,
        line_total_cents=4000,
    )
    return order


def test_la_lista_de_pedidos(admin_client, db):
    order = make_order()

    page = admin_client.get(reverse("admin:orders_order_changelist")).content.decode()

    assert order.number in page
    assert "43,00" in page
    assert "España (Canarias)" in page


def test_el_pedido_se_ve_pero_no_se_puede_cambiar(admin_client, db):
    order = make_order()
    url = reverse("admin:orders_order_change", args=[order.pk])

    page = admin_client.get(url).content.decode()
    assert "Collar Marea" in page
    assert 'name="email"' not in page  # sin campos para escribir

    response = admin_client.post(url, {"email": "otro@example.com"})
    order.refresh_from_db()
    assert response.status_code == 403
    assert order.email == "cliente@example.com"


def test_no_se_pueden_crear_ni_borrar_pedidos(admin_client, db):
    order = make_order()

    assert admin_client.get(reverse("admin:orders_order_add")).status_code == 403
    assert (
        admin_client.get(reverse("admin:orders_order_delete", args=[order.pk])).status_code == 403
    )
