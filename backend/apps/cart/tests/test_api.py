"""
Tests de la API de la cesta (POST /api/cart/).

client es un navegador de pruebas SIN iniciar sesión: como cualquier visitante.
"""

import json

import pytest
from django.contrib.auth import get_user_model
from django.test import Client
from django.urls import reverse

from apps.catalog.models import Category, Product
from apps.catalog.tests.utils import make_published_product

CART_URL = reverse("cart:check")


@pytest.fixture
def necklaces(db):
    # La categoría la crea una migración del catálogo, así que ya existe
    return Category.objects.get(slug="collares")


@pytest.fixture
def earrings(db):
    return Category.objects.get(slug="pendientes")


def check(client, items, lang=None):
    """Manda una cesta a la API como lo hace la web."""
    url = f"{CART_URL}?lang={lang}" if lang else CART_URL
    return client.post(url, {"items": items}, content_type="application/json")


def item(slug, quantity=1):
    return {"slug": slug, "quantity": quantity}


# --- Cesta normal ---


def test_cesta_vacia(client, db):
    response = check(client, [])

    assert response.status_code == 200
    assert response.json() == {
        "lines": [],
        "removed": [],
        "item_count": 0,
        "subtotal_cents": 0,
        "currency": "EUR",
        "free_shipping": {"threshold_cents": 5000, "remaining_cents": 5000},
        "shipping": None,
        "total_cents": None,
    }


def test_devuelve_nombre_foto_precio_y_totales(client, necklaces, earrings):
    make_published_product(necklaces, "Collar Marea", price_cents=4550)
    make_published_product(earrings, "Pendientes Brisa", price_cents=2000)

    data = check(client, [item("collar-marea", 2), item("pendientes-brisa")]).json()

    first, second = data["lines"]
    assert first["slug"] == "collar-marea"
    assert first["name"] == "Collar Marea"
    assert first["price_cents"] == 4550
    assert first["quantity"] == 2
    assert first["line_total_cents"] == 9100
    assert first["image"]["url"].startswith("http://testserver/")
    assert first["image"]["alt"] == "Collar Marea"
    assert first["max_reached"] is False
    assert first["was_reduced"] is False
    assert second["slug"] == "pendientes-brisa"
    assert data["item_count"] == 3
    assert data["subtotal_cents"] == 11100


def test_respeta_el_orden_de_la_cesta(client, necklaces):
    make_published_product(necklaces, "Collar Uno")
    make_published_product(necklaces, "Collar Dos")
    make_published_product(necklaces, "Collar Tres")

    data = check(client, [item("collar-tres"), item("collar-uno"), item("collar-dos")]).json()

    assert [line["slug"] for line in data["lines"]] == ["collar-tres", "collar-uno", "collar-dos"]


def test_textos_en_ingles(client, necklaces):
    make_published_product(necklaces, "Collar Marea")

    data = check(client, [item("collar-marea")], lang="en").json()

    assert data["lines"][0]["name"] == "Collar Marea (EN)"


def test_la_misma_pieza_dos_veces_se_junta(client, necklaces):
    make_published_product(necklaces, "Collar Marea", stock=5)

    data = check(client, [item("collar-marea", 1), item("collar-marea", 2)]).json()

    assert len(data["lines"]) == 1
    assert data["lines"][0]["quantity"] == 3


# --- Stock y límites ---


def test_baja_la_cantidad_a_las_unidades_que_quedan(client, necklaces):
    make_published_product(necklaces, "Collar Marea", stock=2)

    line = check(client, [item("collar-marea", 5)]).json()["lines"][0]

    assert line["quantity"] == 2
    assert line["was_reduced"] is True
    assert line["max_reached"] is True


def test_avisa_cuando_se_llega_al_maximo_sin_bajar_nada(client, necklaces):
    make_published_product(necklaces, "Collar Marea", stock=2)

    line = check(client, [item("collar-marea", 2)]).json()["lines"][0]

    assert line["quantity"] == 2
    assert line["was_reduced"] is False
    assert line["max_reached"] is True


def test_nunca_mas_de_10_unidades_de_una_pieza(client, necklaces):
    make_published_product(necklaces, "Collar Marea", stock=50)

    line = check(client, [item("collar-marea", 25)]).json()["lines"][0]

    assert line["quantity"] == 10
    assert line["was_reduced"] is True
    assert line["max_reached"] is True


