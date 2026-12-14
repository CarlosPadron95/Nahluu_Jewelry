"""
Tests de las zonas de envío en el panel y del comando de zonas de prueba.

admin_client es un navegador con un superusuario ya identificado y verificado (ver conftest.py).
"""

import pytest
from django.core.management import CommandError, call_command
from django.urls import reverse

from apps.shipping.models import ShippingZone

ADD_URL = reverse("admin:shipping_shippingzone_add")
LIST_URL = reverse("admin:shipping_shippingzone_changelist")


def zone_form_data(**changes):
    """Datos del formulario de una zona, como los enviaría el navegador."""
    data = {
        "name": "Unión Europea",
        "is_active": "on",
        "destinations": ["FR", "DE"],
        "price": "4,90",  # con coma, como se escribe en España
        "free_shipping_from": "50",
        "delivery_estimate_es": "5–8 días laborables",
        "delivery_estimate_en": "5–8 business days",
        "customs_notice": "on",
    }
    data.update(changes)
    return data


def test_las_pantallas_de_zonas_cargan(admin_client, db):
    ShippingZone.objects.create(name="Canarias", destinations=["ES-CN"], price_cents=300)

    assert admin_client.get(LIST_URL).status_code == 200
    assert admin_client.get(ADD_URL).status_code == 200


def test_crear_una_zona_con_precios_en_euros(admin_client, db):
    response = admin_client.post(ADD_URL, zone_form_data())

    assert response.status_code == 302
    zone = ShippingZone.objects.get()
    assert zone.destinations == ["FR", "DE"]
    assert zone.price_cents == 490
    assert zone.free_shipping_from_cents == 5000
    assert zone.customs_notice is True


def test_sin_envio_gratis(admin_client, db):
    admin_client.post(ADD_URL, zone_form_data(free_shipping_from=""))

    assert ShippingZone.objects.get().free_shipping_from_cents is None


def test_la_lista_muestra_precios_y_destinos(admin_client, db):
    ShippingZone.objects.create(
        name="Europa",
        destinations=["FR", "DE", "IT", "PT", "NL", "BE"],
        price_cents=490,
        free_shipping_from_cents=5000,
    )

    page = admin_client.get(LIST_URL).content.decode()

    assert "4,90" in page
    assert "50,00" in page
    assert "Alemania, Bélgica, Francia, Italia y 2 más" in page


def test_el_panel_avisa_de_destinos_repetidos(admin_client, db):
    ShippingZone.objects.create(name="Francia", destinations=["FR"], price_cents=300)

    response = admin_client.post(ADD_URL, zone_form_data())

    assert response.status_code == 200
    assert "Ya están en la zona activa «Francia»: Francia." in response.content.decode()
    assert ShippingZone.objects.count() == 1


# --- Zonas de prueba ---


def test_el_comando_crea_las_zonas_de_prueba(db, settings):
    settings.DEBUG = True

    call_command("crear_zonas_de_prueba")
    call_command("crear_zonas_de_prueba")  # dos veces: no se repiten

    names = list(ShippingZone.objects.values_list("name", flat=True))
    assert len(names) == 4
    assert all(name.startswith("PRUEBA · ") for name in names)
    canarias = ShippingZone.objects.get(name="PRUEBA · Canarias")
    assert canarias.destinations == ["ES-CN"]
    assert canarias.customs_notice is False


def test_las_zonas_de_prueba_no_repiten_destinos(db, settings):
    settings.DEBUG = True
    call_command("crear_zonas_de_prueba")

    for zone in ShippingZone.objects.all():
        zone.full_clean()


def test_el_comando_no_funciona_en_produccion(db, settings):
    settings.DEBUG = False

    with pytest.raises(CommandError, match="DJANGO_DEBUG=true"):
        call_command("crear_zonas_de_prueba")
    assert not ShippingZone.objects.exists()
