"""API de la cesta."""

from django.conf import settings
from rest_framework import generics
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.core.i18n import LanguageContextMixin, translated
from apps.core.money import CURRENCY
from apps.shipping.quotes import quote_shipping

from .cart import check_cart
from .serializers import CartInputSerializer, CartProductSerializer


class CartCheckView(LanguageContextMixin, generics.GenericAPIView):
    """
    POST /api/cart/ → comprueba la cesta que guarda el navegador.

    Recibe:
        {"items": [{"slug": "collar-marea", "quantity": 2}, ...]}
        y, al pagar, también "destination": "FR" (a dónde se envía)

    Devuelve:
        lines           piezas que se quedan, con nombre, foto, precio y unidades
        removed         piezas quitadas (agotadas o ya no disponibles)
        item_count      unidades en total
        subtotal_cents  suma de las piezas (impuestos incluidos)
        free_shipping   umbral del envío gratis y lo que falta para llegar
        shipping        precio, plazo y aviso de aduanas del destino (null sin destino)
        total_cents     subtotal + envío (null sin destino o si no se envía allí)

    Es POST (y no GET) porque la cesta va en el cuerpo de la petición,
    pero no guarda ni cambia nada en la base de datos.
    """

    permission_classes = [AllowAny]
    # La cesta es de cualquier visitante: no se usa la sesión ni ninguna contraseña.
    # (Así tampoco hace falta el token CSRF, que solo protege las sesiones.)
    authentication_classes = []
    serializer_class = CartInputSerializer
    http_method_names = ["post", "options"]

    def post(self, request):
        data = self.get_serializer(data=request.data)
        data.is_valid(raise_exception=True)

        cart = check_cart(data.validated_data["items"])
        context = self.get_serializer_context()

        # Envío: solo si la web dice a dónde (al pagar)
        destination = data.validated_data.get("destination")
        quote = quote_shipping(destination, cart.subtotal_cents) if destination else None
        total_cents = (
            cart.subtotal_cents + quote.price_cents if quote and quote.is_available else None
        )

        return Response(
            {
                "lines": [
                    {
                        **CartProductSerializer(line.product, context=context).data,
                        "quantity": line.quantity,
                        "line_total_cents": line.line_total_cents,
                        "max_reached": line.max_reached,
                        "was_reduced": line.was_reduced,
                    }
                    for line in cart.lines
                ],
                "removed": [
                    {
                        "slug": removed.slug,
                        # De una pieza que no está publicada no damos el nombre
                        "name": (
                            translated(removed.product, "name", context["language"])
                            if removed.product
                            else None
                        ),
                        "reason": removed.reason,
                    }
                    for removed in cart.removed
                ],
                "item_count": cart.item_count,
                "subtotal_cents": cart.subtotal_cents,
                "currency": CURRENCY,
                "free_shipping": {
                    "threshold_cents": settings.FREE_SHIPPING_THRESHOLD_CENTS,
                    "remaining_cents": cart.free_shipping_remaining_cents,
                },
                "shipping": quote.as_dict(context["language"]) if quote else None,
                "total_cents": total_cents,
            }
        )
