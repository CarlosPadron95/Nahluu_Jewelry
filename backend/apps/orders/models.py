"""
Pedidos.

Un pedido guarda una FOTO de la compra en el momento de pagar: nombre y precio
de cada pieza, envío, totales y dirección. Si mañana cambia el precio de una pieza
o se borra, el pedido sigue diciendo lo que se cobró.

Con estos datos (cada línea, el envío y el destino) se podrá calcular más adelante
el desglose de impuestos que pida el gestor.

Estados:
    pending_payment  creado; el cliente está pagando y las piezas están reservadas
    paid             Stripe ha confirmado el pago
    expired          se acabó el tiempo para pagar; las piezas vuelven a la tienda
"""

from django.db import models

from apps.core.money import CURRENCY, format_euros


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING_PAYMENT = "pending_payment", "Pendiente de pago"
        PAID = "paid", "Pagado"
        EXPIRED = "expired", "Caducado (sin pagar)"

    # Número que ve el cliente: NH-2026-00001 (se pone al guardar por primera vez).
    # null=True porque, justo al crearlo, aún no tiene número, y dos pedidos sin
    # número a la vez chocarían con unique=True si fuera un texto vacío.
    number = models.CharField(  # noqa: DJ001
        "número", max_length=20, unique=True, null=True, editable=False
    )
    status = models.CharField(
        "estado", max_length=20, choices=Status.choices, default=Status.PENDING_PAYMENT
    )
    language = models.CharField("idioma", max_length=2, default="es")

    # --- Cliente ---
    email = models.EmailField("email")
    name = models.CharField("nombre", max_length=120)
    phone = models.CharField("teléfono", max_length=30, blank=True)

    # --- Dirección de envío ---
    address_line1 = models.CharField("dirección", max_length=200)
    address_line2 = models.CharField("dirección (2.ª línea)", max_length=200, blank=True)
    postal_code = models.CharField("código postal", max_length=20)
    city = models.CharField("ciudad", max_length=100)
    region = models.CharField("provincia o región", max_length=100, blank=True)
    # País (2 letras) y destino de envío (igual, salvo España: ES, ES-CN, ES-IB...)
    country = models.CharField("país", max_length=2)
    destination = models.CharField("destino", max_length=5)

    # --- Importes (en céntimos, impuestos incluidos) ---
    subtotal_cents = models.PositiveIntegerField("subtotal (céntimos)")
    shipping_cents = models.PositiveIntegerField("envío (céntimos)")
    total_cents = models.PositiveIntegerField("total (céntimos)")
    currency = models.CharField("moneda", max_length=3, default=CURRENCY)

    # --- Envío (copiado de la zona al hacer el pedido) ---
    shipping_zone_name = models.CharField("zona de envío", max_length=80)
    customs_notice = models.BooleanField("se avisó de aduanas", default=False)

    # --- Stripe ---
    # null=True por lo mismo que number: se rellena un momento después de crear el pedido
    stripe_checkout_session_id = models.CharField(  # noqa: DJ001
        "sesión de pago de Stripe", max_length=255, unique=True, null=True, blank=True
    )
    stripe_payment_intent_id = models.CharField("pago de Stripe", max_length=255, blank=True)

    # True cuando las piezas ya han vuelto a la tienda (para no devolverlas dos veces)
    stock_released = models.BooleanField("stock devuelto", default=False)

    created_at = models.DateTimeField("creado", auto_now_add=True)
    paid_at = models.DateTimeField("pagado", null=True, blank=True)
    updated_at = models.DateTimeField("modificado", auto_now=True)

    class Meta:
        verbose_name = "pedido"
        verbose_name_plural = "pedidos"
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                name="pedido_total_igual_a_subtotal_mas_envio",
                condition=models.Q(
                    total_cents=models.F("subtotal_cents") + models.F("shipping_cents")
                ),
            ),
        ]

    def __str__(self):
        return self.number or f"Pedido sin número ({self.pk})"

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        # El número sale del id, que solo existe después de guardar la primera vez
        if not self.number:
            self.number = f"NH-{self.created_at.year}-{self.pk:05d}"
            super().save(update_fields=["number"])

    @property
    def total_display(self) -> str:
        return format_euros(self.total_cents)


class OrderItem(models.Model):
    """Una pieza del pedido, con su nombre y precio de ese momento."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    # Si algún día se borra el producto, la línea del pedido se queda (sin enlace)
    product = models.ForeignKey(
        "catalog.Product", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    product_slug = models.SlugField("slug", max_length=140)
    product_name = models.CharField("pieza", max_length=120)
    unit_price_cents = models.PositiveIntegerField("precio por unidad (céntimos)")
    quantity = models.PositiveIntegerField("unidades")
    line_total_cents = models.PositiveIntegerField("total de la línea (céntimos)")

    class Meta:
        verbose_name = "pieza del pedido"
        verbose_name_plural = "piezas del pedido"
        ordering = ["pk"]

    def __str__(self):
        return f"{self.quantity} × {self.product_name}"
