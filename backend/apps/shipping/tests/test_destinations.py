"""Tests de los destinos de envío (países y partes de España)."""

import pytest

from apps.shipping.destinations import (
    destination_choices,
    destination_name,
    is_valid_destination,
    spain_destination_for_postal_code,
)


def test_espana_va_dividida_en_cinco():
    codes = [code for code, _name in destination_choices("es")]

    assert {"ES", "ES-CN", "ES-IB", "ES-CE", "ES-ML"} <= set(codes)
    assert destination_name("ES") == "España (península)"
    assert destination_name("ES-CN", "en") == "Spain (Canary Islands)"


def test_nombres_de_paises_en_cada_idioma():
    assert destination_name("DE") == "Alemania"
    assert destination_name("DE", "en") == "Germany"


def test_ordenados_por_nombre_sin_que_molesten_las_tildes():
    names = [name for _code, name in destination_choices("es")]

    # «Bélgica» se ordena como «Belgica»: va antes que «Belice»
    assert names.index("Bélgica") < names.index("Belice") < names.index("Benín")
    # Las partes de España van juntas y en su sitio
    assert names.index("Catar") < names.index("Ceuta") < names.index("Chequia")
    spain = names.index("España (Baleares)")
    assert names[spain : spain + 3] == [
        "España (Baleares)",
        "España (Canarias)",
        "España (península)",
    ]


@pytest.mark.parametrize("code", ["FR", "US", "ES", "ES-CN", "ES-ML"])
def test_destinos_que_existen(code):
    assert is_valid_destination(code)


@pytest.mark.parametrize("code", ["", "XX", "ES-XX", "fr", "FRA"])
def test_destinos_que_no_existen(code):
    assert not is_valid_destination(code)


@pytest.mark.parametrize(
    ("postal_code", "destination"),
    [
        ("35001", "ES-CN"),  # Las Palmas de Gran Canaria
        ("38200", "ES-CN"),  # La Laguna (Tenerife)
        ("07001", "ES-IB"),  # Palma
        ("51001", "ES-CE"),  # Ceuta
        ("52001", "ES-ML"),  # Melilla
        ("28013", "ES"),  # Madrid
        (" 35010 ", "ES-CN"),  # con espacios
    ],
)
def test_parte_de_espana_segun_el_codigo_postal(postal_code, destination):
    assert spain_destination_for_postal_code(postal_code) == destination
