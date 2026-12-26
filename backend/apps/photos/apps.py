from django.apps import AppConfig
from django.db.models.signals import post_delete


class PhotosConfig(AppConfig):
    name = "apps.photos"
    verbose_name = "Fotos"

    def ready(self):
        from . import services

        post_delete.connect(services.delete_picture, sender="photos.Photo")
