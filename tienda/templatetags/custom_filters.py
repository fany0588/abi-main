# tienda/templatetags/custom_filters.py
from django import template

register = template.Library()

@register.filter
def get_item(dictionary, key):
    """Obtiene un item de un diccionario por clave"""
    try:
        return dictionary.get(int(key))
    except (ValueError, TypeError):
        return None