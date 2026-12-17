"""
Pedidos en el panel.

De momento solo se pueden VER: los pedidos los crea la web y los cambia Stripe
(pagado, caducado). Así nadie cambia por error un importe ya cobrado.
Los envíos, reembolsos y facturas llegarán en otro paso.
"""

from django.contrib import admin

from apps.core.money import format_euros
from apps.shipping.destinations import destination_name

from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    can_delete = False
    fields = ["product_name", "unit_price", "quantity", "line_total"]
    readonly_fields = fields

    @admin.display(description="precio")
    def unit_price(self, item):
        return format_euros(item.unit_price_cents)

    @admin.display(description="total")
    def line_total(self, item):
        return format_euros(item.line_total_cents)

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    inlines = [OrderItemInline]
    list_display = ["number", "created_at", "name", "email", "destination_label", "total", "status"]
    list_filter = ["status", "created_at"]
    search_fields = ["number", "email", "name"]
    date_hierarchy = "created_at"
    fieldsets = [
        (None, {"fields": ["number", "status", "created_at", "paid_at"]}),
        ("Cliente", {"fields": ["name", "email", "phone", "language"]}),
        (
            "Envío",
            {
                "fields": [
                    "address_line1",
                    "address_line2",
                    "postal_code",
                    "city",
                    "region",
                    "destination_label",
                    "shipping_zone_name",
                    "customs_notice",
                ]
            },
        ),
        ("Importes", {"fields": ["subtotal", "shipping", "total"]}),
        (
            "Stripe",
            {
                "fields": [
                    "stripe_checkout_session_id",
                    "stripe_payment_intent_id",
                    "stock_released",
                ],
                "classes": ["collapse"],
            },
        ),
    ]

    @admin.display(description="destino")
    def destination_label(self, order):
        return destination_name(order.destination)

    @admin.display(description="subtotal")
    def subtotal(self, order):
        return format_euros(order.subtotal_cents)

    @admin.display(description="envío")
    def shipping(self, order):
        return format_euros(order.shipping_cents) if order.shipping_cents else "Gratis"

    @admin.display(description="total", ordering="total_cents")
    def total(self, order):
        return format_euros(order.total_cents)

    # --- Solo lectura ---

    def get_readonly_fields(self, request, obj=None):
        return [field for fieldset in self.fieldsets for field in fieldset[1]["fields"]]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
