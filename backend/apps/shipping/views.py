"""API de envíos."""

from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.i18n import get_request_language

from .destinations import destination_choices
from .models import ShippingZone


class DestinationListView(APIView):
    """
    GET /api/shipping/destinations/?lang=es

    Los destinos a los que se envía (los de las zonas activas), con su nombre
    en el idioma pedido y ordenados por nombre. Es la lista del desplegable
    «País de envío» al pagar:

        {"destinations": [{"code": "DE", "name": "Alemania"}, ...]}
    """

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        language = get_request_language(request)
        available = {
            code
            for destinations in ShippingZone.objects.active().values_list("destinations", flat=True)
            for code in destinations
        }
        return Response(
            {
                "destinations": [
                    {"code": code, "name": name}
                    for code, name in destination_choices(language)
                    if code in available
                ]
            }
        )
