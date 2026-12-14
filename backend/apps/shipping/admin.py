"""
Zonas de envío en el panel.

Andrea (o Carlos) crea aquí las zonas con sus países, precio, plazo y envío gratis.
"""

from django.contrib import admin

from apps.core.money import format_euros

from .destinations import destination_name
from .forms import ShippingZoneAdminForm
from .models import ShippingZone

# En la lista de zonas, cuántos destinos se nombran antes de poner «y X más»
DESTINATIONS_IN_LIST = 4


@admin.register(ShippingZone)
class ShippingZoneAdmin(admin.ModelAdmin):
    form = ShippingZoneAdminForm
    list_display = [
        "name",
        "destinations_summary",
        "price_in_euros",
        "free_from_in_euros",
        "delivery_estimate_es",
        "customs_notice",
        "is_active",
    ]
    list_filter = ["is_active", "customs_notice"]
    search_fields = ["name"]
    readonly_fields = ["created_at", "updated_at"]
    fieldsets = [
        (None, {"fields": ["name", "is_active"]}),
        ("Destinos", {"fields": ["destinations"]}),
        ("Precio", {"fields": ["price", "free_shipping_from"]}),
        (
            "Lo que ve el cliente",
            {"fields": ["delivery_estimate_es", "delivery_estimate_en", "customs_notice"]},
        ),
        ("Fechas", {"fields": ["created_at", "updated_at"], "classes": ["collapse"]}),
    ]

    @admin.display(description="destinos")
    def destinations_summary(self, obj):
        names = sorted(destination_name(code) for code in obj.destinations)
        if len(names) <= DESTINATIONS_IN_LIST:
            return ", ".join(names)
        return (
            f"{', '.join(names[:DESTINATIONS_IN_LIST])} y {len(names) - DESTINATIONS_IN_LIST} más"
        )

    @admin.display(description="precio", ordering="price_cents")
    def price_in_euros(self, obj):
        return format_euros(obj.price_cents)

    @admin.display(description="gratis desde", ordering="free_shipping_from_cents")
    def free_from_in_euros(self, obj):
        if obj.free_shipping_from_cents is None:
            return "—"
        return format_euros(obj.free_shipping_from_cents)
