from django.apps import AppConfig


class ShippingConfig(AppConfig):
    """
    Envíos: zonas con sus países, precio, plazo y envío gratis.

    Las zonas se crean y se cambian desde el panel, sin tocar código.
    """

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.shipping"
    verbose_name = "Envíos"
