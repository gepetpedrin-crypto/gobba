import json
import os
import pathlib
import re

root = pathlib.Path(".runtime/nitro-docker")
compose = root / "docker-compose.yaml"
# Always derive from the pinned upstream file, preserving the database volume.
import subprocess
original = subprocess.check_output(["git", "-C", str(root), "show", "HEAD:docker-compose.yaml"], text=True)
# Remove every direct host port mapping; only the private gateway is forwarded.
original = re.sub(r"(?m)^    ports:\n(?:      - [^\n]+\n)+", "", original)
gateway = """  gobba-gateway:
    image: nginx:1.28-alpine
    ports:
      - "127.0.0.1:8000:80"
    volumes:
      - ./gobba-nginx.conf:/etc/nginx/conf.d/default.conf:ro
      - ../../cms:/usr/share/nginx/html/cms:ro
    networks:
      nitro:

"""
original = original.replace("\nnetworks:\n", "\n" + gateway + "networks:\n", 1)
name = os.environ.get("CODESPACE_NAME")
domain = os.environ.get("GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN")
if name and domain:
    host = f"{name}-8000.{domain}"
    http, ws = f"https://{host}", f"wss://{host}"
else:
    http, ws = "http://localhost:8000", "ws://localhost:8000"
portal = """  gobba-portal:
    build:
      context: ../../portal
    environment:
      DB_HOST: mysql
      DB_USER: arcturus_user
      DB_PASSWORD: arcturus_pw
      DB_NAME: arcturus
      PORTAL_ORIGIN: "ORIGIN_PLACEHOLDER"
      PORTAL_CODESPACES: "CODESPACES_PLACEHOLDER"
    networks:
      nitro:
    depends_on:
      - mysql

"""
original = original.replace("\nnetworks:\n", "\n" + portal.replace("ORIGIN_PLACEHOLDER", http).replace("CODESPACES_PLACEHOLDER", "1" if name and domain == "app.github.dev" else "0") + "networks:\n", 1)
compose.write_text(original)
path = root / "nitro/configuration/nitro-react/public/renderer-config.json"
config = json.loads(subprocess.check_output(["git", "-C", str(root), "show", "HEAD:nitro/configuration/nitro-react/public/renderer-config.json"], text=True))
def rewrite(value):
    if isinstance(value, str):
        return value.replace("ws://127.0.0.1:2096", ws + "/ws").replace("http://127.0.0.1:8080", http + "/assets").replace("http://127.0.0.1:8081", http + "/swf")
    if isinstance(value, dict):
        return {k: rewrite(v) for k, v in value.items()}
    if isinstance(value, list):
        return [rewrite(v) for v in value]
    return value
path.write_text(json.dumps(rewrite(config), indent=2) + "\n")
(root / "gobba-nginx.conf").write_text(pathlib.Path("config/nginx.conf").read_text())

# Keep the browser title and installed-app labels branded without changing upstream logic.
client = root / "nitro/nitro-react"
index = client / "index.html"
html = index.read_text()
html = html.replace("<title>Nitro</title>", "<title>Gobba Hotel</title>")
html = html.replace('name="apple-mobile-web-app-title" content="Nitro"', 'name="apple-mobile-web-app-title" content="Gobba Hotel"')
html = html.replace('name="application-name" content="Nitro"', 'name="application-name" content="Gobba Hotel"')
# Load the client only after a fresh authenticated ticket has been issued.
marker = '<!-- GOBBA_SSO_BOOTSTRAP -->'
if marker not in html:
    pattern = r'<script\s+type=["\']module["\']\s+src=["\']([^"\']+)["\']\s*>\s*</script>'
    matches = list(re.finditer(pattern, html))
    if len(matches) != 1:
        raise SystemExit("Unexpected Nitro entry script; refusing SSO bootstrap patch.")
    entry = matches[0].group(1)
    bootstrap = pathlib.Path("client/sso-bootstrap.js").read_text().replace("__NITRO_ENTRY__", json.dumps(entry))
    html = html[:matches[0].start()] + marker + '\n<script type="module">\n' + bootstrap + '\n</script>' + html[matches[0].end():]
else:
    # Regenerate from the original upstream entry to keep updates idempotent.
    upstream = subprocess.check_output(["git", "-C", str(client), "show", "81702e1a58e0619fbb28332130ff79c9ba73304f:index.html"], text=True)
    matches = list(re.finditer(r'<script\s+type=["\']module["\']\s+src=["\']([^"\']+)["\']\s*>\s*</script>', upstream))
    if len(matches) != 1:
        raise SystemExit("Unexpected Nitro entry script.")
    bootstrap = pathlib.Path("client/sso-bootstrap.js").read_text().replace("__NITRO_ENTRY__", json.dumps(matches[0].group(1)))
    html = re.sub(r'<!-- GOBBA_SSO_BOOTSTRAP -->\s*<script type="module">[\s\S]*?</script>', lambda _: marker + '\n<script type="module">\n' + bootstrap + '\n</script>', html, count=1)
index.write_text(html)

# Restore upstream landing view while preserving the Gobba browser title.
landing = client / "src/components/hotel-view"
original_view = subprocess.check_output(["git", "-C", str(client), "show", "81702e1a58e0619fbb28332130ff79c9ba73304f:src/components/hotel-view/HotelView.tsx"], text=True)
(landing / "HotelView.tsx").write_text(original_view)

# Enable the independent city composition only after all required artwork is present.
import shutil
city_art = pathlib.Path("cms/assets/client-city")
required = ("skyline.png", "clouds.png", "left.png", "right.png")
if (city_art / "panorama.png").is_file():
    shutil.copyfile("client/PanoramaLanding.tsx", landing / "HotelView.tsx")
    shutil.copyfile("client/PanoramaLanding.scss", landing / "PanoramaLanding.scss")
    print("Gobba panorama landing enabled.")
elif all((city_art / filename).is_file() for filename in required):
    shutil.copyfile("client/CityLanding.tsx", landing / "HotelView.tsx")
    shutil.copyfile("client/CityLanding.scss", landing / "CityLanding.scss")
    print("Gobba city landing enabled.")
else:
    print("Gobba city artwork pending; original landing retained.")
