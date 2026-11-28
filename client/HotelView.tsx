import { RoomSessionEvent } from '@nitrots/nitro-renderer';
import { FC, useState } from 'react';
import { useRoomSessionManagerEvent } from '../../hooks';
import './GobbaLanding.scss';

export const HotelView: FC<{}> = () =>
{
    const [isVisible, setIsVisible] = useState(true);
    useRoomSessionManagerEvent<RoomSessionEvent>([RoomSessionEvent.CREATED, RoomSessionEvent.ENDED], event =>
    {
        if(event.type === RoomSessionEvent.CREATED) setIsVisible(false);
        else if(event.type === RoomSessionEvent.ENDED) setIsVisible(event.openLandingView);
    });
    if(!isVisible) return null;
    return (
        <div className="nitro-hotel-view gobba-landing" lang="pt-BR">
            <img className="gobba-landing-art" src="/cms/assets/hero.png" alt="" />
            <section className="gobba-landing-card" aria-label="Boas-vindas">
                <img className="gobba-landing-logo" src="/cms/assets/logo.png" alt="Gobba Hotel" />
                <h1>Bem-vindo ao Gobba!</h1>
                <p>Seu mundo, suas histórias. Explore os quartos, crie seu espaço e descubra novas possibilidades.</p>
                <p className="gobba-landing-tip">Use o navegador de quartos na barra inferior para começar.</p>
                <a href="/cms/" target="_blank" rel="noopener noreferrer">Visitar o portal ↗</a>
            </section>
        </div>
    );
};
