"""Rutas de la cesta. Todas empiezan por /api/cart/."""

from django.urls import path

from . import views

app_name = "cart"

urlpatterns = [
    path("", views.CartCheckView.as_view(), name="check"),
]
