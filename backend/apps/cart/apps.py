from django.apps import AppConfig


class CartConfig(AppConfig):
    """
    Cesta de la compra.

    La cesta se guarda en el navegador del cliente (qué piezas y cuántas).
    Esta aplicación no tiene tablas: solo comprueba esa cesta con los datos
    reales de la tienda (precios, stock y piezas publicadas).
    """

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.cart"
    verbose_name = "Cesta"
