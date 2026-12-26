"""
API del pago.

    POST /api/checkout/          crea el pedido, reserva las piezas y abre el pago en Stripe
    GET  /api/checkout/status/   cómo ha ido el pago (la página a la que vuelve Stripe)
    POST /api/checkout/cancel/   el cliente vuelve atrás: se cierra el pago y se liberan las piezas
"""

import logging

import stripe
from django.db import transaction
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle
from rest_framework.views import APIView

from apps.core.i18n import get_request_language

from .models import Order
from .payments import (
    PaymentsNotConfiguredError,
    cancel_checkout_session,
    create_checkout_session,
    sync_order_with_session,
)
from .serializers import CheckoutSerializer, CheckoutStatusQuerySerializer
from .services import (
    CartChangedError,
    CheckoutError,
    CustomerData,
    PostalCodeMismatchError,
    create_order,
)

logger = logging.getLogger(__name__)


def error(code: str, http_status: int, **extra) -> Response:
    """Respuesta de error con un código que la web traduce al idioma del cliente."""
    return Response({"code": code, **extra}, status=http_status)


class CheckoutView(APIView):
    """
    POST /api/checkout/?lang=es

    Recibe la cesta, los datos del cliente y la dirección (ver CheckoutSerializer).
    Si todo está bien, crea el pedido, reserva las piezas y devuelve:
        {"client_secret": "...", "order_number": "NH-2026-00001"}
    La web usa client_secret para enseñar el formulario de pago de Stripe.

    Errores (con "code" para que la web enseñe el mensaje en su idioma):
        400  datos que faltan o no valen, cesta vacía, destino sin envío,
             código postal de otra parte de España (postal_code_mismatch)
        409  la cesta ha cambiado (cart_changed): hay que revisarla
        502  Stripe no responde
        503  los pagos no están configurados (falta STRIPE_SECRET_KEY)
    """

    permission_classes = [AllowAny]
    authentication_classes = []
    # Cada intento reserva piezas: además del límite general, uno propio más bajo
    throttle_classes = [AnonRateThrottle, ScopedRateThrottle]
    throttle_scope = "checkout"

    def post(self, request):
        language = get_request_language(request)
        data = CheckoutSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        values = data.validated_data
        customer = CustomerData(**{key: value for key, value in values.items() if key != "items"})

        try:
            # Todo junto: si Stripe falla, el pedido no se crea y el stock no se toca
            with transaction.atomic():
                order = create_order(values["items"], customer, language)
                session = create_checkout_session(order)
        except PostalCodeMismatchError as exc:
            return error(
                exc.code, status.HTTP_400_BAD_REQUEST, expected_destination=exc.expected_destination
            )
        except CartChangedError as exc:
            return error(exc.code, status.HTTP_409_CONFLICT)
        except CheckoutError as exc:
            return error(exc.code, status.HTTP_400_BAD_REQUEST)
        except PaymentsNotConfiguredError:
            logger.error("Falta STRIPE_SECRET_KEY: no se pueden crear pagos")
            return error("payments_not_configured", status.HTTP_503_SERVICE_UNAVAILABLE)
        except stripe.StripeError:
            logger.exception("Stripe no ha podido crear la sesión de pago")
            return error("payment_provider_error", status.HTTP_502_BAD_GATEWAY)

        return Response(
            {"client_secret": session.client_secret, "order_number": order.number},
            status=status.HTTP_201_CREATED,
        )


class CheckoutStatusView(APIView):
    """
    GET /api/checkout/status/?session_id=cs_...

    La llama la página a la que vuelve Stripe. Pregunta a Stripe cómo ha ido,
    pone el pedido al día y devuelve:
        {"status": "complete" | "open" | "expired",
         "order": {"number", "status", "email", "total_cents", "currency"}}

    «open» quiere decir que el pago no se completó: el cliente puede volver a intentarlo.
    """

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        query = CheckoutStatusQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)

        try:
            order, session = sync_order_with_session(query.validated_data["session_id"])
        except Order.DoesNotExist:
            return error("not_found", status.HTTP_404_NOT_FOUND)
        except PaymentsNotConfiguredError:
            return error("payments_not_configured", status.HTTP_503_SERVICE_UNAVAILABLE)
        except stripe.StripeError:
            logger.exception("Stripe no ha podido decir cómo va la sesión de pago")
            return error("payment_provider_error", status.HTTP_502_BAD_GATEWAY)

        return Response(
            {
                "status": session.status,
                "order": {
                    "number": order.number,
                    "status": order.status,
                    "email": order.email,
                    "total_cents": order.total_cents,
                    "currency": order.currency,
                },
            }
        )


class CheckoutCancelView(APIView):
    """
    POST /api/checkout/cancel/   {"session_id": "cs_..."}

    La llama la página de pago cuando el cliente pulsa «Cambiar» para corregir
    sus datos. Cierra la sesión de pago y devuelve las piezas a la tienda.
    Devuelve el estado del pedido: {"order_status": "expired"} (o "paid" si ya
    estaba pagado, que entonces no se toca).
    """

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        data = CheckoutStatusQuerySerializer(data=request.data)
        data.is_valid(raise_exception=True)

        try:
            order = cancel_checkout_session(data.validated_data["session_id"])
        except Order.DoesNotExist:
            return error("not_found", status.HTTP_404_NOT_FOUND)
        except PaymentsNotConfiguredError:
            return error("payments_not_configured", status.HTTP_503_SERVICE_UNAVAILABLE)
        except stripe.StripeError:
            logger.exception("Stripe no ha podido cerrar la sesión de pago")
            return error("payment_provider_error", status.HTTP_502_BAD_GATEWAY)

        return Response({"order_status": order.status})
