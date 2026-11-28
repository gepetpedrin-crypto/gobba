import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.scss';

declare const NitroConfig: Record<string, unknown>;

async function startGobba()
{
    const url = new URL(window.location.href);
    url.searchParams.delete('sso');
    window.history.replaceState(null, '', url);
    try
    {
        const response = await fetch('/portal-api/ticket', {
            method: 'POST',
            credentials: 'same-origin',
            cache: 'no-store',
            headers: { 'Content-Type': 'application/json' },
            body: '{}',
            referrerPolicy: 'strict-origin'
        });
        if(response.status === 401)
        {
            window.location.replace('/cms/account.html');
            return;
        }
        if(!response.ok) throw new Error('Hotel unavailable');
        const { ticket } = await response.json();
        if(typeof ticket !== 'string' || !/^[a-f0-9]{64}$/.test(ticket)) throw new Error('Invalid ticket');
        NitroConfig['sso.ticket'] = ticket;
        createRoot(document.getElementById('root')).render(<App />);
    }
    catch
    {
        window.location.replace('/cms/account.html?hotelError=1');
    }
}

void startGobba();
