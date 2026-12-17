from django.apps import AppConfig


class OrdersConfig(AppConfig):
    """
    Pedidos: lo que compra cada cliente, a dónde se envía y si ya está pagado.

    El pago se hace con Stripe (ver payments.py). Mientras el cliente paga,
    las piezas quedan reservadas para que nadie más se las lleve.
    """

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.orders"
    verbose_name = "Pedidos"
