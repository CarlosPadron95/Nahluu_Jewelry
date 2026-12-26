"""
Pagos con Stripe Checkout, integrado en nuestra web («embedded_page»).

    1. La web manda la cesta y la dirección → create_order() reserva las piezas
       y create_checkout_session() crea la sesión de pago en Stripe.
    2. La web recibe el client_secret y enseña el formulario de pago de Stripe.
       Los datos de la tarjeta van directos a Stripe: nunca pasan por nuestro servidor.
    3. Al terminar, Stripe lleva al cliente a /es/pedido?session_id=... y la web
       pregunta a sync_order_with_session() cómo ha ido.

Los importes salen siempre del pedido (de nuestra base de datos), nunca del navegador.
"""

from datetime import timedelta

import stripe
from django.conf import settings
from django.utils import timezone

from apps.shipping.destinations import destination_name

from .models import Order
from .services import mark_expired, mark_paid

# Página de la web a la que vuelve Stripe después de pagar, en cada idioma
RETURN_PATHS = {"es": "/es/pedido", "en": "/en/order"}

# Nombre de la línea del envío en el formulario de Stripe
SHIPPING_LINE_NAMES = {"es": "Envío a {destination}", "en": "Shipping to {destination}"}


class PaymentsNotConfiguredError(Exception):
    """Falta STRIPE_SECRET_KEY en el .env: la tienda no puede cobrar."""


def get_stripe_client() -> stripe.StripeClient:
    if not settings.STRIPE_SECRET_KEY:
        raise PaymentsNotConfiguredError()
    return stripe.StripeClient(settings.STRIPE_SECRET_KEY)


def without_empty(data: dict) -> dict:
    """
    Quita los campos vacíos. Stripe entiende un texto vacío como «borra este dato»
    y, en algunos campos (como el teléfono del envío), da error.
    """
    return {key: value for key, value in data.items() if value not in ("", None, [])}


def _product_data(order_item) -> dict:
    """
    Nombre y foto de la pieza para el formulario de Stripe. Stripe solo acepta fotos
    con dirección https (las de Cloudinary); en local, con fotos en /media/, no se manda.
    """
    product = order_item.product
    photos = list(product.images.all()) if product else []
    images = [photos[0].image.url] if photos and photos[0].image.url.startswith("https://") else []
    return without_empty({"name": order_item.product_name, "images": images})


def _line_items(order: Order) -> list[dict]:
    """Las piezas y el envío del pedido, como los pide Stripe."""
    items = [
        {
            "price_data": {
                "currency": order.currency.lower(),
                "unit_amount": item.unit_price_cents,
                "product_data": _product_data(item),
            },
            "quantity": item.quantity,
        }
        for item in order.items.select_related("product").prefetch_related("product__images")
    ]
    # El envío va como una línea más (si es gratis, no se pone)
    if order.shipping_cents > 0:
        name = SHIPPING_LINE_NAMES[order.language].format(
            destination=destination_name(order.destination, order.language)
        )
        items.append(
            {
                "price_data": {
                    "currency": order.currency.lower(),
                    "unit_amount": order.shipping_cents,
                    "product_data": {"name": name},
                },
                "quantity": 1,
            }
        )
    return items


def create_checkout_session(order: Order):
    """Crea en Stripe la sesión de pago del pedido y guarda su id en el pedido."""
    client = get_stripe_client()
    expires_at = timezone.now() + timedelta(minutes=settings.CHECKOUT_SESSION_MINUTES)
    # Stripe cambia {CHECKOUT_SESSION_ID} por el id de la sesión
    return_url = (
        f"{settings.FRONTEND_URL}{RETURN_PATHS[order.language]}?session_id={{CHECKOUT_SESSION_ID}}"
    )

    session = client.v1.checkout.sessions.create(
        params={
            "ui_mode": "embedded_page",
            "mode": "payment",
            "submit_type": "pay",
            "locale": order.language,
            "customer_email": order.email,
            "line_items": _line_items(order),
            # Nuestro número de pedido, para encontrarlo luego desde Stripe
            "client_reference_id": order.number,
            "metadata": {"order_number": order.number},
            "payment_intent_data": {
                "metadata": {"order_number": order.number},
                # La dirección de envío queda en el pago: ayuda a Stripe a detectar
                # fraudes y sirve de prueba si un cliente reclama el cargo a su banco
                "shipping": without_empty(
                    {
                        "name": order.name,
                        "phone": order.phone,
                        "address": without_empty(
                            {
                                "line1": order.address_line1,
                                "line2": order.address_line2,
                                "postal_code": order.postal_code,
                                "city": order.city,
                                "state": order.region,
                                "country": order.country,
                            }
                        ),
                    }
                ),
            },
            "expires_at": int(expires_at.timestamp()),
            "return_url": return_url,
        }
    )

    order.stripe_checkout_session_id = session.id
    order.save(update_fields=["stripe_checkout_session_id", "updated_at"])
    return session


def sync_order_with_session(session_id: str):
    """
    Pregunta a Stripe cómo va la sesión de pago y pone el pedido al día:
        complete + paid → pedido pagado
        expired         → pedido caducado y piezas de vuelta a la tienda

    Devuelve (pedido, sesión). Lanza Order.DoesNotExist si no es una sesión nuestra.
    """
    order = Order.objects.get(stripe_checkout_session_id=session_id)
    session = get_stripe_client().v1.checkout.sessions.retrieve(session_id)

    if session.status == "complete" and session.payment_status == "paid":
        payment_intent = session.payment_intent
        payment_intent_id = payment_intent if isinstance(payment_intent, str) else ""
        mark_paid(order, payment_intent_id)
    elif session.status == "expired":
        mark_expired(order)

    order.refresh_from_db()
    return order, session


def cancel_checkout_session(session_id: str) -> Order:
    """
    El cliente vuelve atrás para cambiar sus datos: se cierra la sesión de pago
    en Stripe y el pedido caduca, así sus piezas vuelven a la tienda al momento
    (y no se quedan reservadas 31 minutos).

    Si la sesión ya estaba pagada o caducada, no se cambia nada: solo se pone el
    pedido al día. Lanza Order.DoesNotExist si no es una sesión nuestra.
    """
    order = Order.objects.get(stripe_checkout_session_id=session_id)
    if order.status == Order.Status.PENDING_PAYMENT:
        try:
            get_stripe_client().v1.checkout.sessions.expire(session_id)
        except stripe.InvalidRequestError:
            # La sesión ya no estaba abierta (pagada o caducada): lo vemos abajo
            pass
        order, _session = sync_order_with_session(session_id)
    return order
