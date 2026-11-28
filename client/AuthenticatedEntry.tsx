import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.scss';

declare const NitroConfig: Record<string, unknown>;

function BootHandoff()
{
    useEffect(() => {
        performance.mark('gobba:react-mounted');
        document.getElementById('gobba-boot')?.setAttribute('hidden', '');
        const marks = ['html', 'client-loaded', 'ticket-start', 'ticket-ready', 'react-mounted'];
        console.table(marks.map(stage => ({
            etapa: stage,
            ms: Math.round(performance.getEntriesByName('gobba:' + stage)[0]?.startTime ?? 0)
        })));
    }, []);
    return <App />;
}

performance.mark('gobba:client-loaded');

async function startGobba()
{
    const url = new URL(window.location.href);
    url.searchParams.delete('sso');
    window.history.replaceState(null, '', url);
    try
    {
        const message = document.getElementById('gobba-boot-message');
        if(message) message.textContent = 'Autenticando sua entrada…';
        performance.mark('gobba:ticket-start');
        const response = await fetch('/portal-api/ticket', {
            method: 'POST',
            credentials: 'same-origin',
            cache: 'no-store',
            headers: { 'Content-Type': 'application/json' },
            body: '{}',
            signal: AbortSignal.timeout(15000),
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
        performance.mark('gobba:ticket-ready');
        if(message) message.textContent = 'Iniciando o hotel…';
        NitroConfig['sso.ticket'] = ticket;
        createRoot(document.getElementById('root')).render(<BootHandoff />);
    }
    catch
    {
        window.location.replace('/cms/account.html?hotelError=1');
    }
}

void startGobba();
