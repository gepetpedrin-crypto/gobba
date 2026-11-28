// Executed before the Nitro entry module. Never reuse a ticket from the URL.
const clean = new URL(location.href);
clean.searchParams.delete('sso');
history.replaceState(null, '', clean);
async function launch() {
    try {
        const response = await fetch('/portal-api/ticket', {
            method: 'POST', credentials: 'same-origin', cache: 'no-store',
            headers: {'Content-Type':'application/json'}, body: '{}',
            referrerPolicy: 'same-origin'
        });
        if (response.status === 401) {
            location.replace('/cms/account.html');
            return;
        }
        if (!response.ok) throw new Error('Não foi possível entrar no hotel.');
        const {ticket} = await response.json();
        if (!/^[a-f0-9]{64}$/.test(ticket)) throw new Error('Entrada inválida.');
        // Nitro reads the SSO from the query string; remove it when ready.
        const temporary = new URL(clean);
        temporary.searchParams.set('sso', ticket);
        history.replaceState(null, '', temporary);
        window.gobbaHotelReady = false;
        window.setTimeout(() => {
            if (!window.gobbaHotelReady) location.replace('/cms/account.html?hotelError=1');
        }, 90000);
        await import(__NITRO_ENTRY__);
    } catch {
        location.replace('/cms/account.html?hotelError=1');
    }
}
launch();
