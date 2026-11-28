// The private Codespaces relay rewrites Origin to https://localhost:8000.
// Only accept this exact rewrite with matching Referer and browser fetch metadata.
export function allowsOrigin(headers, expected, codespaces = false) {
    if (headers['sec-fetch-site'] === 'cross-site') return false;
    if (headers.origin === expected) return true;
    if (!codespaces || headers.origin !== 'https://localhost:8000' ||
        headers['sec-fetch-site'] !== 'same-origin') return false;
    try {
        const target = new URL(expected);
        if (target.protocol !== 'https:' || !target.hostname.endsWith('-8000.app.github.dev')) return false;
        return new URL(headers.referer).origin === target.origin;
    } catch { return false; }
}
