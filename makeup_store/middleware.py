from django.shortcuts import redirect

class AdminRedirectMiddleware:
    """Redirect requests to /admin/ to /admin-dashboard/ to hide Django admin.
    If you still need Django admin for superusers, remove or adjust this middleware.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        path = request.path
        # If path targets Django admin, allow only superusers; others redirect to custom admin.
        if path.startswith('/admin/') or path == '/admin':
            user = getattr(request, 'user', None)
            # If the user is authenticated and a superuser, allow access to Django admin
            if user and getattr(user, 'is_authenticated', False) and getattr(user, 'is_superuser', False):
                return self.get_response(request)
            # otherwise redirect to custom admin dashboard
            return redirect('/admin-dashboard/')

        return self.get_response(request)
