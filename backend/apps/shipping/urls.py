"""Rutas de envíos. Todas empiezan por /api/shipping/."""

from django.urls import path

from . import views

app_name = "shipping"

urlpatterns = [
    path("destinations/", views.DestinationListView.as_view(), name="destinations"),
]
