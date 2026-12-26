"""Datos que manda la web para pagar."""

import re

from django.conf import settings
from rest_framework import serializers

from apps.cart.serializers import CartItemInputSerializer
from apps.shipping.destinations import is_valid_destination

# Teléfono: números, espacios, +, -, paréntesis y puntos (+34 600 00 00 00)
PHONE_PATTERN = re.compile(r"^[0-9+()\-. ]{6,30}$")
# Código postal: letras, números, espacios y guiones (35001, SW1A 1AA, 1000-001)
POSTAL_CODE_PATTERN = re.compile(r"^[A-Za-z0-9 \-]{2,20}$")


class CheckoutSerializer(serializers.Serializer):
    """
    Lo que manda la página de pago:
        la cesta (items), el email, el nombre, el teléfono (opcional),
        la dirección y el destino del envío ("FR", "ES-CN"...).
    """

    items = CartItemInputSerializer(
        many=True, allow_empty=False, max_length=settings.CART_MAX_LINES
    )
    email = serializers.EmailField(max_length=254)
    name = serializers.CharField(max_length=120)
    phone = serializers.CharField(max_length=30, required=False, allow_blank=True, default="")
    address_line1 = serializers.CharField(max_length=200)
    address_line2 = serializers.CharField(
        max_length=200, required=False, allow_blank=True, default=""
    )
    postal_code = serializers.CharField(max_length=20)
    city = serializers.CharField(max_length=100)
    region = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    destination = serializers.CharField(max_length=5)

    def validate_phone(self, value):
        if value and not PHONE_PATTERN.match(value):
            raise serializers.ValidationError("Escribe un teléfono válido.")
        return value

    def validate_postal_code(self, value):
        if not POSTAL_CODE_PATTERN.match(value):
            raise serializers.ValidationError("Escribe un código postal válido.")
        return value.upper()

    def validate_destination(self, value):
        if not is_valid_destination(value):
            raise serializers.ValidationError("Destino de envío desconocido.")
        return value


class CheckoutStatusQuerySerializer(serializers.Serializer):
    """El id de una sesión de pago de Stripe (cs_...): en ?session_id= o en el cuerpo."""

    session_id = serializers.RegexField(r"^cs_[A-Za-z0-9_]{1,250}$")
