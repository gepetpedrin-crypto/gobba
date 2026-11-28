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
# Preserve the exact previous managed version as an allowed upgrade.
previous = original
for before, after in changes.items():
    previous = previous.replace(before, after)

changes.update({
    "case NitroCommunicationDemoEvent.CONNECTION_CLOSED:": """case NitroCommunicationDemoEvent.CONNECTION_CLOSED:
                setIsReady(false);
                setIsError(true);
                setMessage('Conexão encerrada. Verificando sua sessão...');
                try
                {
                    const response = await fetch('/portal-api/me', {
                        credentials: 'same-origin', cache: 'no-store',
                        signal: AbortSignal.timeout(5000)
                    });
                    window.location.replace(response.status === 401
                        ? '/cms/account.html?sessionEnded=1'
                        : '/cms/account.html?connectionEnded=1');
                }
                catch
                {
                    window.location.replace('/cms/account.html?connectionEnded=1');
                }
                return;
            case '__gobba_unused_closed_handler__':""",
    "case NitroCommunicationDemoEvent.CONNECTION_ERROR:": """case NitroCommunicationDemoEvent.CONNECTION_ERROR:
                setIsReady(false);
                setIsError(true);
                setMessage('Conexão encerrada. Voltando à sua conta...');
                window.setTimeout(() => window.location.replace('/cms/account.html?connectionEnded=1'), 1500);
                return;
            case '__gobba_unused_error_handler__':""",
})
# Replace the complete original cases rather than leaving unreachable switch cases.
for event in ("CONNECTION_CLOSED", "CONNECTION_ERROR"):
    key = "case NitroCommunicationDemoEvent." + event + ":"
    replacement = changes.pop(key).split("            case '__gobba_unused_")[0].rstrip()
    begin = patched.index(key)
    end = patched.index("\n            case ", begin + len(key))
    patched = patched[:begin] + replacement + patched[end:]
# The connection error message was removed with the original cases.
changes.pop("setMessage('Connection Error');")
for before, after in changes.items():
    if before not in patched:
        raise SystemExit("Unexpected Nitro source: " + before)
    patched = patched.replace(before, after)
if path.read_text() not in (original, previous, patched):
    raise SystemExit("Local App changes detected; refusing overwrite.")
path.write_text(patched)
print("Gobba: connection errors localized and authentication timeout enabled.")
