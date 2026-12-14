"""Tests de las zonas de envío: precio, envío gratis y destinos repetidos."""

import pytest
from django.core.exceptions import ValidationError

from apps.shipping.models import ShippingZone
from apps.shipping.quotes import quote_shipping


def make_zone(name="Unión Europea", destinations=("FR", "DE"), **fields):
    values = {"price_cents": 490, "free_shipping_from_cents": 5000, **fields}
    return ShippingZone.objects.create(name=name, destinations=list(destinations), **values)


# --- Precio ---


def test_el_envio_cuesta_su_precio_por_debajo_del_umbral(db):
    zone = make_zone()

    assert zone.shipping_cents(4999) == 490


def test_desde_el_umbral_el_envio_es_gratis(db):
    zone = make_zone()

    assert zone.shipping_cents(5000) == 0


def test_sin_umbral_nunca_es_gratis(db):
    zone = make_zone(free_shipping_from_cents=None)

    assert zone.shipping_cents(100000) == 490


def test_presupuesto_de_envio(db):
    make_zone(delivery_estimate_es="3–5 días", delivery_estimate_en="", customs_notice=True)

    quote = quote_shipping("FR", subtotal_cents=3000)

    assert quote.is_available
    assert quote.as_dict("en") == {
        "destination": "FR",
        "available": True,
        "price_cents": 490,
        "is_free": False,
        "free_from_cents": 5000,
        # Sin texto en inglés, se usa el español
        "delivery_estimate": "3–5 días",
        "customs_notice": True,
    }


def test_presupuesto_sin_zona(db):
    quote = quote_shipping("JP", subtotal_cents=3000)

    assert not quote.is_available
    assert quote.price_cents is None
    assert quote.as_dict("es") == {"destination": "JP", "available": False}


def test_las_zonas_desactivadas_no_cuentan(db):
    make_zone(is_active=False)

    assert not quote_shipping("FR", 3000).is_available


# --- Comprobaciones al guardar ---


def test_hace_falta_algun_destino(db):
    zone = ShippingZone(name="Vacía", destinations=[], price_cents=100)

    with pytest.raises(ValidationError, match="al menos un destino"):
        zone.full_clean()


def test_no_vale_un_destino_inventado(db):
    zone = ShippingZone(name="Rara", destinations=["FR", "XX"], price_cents=100)

    with pytest.raises(ValidationError, match="XX"):
        zone.full_clean()


def test_un_destino_no_puede_estar_en_dos_zonas_activas(db):
    make_zone(name="Unión Europea", destinations=["FR", "DE"])
    zone = ShippingZone(name="Francia", destinations=["FR"], price_cents=100)

    with pytest.raises(ValidationError, match="«Unión Europea»: Francia"):
        zone.full_clean()


def test_si_la_otra_zona_esta_desactivada_si_se_puede(db):
    make_zone(name="Antigua", destinations=["FR"], is_active=False)
    zone = ShippingZone(name="Francia", destinations=["FR"], price_cents=100)

    zone.full_clean()


def test_al_editar_una_zona_no_choca_consigo_misma(db):
    zone = make_zone()
    zone.price_cents = 590

    zone.full_clean()
