from django.urls import path

from .views import WeatherCurrentView

urlpatterns = [
    path('current/', WeatherCurrentView.as_view(), name='weather_current'),
]
