"""Formulario de las zonas de envío en el panel."""

from decimal import Decimal

from django import forms
from django.contrib.admin.widgets import FilteredSelectMultiple

from apps.core.money import cents_to_euros, euros_to_cents

from .destinations import destination_choices
from .models import ShippingZone


class ShippingZoneAdminForm(forms.ModelForm):
    """
    Formulario de una zona de envío.

    - Los precios se escriben en euros (4,90) y se guardan en céntimos.
    - Los destinos se eligen de una lista con buscador: a la izquierda los
      disponibles y a la derecha los elegidos (como los permisos de Django).
    """

    destinations = forms.MultipleChoiceField(
        label="Destinos",
        # Se rellena al crear el formulario (ver __init__)
        choices=[],
        widget=FilteredSelectMultiple("destinos", is_stacked=False),
        help_text="Países (y partes de España) a los que se envía con este precio.",
    )
    price = forms.DecimalField(
        label="Precio del envío (€)",
        max_digits=7,
        decimal_places=2,
        min_value=Decimal("0"),
        localize=True,
        help_text="Lo que paga el cliente por el envío. Por ejemplo: 4,90. Con 0, es gratis.",
    )
    free_shipping_from = forms.DecimalField(
        label="Envío gratis desde (€)",
        max_digits=8,
        decimal_places=2,
        min_value=Decimal("0.01"),
        localize=True,
        required=False,
        help_text="Si la cesta llega a este importe, el envío es gratis. Vacío: sin envío gratis.",
    )

    class Meta:
        model = ShippingZone
        fields = [
            "name",
            "destinations",
            "delivery_estimate_es",
            "delivery_estimate_en",
            "customs_notice",
            "is_active",
        ]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["destinations"].choices = destination_choices("es")
        # Al editar una zona, enseñamos sus precios en euros
        if self.instance.pk:
            self.initial["price"] = cents_to_euros(self.instance.price_cents)
            if self.instance.free_shipping_from_cents is not None:
                self.initial["free_shipping_from"] = cents_to_euros(
                    self.instance.free_shipping_from_cents
                )

    def clean(self):
        cleaned_data = super().clean()
        price = cleaned_data.get("price")
        if price is not None:
            self.instance.price_cents = euros_to_cents(price)
        free_from = cleaned_data.get("free_shipping_from")
        self.instance.free_shipping_from_cents = (
            euros_to_cents(free_from) if free_from is not None else None
        )
        return cleaned_data
