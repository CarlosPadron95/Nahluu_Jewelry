"""
Lo que se hace con los pedidos: crearlos, reservar y devolver stock, y cambiar su estado.

    create_order()   comprueba la cesta, el envío y la dirección, crea el pedido
                     y reserva las piezas (baja el stock)
    release_stock()  devuelve las piezas reservadas a la tienda (solo una vez)
    mark_paid()      el pedido pasa a «pagado»
    mark_expired()   el pedido pasa a «caducado» y sus piezas vuelven a la tienda

Todo lo que toca el stock va dentro de transaction.atomic() y bloquea las filas
de los productos (select_for_update): si dos clientes compran la última unidad a la
vez, uno espera al otro y solo uno se la lleva.
"""

from dataclasses import dataclass

from django.db import transaction
from django.db.models import F
from django.utils import timezone

from apps.cart.cart import check_cart
from apps.catalog.models import Product
from apps.core.i18n import translated
from apps.shipping.destinations import SPAIN, SPAIN_REGIONS, spain_destination_for_postal_code
from apps.shipping.quotes import quote_shipping

from .models import Order, OrderItem

# --- Errores que la API convierte en mensajes para el cliente ---


class CheckoutError(Exception):
    """Algo impide crear el pedido. code sirve a la web para saber qué pasó."""

    code = "checkout_error"


class EmptyCartError(CheckoutError):
    code = "empty_cart"


class CartChangedError(CheckoutError):
    """Alguna pieza se ha agotado, ya no está o quedan menos unidades: hay que revisar la cesta."""

    code = "cart_changed"


class ShippingUnavailableError(CheckoutError):
    code = "shipping_unavailable"


class PostalCodeMismatchError(CheckoutError):
    """El código postal es de otra parte de España (por ejemplo, de Canarias con «península»)."""

    code = "postal_code_mismatch"

    def __init__(self, expected_destination: str):
        super().__init__(expected_destination)
        self.expected_destination = expected_destination


@dataclass
class CustomerData:
    """Los datos del cliente y la dirección, ya validados por el serializer."""

    email: str
    name: str
    phone: str
    address_line1: str
    address_line2: str
    postal_code: str
    city: str
    region: str
    destination: str


def country_of(destination: str) -> str:
    """País (2 letras) de un destino: "ES-CN" → "ES", "FR" → "FR"."""
    return SPAIN if destination in SPAIN_REGIONS else destination


@transaction.atomic
def create_order(items: list[dict], customer: CustomerData, language: str) -> Order:
    """
    Crea el pedido y reserva sus piezas.

    Lanza un CheckoutError si la cesta está vacía o ha cambiado, si no se envía
    a ese destino o si el código postal no es de esa parte de España.
    """
    # 1. España: el código postal tiene que ser de la parte elegida (Canarias, Baleares...)
    if customer.destination in SPAIN_REGIONS:
        expected = spain_destination_for_postal_code(customer.postal_code)
        if expected != customer.destination:
            raise PostalCodeMismatchError(expected)

    # 2. La cesta tiene que estar igual que la que vio el cliente
    cart = check_cart(items)
    if not cart.lines and not cart.removed:
        raise EmptyCartError()
    if cart.removed or any(line.was_reduced for line in cart.lines):
        raise CartChangedError()

    # 3. Envío
    quote = quote_shipping(customer.destination, cart.subtotal_cents)
    if not quote.is_available:
        raise ShippingUnavailableError()

    # 4. Reservar las piezas. Se bloquean sus filas y se vuelve a mirar el stock:
    #    entre el paso 2 y ahora, otro cliente ha podido llevarse la última unidad.
    locked = Product.objects.select_for_update().in_bulk([line.product.pk for line in cart.lines])
    for line in cart.lines:
        product = locked.get(line.product.pk)
        if product is None or product.stock < line.quantity:
            raise CartChangedError()
        Product.objects.filter(pk=product.pk).update(stock=F("stock") - line.quantity)

    # 5. Crear el pedido con la «foto» de la compra
    order = Order.objects.create(
        language=language,
        email=customer.email,
        name=customer.name,
        phone=customer.phone,
        address_line1=customer.address_line1,
        address_line2=customer.address_line2,
        postal_code=customer.postal_code,
        city=customer.city,
        region=customer.region,
        country=country_of(customer.destination),
        destination=customer.destination,
        subtotal_cents=cart.subtotal_cents,
        shipping_cents=quote.price_cents,
        total_cents=cart.subtotal_cents + quote.price_cents,
        shipping_zone_name=quote.zone.name,
        customs_notice=quote.zone.customs_notice,
    )
    OrderItem.objects.bulk_create(
        [
            OrderItem(
                order=order,
                product=line.product,
                product_slug=line.product.slug,
                # El nombre en el idioma del cliente, como lo vio al comprar
                product_name=translated(line.product, "name", language),
                unit_price_cents=line.product.price_cents,
                quantity=line.quantity,
                line_total_cents=line.line_total_cents,
            )
            for line in cart.lines
        ]
    )
    return order


@transaction.atomic
def release_stock(order: Order) -> bool:
    """
    Devuelve a la tienda las piezas reservadas por el pedido.
    Solo la primera vez: devuelve False si ya se habían devuelto.
    """
    # Se bloquea el pedido para que dos avisos a la vez no devuelvan el stock dos veces
    order = Order.objects.select_for_update().get(pk=order.pk)
    if order.stock_released:
        return False

    for item in order.items.exclude(product=None):
        Product.objects.filter(pk=item.product_id).update(stock=F("stock") + item.quantity)

    order.stock_released = True
    order.save(update_fields=["stock_released", "updated_at"])
    return True


@transaction.atomic
def mark_paid(order: Order, payment_intent_id: str = "") -> bool:
    """Marca el pedido como pagado. Devuelve False si ya lo estaba."""
    order = Order.objects.select_for_update().get(pk=order.pk)
    if order.status == Order.Status.PAID:
        return False

    order.status = Order.Status.PAID
    order.paid_at = timezone.now()
    order.stripe_payment_intent_id = payment_intent_id or order.stripe_payment_intent_id
    order.save(update_fields=["status", "paid_at", "stripe_payment_intent_id", "updated_at"])
    return True


@transaction.atomic
def mark_expired(order: Order) -> bool:
    """
    El cliente no pagó a tiempo: el pedido caduca y sus piezas vuelven a la tienda.
    Solo cambia pedidos pendientes. Devuelve False si no había nada que hacer.
    """
    order = Order.objects.select_for_update().get(pk=order.pk)
    if order.status != Order.Status.PENDING_PAYMENT:
        return False

    order.status = Order.Status.EXPIRED
    order.save(update_fields=["status", "updated_at"])
    release_stock(order)
    return True
