import { RoomSessionEvent } from '@nitrots/nitro-renderer';
import { FC, useState, useEffect } from 'react';
import { useRoomSessionManagerEvent, useSessionInfo } from '../../hooks';
import { LayoutAvatarImageView } from '../../common';
import { GetSessionDataManager } from '../../api';
import './PanoramaLanding.scss';

export const HotelView: FC<{}> = () =>
{
    const [isVisible, setIsVisible] = useState(true);
    const { userFigure = null } = useSessionInfo();
    useRoomSessionManagerEvent<RoomSessionEvent>([RoomSessionEvent.CREATED, RoomSessionEvent.ENDED], event =>
    {
        if(event.type === RoomSessionEvent.CREATED) setIsVisible(false);
        else if(event.type === RoomSessionEvent.ENDED) setIsVisible(event.openLandingView);
    });
    useEffect(() =>
    {
        if(!userFigure) return;
        const url = new URL(window.location.href);
        url.searchParams.delete('sso');
        window.history.replaceState(null, '', url);
    }, [userFigure]);
    useEffect(() =>
    {
        if(!isVisible || !userFigure) return;
        const userId = GetSessionDataManager().userId;
        if(!Number.isInteger(userId) || userId <= 0) return;
        const avatar = document.querySelector<HTMLElement>('.gobba-panorama .panorama-player');
        if(!avatar) return;
        const save = () =>
        {
            const match = avatar.style.backgroundImage.match(/^url\(["']?(data:image\/png;base64,[A-Za-z0-9+/=]+)["']?\)$/);
            if(!match || match[1].length > 200000) return;
            try
            {
                localStorage.setItem('gobba.avatar.preview', JSON.stringify({ userId, figure: userFigure, image: match[1] }));
            }
            catch { /* A blocked or full browser cache must not affect the hotel. */ }
        };
        const observer = new MutationObserver(save);
        observer.observe(avatar, { attributes: true, attributeFilter: ['style'] });
        save();
        return () => observer.disconnect();
    }, [isVisible, userFigure]);
    if(!isVisible) return null;
    return (
        <div className="nitro-hotel-view gobba-panorama" lang="pt-BR">
            <div className="panorama-stage">
                <img className="panorama-art" src="/cms/assets/client-city/panorama.png" alt="" />
                <LayoutAvatarImageView key={userFigure || 'empty'} classNames={ [ "panorama-player" ] } figure={userFigure} direction={2} />
            </div>
            <img className="panorama-brand" src="/cms/assets/logo.png" alt="Gobba Hotel" />
            <a className="panorama-back" href="/cms/account.html" title="Voltar ao CMS" aria-label="Voltar à minha página">
                <svg width="28" height="28" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
                    <path fill="#17364d" d="M9 2h4v3h-3v3h12v8H10v3h3v3H9v-3H6v-3H3v-3H0v-2h3V8h3V5h3z" />
                    <path fill="#fff2b4" d="M9 5h2v2H8v3h12v4H8v3h3v2H9v-2H6v-3H3v-4h3V7h3z" />
                    <path fill="#e5b347" d="M3 12h17v2H8v3h3v2H9v-2H6v-3H3z" />
                </svg>
            </a>
            <section className="panorama-news">
                <h2>Novidades do Gobba</h2>
                <p>Explore o hotel e crie seu próprio espaço.</p>
                <a href="/cms/" target="_blank" rel="noopener noreferrer">Ver novidades</a>
            </section>
        </div>
    );
};
