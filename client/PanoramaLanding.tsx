import { RoomSessionEvent } from '@nitrots/nitro-renderer';
import { FC, useState, useEffect } from 'react';
import { useRoomSessionManagerEvent, useSessionInfo } from '../../hooks';
import { LayoutAvatarImageView } from '../../common';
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
        (window as Window & { gobbaHotelReady?: boolean }).gobbaHotelReady = true;
        const url = new URL(window.location.href);
        url.searchParams.delete('sso');
        window.history.replaceState(null, '', url);
    }, [userFigure]);
    if(!isVisible) return null;
    return (
        <div className="nitro-hotel-view gobba-panorama" lang="pt-BR">
            <div className="panorama-stage">
                <img className="panorama-art" src="/cms/assets/client-city/panorama.png" alt="" />
                <LayoutAvatarImageView classNames={ [ "panorama-player" ] } figure={userFigure} direction={2} />
            </div>
            <img className="panorama-brand" src="/cms/assets/logo.png" alt="Gobba Hotel" />
            <section className="panorama-news">
                <h2>Novidades do Gobba</h2>
                <p>Explore o hotel e crie seu próprio espaço.</p>
                <a href="/cms/" target="_blank" rel="noopener noreferrer">Ver novidades</a>
            </section>
        </div>
    );
};
