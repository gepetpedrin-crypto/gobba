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
                <img src="/cms/assets/icons/back.png" alt="" width="40" height="40" />
            </a>
            <section className="panorama-news">
                <h2>Novidades do Gobba</h2>
                <p>Explore o hotel e crie seu próprio espaço.</p>
                <a href="/cms/" target="_blank" rel="noopener noreferrer">Ver novidades</a>
            </section>
        </div>
    );
};
