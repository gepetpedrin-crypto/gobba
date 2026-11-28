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
config = rewrite(config)
subprocess.run(["python3", "scripts/apply-localization.py"], check=True)
config["external.texts.url"] = [http + "/cms/localization/ExternalTexts.json", http + "/cms/localization/UITexts.json"]
config["furnidata.url"] = http + "/cms/localization/FurnitureData.json"
config["productdata.url"] = http + "/cms/localization/ProductData.json"
path.write_text(json.dumps(config, indent=2) + "\n")
(root / "gobba-nginx.conf").write_text(pathlib.Path("config/nginx.conf").read_text())

# Keep the browser title and installed-app labels branded without changing upstream logic.
client = root / "nitro/nitro-react"
index = client / "index.html"
html = subprocess.check_output(["git", "-C", str(client), "show", "81702e1a58e0619fbb28332130ff79c9ba73304f:index.html"], text=True)
html = html.replace("<title>Nitro</title>", "<title>Gobba Hotel</title>")
html = html.replace('name="apple-mobile-web-app-title" content="Nitro"', 'name="apple-mobile-web-app-title" content="Gobba Hotel"')
html = html.replace('name="application-name" content="Nitro"', 'name="application-name" content="Gobba Hotel"')
sso_line = '"sso.ticket": (new URLSearchParams(window.location.search).get(\'sso\') || null),'
if html.count(sso_line) != 1:
    raise SystemExit("Unexpected Nitro SSO configuration; refusing patch.")
html = html.replace(sso_line, '"sso.ticket": null,')
html = html.replace('<html lang="en">', '<html lang="pt-BR">')
boot = pathlib.Path("client/BootSplash.html").read_text()
if html.count('<div id="root"') != 1:
    raise SystemExit("Unexpected Nitro root markup.")
html = html.replace('<div id="root"', boot + '\n    <div id="root"', 1)
index.write_text(html)
entry = client / "src/index.tsx"
upstream_entry = subprocess.check_output(["git", "-C", str(client), "show", "81702e1a58e0619fbb28332130ff79c9ba73304f:src/index.tsx"], text=True)
new_entry = pathlib.Path("client/AuthenticatedEntry.tsx").read_text()
previous_entry = "import { createRoot } from 'react-dom/client';\nimport { App } from './App';\nimport './index.scss';\n\ndeclare const NitroConfig: Record<string, unknown>;\n\nasync function startGobba()\n{\n    const url = new URL(window.location.href);\n    url.searchParams.delete('sso');\n    window.history.replaceState(null, '', url);\n    try\n    {\n        const response = await fetch('/portal-api/ticket', {\n            method: 'POST',\n            credentials: 'same-origin',\n            cache: 'no-store',\n            headers: { 'Content-Type': 'application/json' },\n            body: '{}',\n            referrerPolicy: 'strict-origin'\n        });\n        if(response.status === 401)\n        {\n            window.location.replace('/cms/account.html');\n            return;\n        }\n        if(!response.ok) throw new Error('Hotel unavailable');\n        const { ticket } = await response.json();\n        if(typeof ticket !== 'string' || !/^[a-f0-9]{64}$/.test(ticket)) throw new Error('Invalid ticket');\n        NitroConfig['sso.ticket'] = ticket;\n        createRoot(document.getElementById('root')).render(<App />);\n    }\n    catch\n    {\n        window.location.replace('/cms/account.html?hotelError=1');\n    }\n}\n\nvoid startGobba();\n"
if entry.read_text() not in (upstream_entry, previous_entry, new_entry):
    raise SystemExit("Local Nitro entry changes detected; refusing overwrite.")
entry.write_text(new_entry)
subprocess.run(["python3", "scripts/patch-client-errors.py"], check=True)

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
