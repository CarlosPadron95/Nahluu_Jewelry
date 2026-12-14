"""
Destinos de envío.

Un destino es un país, con su código de 2 letras («FR», «DE», «US»...).
España es la excepción: se divide en cinco, porque enviar desde Gran Canaria
a cada sitio es distinto (aduanas, transportista y precio):

    ES      España (península)
    ES-CN   España (Canarias)   códigos postales 35xxx y 38xxx
    ES-IB   España (Baleares)   códigos postales 07xxx
    ES-CE   Ceuta               códigos postales 51xxx
    ES-ML   Melilla             códigos postales 52xxx

ES-CN, ES-IB, ES-CE y ES-ML son los códigos oficiales (ISO 3166-2) de esas zonas.
Los nombres de los países salen de django-countries, en español o en inglés.
"""

import unicodedata

from django.utils import translation
from django_countries import countries

SPAIN = "ES"

# Partes de España con su nombre en cada idioma
SPAIN_REGIONS = {
    "ES": {"es": "España (península)", "en": "Spain (mainland)"},
    "ES-CN": {"es": "España (Canarias)", "en": "Spain (Canary Islands)"},
    "ES-IB": {"es": "España (Baleares)", "en": "Spain (Balearic Islands)"},
    "ES-CE": {"es": "Ceuta", "en": "Ceuta"},
    "ES-ML": {"es": "Melilla", "en": "Melilla"},
}

# Primeros 2 números del código postal → parte de España
SPAIN_POSTAL_PREFIXES = {
    "35": "ES-CN",  # Las Palmas
    "38": "ES-CN",  # Santa Cruz de Tenerife
    "07": "ES-IB",  # Islas Baleares
    "51": "ES-CE",  # Ceuta
    "52": "ES-ML",  # Melilla
}


def _sort_key(name: str) -> str:
    """Para ordenar sin que las tildes molesten: «Bélgica» va junto a «Belice»."""
    without_accents = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return without_accents.lower()


def destination_choices(language: str = "es") -> list[tuple[str, str]]:
    """
    Todos los destinos posibles con su nombre, ordenados por nombre:
    [("DE", "Alemania"), ..., ("ES", "España (península)"), ("ES-CN", "España (Canarias)"), ...]
    """
    with translation.override(language):
        choices = [(code, str(name)) for code, name in countries if code != SPAIN]
    choices += [(code, names[language]) for code, names in SPAIN_REGIONS.items()]
    return sorted(choices, key=lambda choice: _sort_key(choice[1]))


def destination_name(code: str, language: str = "es") -> str:
    """Nombre de un destino: destination_name("DE", "en") → "Germany"."""
    if code in SPAIN_REGIONS:
        return SPAIN_REGIONS[code][language]
    with translation.override(language):
        return str(countries.name(code))


def is_valid_destination(code: str) -> bool:
    """True si el código es un país («FR») o una parte de España («ES», «ES-CN»...)."""
    if code in SPAIN_REGIONS:
        return True
    return code in countries


def spain_destination_for_postal_code(postal_code: str) -> str:
    """
    Parte de España según el código postal: "35001" → "ES-CN".
    Si no es de Canarias, Baleares, Ceuta ni Melilla, es la península ("ES").
    """
    return SPAIN_POSTAL_PREFIXES.get(postal_code.strip()[:2], SPAIN)