def test_no_dice_cuantas_unidades_quedan(client, necklaces):
    make_published_product(necklaces, "Collar Marea", stock=7)

    response = check(client, [item("collar-marea")])

    assert "stock" not in response.content.decode()
    # Solo estos datos: ninguno es el número de unidades que quedan
    assert set(response.json()["lines"][0]) == {
        "slug",
        "name",
        "price_cents",
        "image",
        "quantity",
        "line_total_cents",
        "max_reached",
        "was_reduced",
    }


# --- Piezas que se quitan ---


def test_quita_las_piezas_agotadas_y_dice_su_nombre(client, necklaces):
    make_published_product(necklaces, "Collar Marea", stock=0)
    make_published_product(necklaces, "Collar Ola", price_cents=3000)

    data = check(client, [item("collar-marea"), item("collar-ola")]).json()

    assert [line["slug"] for line in data["lines"]] == ["collar-ola"]
    assert data["removed"] == [
        {"slug": "collar-marea", "name": "Collar Marea", "reason": "sold_out"}
    ]
    assert data["subtotal_cents"] == 3000


def test_quita_las_piezas_que_no_existen(client, db):
    data = check(client, [item("no-existe")]).json()

    assert data["lines"] == []
    assert data["removed"] == [{"slug": "no-existe", "name": None, "reason": "unavailable"}]


def test_quita_los_borradores_sin_decir_su_nombre(client, necklaces):
    Product.objects.create(
        name_es="Collar Secreto", category=necklaces, price_cents=4000, stock=3, is_active=False
    )

    data = check(client, [item("collar-secreto")]).json()

    assert data["removed"] == [{"slug": "collar-secreto", "name": None, "reason": "unavailable"}]
    assert "Secreto" not in json.dumps(data)


# --- Envío gratis ---


def test_lo_que_falta_para_el_envio_gratis(client, necklaces):
    make_published_product(necklaces, "Collar Marea", price_cents=3550)

    data = check(client, [item("collar-marea")]).json()

    assert data["free_shipping"] == {"threshold_cents": 5000, "remaining_cents": 1450}


def test_envio_gratis_desde_50_euros(client, necklaces):
    make_published_product(necklaces, "Collar Marea", price_cents=2500)

    data = check(client, [item("collar-marea", 2)]).json()

    assert data["subtotal_cents"] == 5000
    assert data["free_shipping"]["remaining_cents"] == 0


# --- Datos que no valen ---


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"items": "collar-marea"},
        {"items": [{"slug": "collar-marea"}]},
        {"items": [{"slug": "collar-marea", "quantity": 0}]},
        {"items": [{"slug": "collar-marea", "quantity": -1}]},
        {"items": [{"slug": "collar-marea", "quantity": "dos"}]},
        {"items": [{"slug": "collar-marea", "quantity": 1000}]},
        {"items": [{"slug": "../../admin", "quantity": 1}]},
        {"items": [{"slug": "x" * 141, "quantity": 1}]},
    ],
)
def test_datos_incorrectos_dan_error_400(client, db, body):
    response = client.post(CART_URL, body, content_type="application/json")

    assert response.status_code == 400


def test_como_mucho_50_piezas_distintas(client, db):
    items = [item(f"pieza-{number}") for number in range(51)]

    assert check(client, items).status_code == 400


def test_solo_acepta_post(client, db):
    assert client.get(CART_URL).status_code == 405


# --- Seguridad y rendimiento ---


def test_funciona_aunque_haya_una_sesion_iniciada_sin_token_csrf(necklaces):
    # Alguien del equipo con el panel abierto también compra en la tienda:
    # la cesta no usa la sesión, así que no le pide el token CSRF
    make_published_product(necklaces, "Collar Marea")
    user = get_user_model().objects.create_user("andrea")
    browser = Client(enforce_csrf_checks=True)
    browser.force_login(user)

    response = check(browser, [item("collar-marea")])

    assert response.status_code == 200


def test_pocas_consultas_aunque_haya_muchas_piezas(
    client, necklaces, django_assert_max_num_queries
):
    for number in range(8):
        make_published_product(necklaces, f"Collar {number}", photos=2)
    items = [item(f"collar-{number}") for number in range(8)]

    # Una consulta para las piezas y otra para todas sus fotos
    with django_assert_max_num_queries(2):
        response = check(client, items)

    assert len(response.json()["lines"]) == 8
