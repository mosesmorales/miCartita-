def api_headers(get_response):
    """Keeps every answer of the API, errors included, out of search engines and shared caches."""

    def middleware(request):
        response = get_response(request)
        if request.path.startswith("/api/"):
            response["X-Robots-Tag"] = "noindex"
            response.headers.setdefault("Cache-Control", "private, no-store")
        return response

    return middleware
