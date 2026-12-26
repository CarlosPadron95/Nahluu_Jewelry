"""Rutas del pago. Todas empiezan por /api/checkout/."""

from django.urls import path

from . import views

app_name = "orders"

urlpatterns = [
    path("", views.CheckoutView.as_view(), name="checkout"),
    path("status/", views.CheckoutStatusView.as_view(), name="status"),
    path("cancel/", views.CheckoutCancelView.as_view(), name="cancel"),
]
