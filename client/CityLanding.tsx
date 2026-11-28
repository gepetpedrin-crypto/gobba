import { RoomSessionEvent } from '@nitrots/nitro-renderer';
import { FC, useState } from 'react';
import { useRoomSessionManagerEvent, useSessionInfo } from '../../hooks';
import { LayoutAvatarImageView } from '../../common';
import './CityLanding.scss';

const art = '/cms/assets/client-city/';
export const HotelView: FC<{}> = () =>
{
    const [isVisible, setIsVisible] = useState(true);
    const { userFigure = null } = useSessionInfo();
    useRoomSessionManagerEvent<RoomSessionEvent>([RoomSessionEvent.CREATED, RoomSessionEvent.ENDED], event =>
    {
        if(event.type === RoomSessionEvent.CREATED) setIsVisible(false);
        else if(event.type === RoomSessionEvent.ENDED) setIsVisible(event.openLandingView);
    });
    if(!isVisible) return null;
    return (
        <div className="nitro-hotel-view gobba-city" lang="pt-BR">
            <div className="gobba-city-scene" aria-hidden="true">
                <img className="city-skyline" src={art + 'skyline.png'} alt="" />
                <img className="city-clouds" src={art + 'clouds.png'} alt="" />
                <img className="city-left" src={art + 'left.png'} alt="" />
                <img className="city-right" src={art + 'right.png'} alt="" />
            </div>
            <img className="city-brand" src="/cms/assets/logo.png" alt="Gobba Hotel" />
            <section className="city-news">
                <h2>Novidades do Gobba</h2>
                <p>Explore o hotel e crie seu próprio espaço.</p>
                <a href="/cms/" target="_blank" rel="noopener noreferrer">Ver novidades</a>
            </section>
            <div className="avatar-image"><LayoutAvatarImageView figure={userFigure} direction={2} /></div>
        </div>
    );
};
