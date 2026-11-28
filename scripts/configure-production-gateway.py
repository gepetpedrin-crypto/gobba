#!/usr/bin/env python3
"""Generate a static client gateway without changing game asset routes."""
from pathlib import Path
source = Path("config/nginx.conf").read_text()
start = source.index("    location / {")
end = source.index("    location /assets/ {", start)
static = """    # The Vite bundle namespace must not overlap the game assets.
    root /srv/gobba-build/current;
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/css application/javascript application/json image/svg+xml;

    location = / {
        try_files /index.html =404;
        add_header Cache-Control "no-cache";
        add_header Referrer-Policy strict-origin always;
    }
    location /client-build/ {
        alias /srv/gobba-build/current/;
        add_header Cache-Control "no-cache";
        add_header X-Content-Type-Options nosniff;
    }
    # Only Vite's content-hashed JavaScript receives immutable caching.
    location ~ "^/client-build/(assets/[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8,}\\.js)$" {
        alias /srv/gobba-build/current/$1;
        add_header Cache-Control "public, max-age=31536000, immutable";
        add_header X-Content-Type-Options nosniff;
    }
    location / {
        try_files $uri =404;
        add_header Cache-Control "no-cache";
        add_header Referrer-Policy strict-origin always;
    }
"""
Path(".runtime/nitro-docker/gobba-nginx-production.conf").write_text(source[:start] + static + source[end:])
