"""
Comprobación de la cesta.

La web manda lo que tiene guardado en el navegador: [{slug, quantity}, ...].
Aquí lo comparamos con la tienda de verdad:

- Piezas que no existen, que no están publicadas o que se han agotado → se quitan.
- Más unidades de las que quedan (o más de 10) → se bajan a las que se pueden comprar.
- Precios y subtotal salen siempre de la base de datos, nunca del navegador:
  así nadie puede cambiar un precio tocando su cesta.

Nunca se dice cuántas unidades quedan exactamente: solo si ya se ha llegado
al máximo (max_reached), para que la web desactive el botón «+».
"""

from dataclasses import dataclass, field

from django.conf import settings

from apps.catalog.models import Product

# Por qué se ha quitado una pieza de la cesta
REMOVED_SOLD_OUT = "sold_out"  # se ha agotado
REMOVED_UNAVAILABLE = "unavailable"  # ya no existe o no está publicada


def max_quantity(product: Product) -> int:
    """Unidades de esta pieza que se pueden tener en la cesta."""
    return min(product.stock, settings.CART_MAX_QUANTITY_PER_ITEM)


@dataclass
class CartLine:
    """Una pieza que se queda en la cesta."""

    product: Product
    quantity: int
    # True si hemos bajado la cantidad que venía del navegador
    was_reduced: bool = False

    @property
    def line_total_cents(self) -> int:
        return self.product.price_cents * self.quantity

    @property
    def max_reached(self) -> bool:
        """True si ya no se pueden añadir más unidades de esta pieza."""
        return self.quantity >= max_quantity(self.product)


@dataclass
class RemovedLine:
    """Una pieza que hemos quitado de la cesta, y por qué."""

    slug: str
    reason: str
    # Solo la sabemos si la pieza sigue publicada (agotada)
    product: Product | None = None


@dataclass
class CheckedCart:
    """La cesta ya comprobada."""

    lines: list[CartLine] = field(default_factory=list)
    removed: list[RemovedLine] = field(default_factory=list)

    @property
    def item_count(self) -> int:
        """Número total de unidades (el numerito de la cesta)."""
        return sum(line.quantity for line in self.lines)

    @property
    def subtotal_cents(self) -> int:
        return sum(line.line_total_cents for line in self.lines)

    @property
    def free_shipping_remaining_cents(self) -> int:
        """Lo que falta para el envío gratis (0 si ya lo tiene)."""
        return max(0, settings.FREE_SHIPPING_THRESHOLD_CENTS - self.subtotal_cents)


def merge_items(items: list[dict]) -> dict[str, int]:
    """
    Junta las líneas repetidas (la misma pieza dos veces) sumando sus unidades.

    Devuelve {slug: unidades} en el mismo orden en que llegaron
    (los diccionarios de Python conservan el orden).
    """
    quantities: dict[str, int] = {}
    for item in items:
        slug = item["slug"]
        quantities[slug] = quantities.get(slug, 0) + item["quantity"]
    return quantities


def check_cart(items: list[dict]) -> CheckedCart:
    """Compara la cesta del navegador con la tienda y devuelve la cesta correcta."""
    quantities = merge_items(items)

    # Una sola consulta para todas las piezas (y otra para sus fotos)
    products = {
        product.slug: product
        for product in Product.objects.for_shop().filter(slug__in=list(quantities))
    }

    cart = CheckedCart()
    for slug, requested in quantities.items():
        product = products.get(slug)

        if product is None:
            cart.removed.append(RemovedLine(slug=slug, reason=REMOVED_UNAVAILABLE))
        elif product.is_sold_out:
            cart.removed.append(RemovedLine(slug=slug, reason=REMOVED_SOLD_OUT, product=product))
        else:
            quantity = min(requested, max_quantity(product))
            cart.lines.append(
                CartLine(product=product, quantity=quantity, was_reduced=quantity < requested)
            )

    return cart
