"""
Serializers de la cesta.

- CartInputSerializer comprueba lo que manda la web (qué piezas y cuántas).
- CartProductSerializer saca de cada pieza lo que necesita la cesta:
  nombre, precio y foto, en el idioma de la petición.
"""

from django.conf import settings
from rest_framework import serializers

from apps.catalog.serializers import ProductCardSerializer
from apps.shipping.destinations import is_valid_destination


class CartItemInputSerializer(serializers.Serializer):
    """Una línea de la cesta tal y como la guarda el navegador."""

    slug = serializers.SlugField(max_length=140)
    # Aceptamos hasta 999 para no dar error si alguien toca su cesta;
    # luego check_cart la baja a 10 como mucho (o a las que queden)
    quantity = serializers.IntegerField(min_value=1, max_value=999)


class CartInputSerializer(serializers.Serializer):
    """
    Lo que manda la web: {"items": [{"slug": "...", "quantity": 2}, ...]}.

    Al pagar manda también el destino del envío ("FR", "ES-CN"...)
    para saber cuánto cuesta (ver apps/shipping/destinations.py).
    """

    items = CartItemInputSerializer(
        many=True,
        allow_empty=True,
        max_length=settings.CART_MAX_LINES,
    )
    destination = serializers.CharField(max_length=5, required=False)

    def validate_destination(self, value):
        if not is_valid_destination(value):
            raise serializers.ValidationError("Destino de envío desconocido.")
        return value


class CartProductSerializer(ProductCardSerializer):
    """Los datos de una pieza que se ven en la cesta."""

    class Meta(ProductCardSerializer.Meta):
        fields = ["slug", "name", "price_cents", "image"]
