#!/usr/bin/env python3
"""Patch only the pinned Nitro authentication failure handlers."""
from pathlib import Path
import subprocess

root = Path(".runtime/nitro-docker/nitro/nitro-react")
relative = "src/App.tsx"
path = root / relative
original = subprocess.check_output(["git", "-C", str(root), "show", "81702e1a58e0619fbb28332130ff79c9ba73304f:" + relative], text=True)
patched = original
changes = {
    "setMessage('Handshake Failed');": "setMessage('Não foi possível autenticar. Voltando à sua conta...');\n                window.setTimeout(() => window.location.replace('/cms/account.html?hotelError=1'), 1500);",
    "setMessage('Connection Error');": "setMessage('Conexão encerrada.');",
    "GetCommunication().init();": """GetCommunication().init();
                    // Some rejected connections never deliver a handshake failure event.
                    window.setTimeout(() => {
                        if (!gobbaAuthenticated.current) window.location.replace('/cms/account.html?hotelError=1');
                    }, 25000);""",
    "case NitroCommunicationDemoEvent.CONNECTION_AUTHENTICATED:": "case NitroCommunicationDemoEvent.CONNECTION_AUTHENTICATED:\n                gobbaAuthenticated.current = true;",
    "FC, useCallback, useEffect, useState": "FC, useCallback, useEffect, useState, useRef",
    "const [ isReady, setIsReady ] = useState(false);": "const gobbaAuthenticated = useRef(false);\n    const [ isReady, setIsReady ] = useState(false);",
}
for before, after in changes.items():
    if before not in patched:
        raise SystemExit("Unexpected Nitro source: " + before)
    patched = patched.replace(before, after)
if path.read_text() not in (original, patched):
    raise SystemExit("Local App changes detected; refusing overwrite.")
path.write_text(patched)
print("Gobba: connection errors localized and authentication timeout enabled.")
