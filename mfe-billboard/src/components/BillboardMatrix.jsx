import React, { useEffect, useMemo, useState } from 'react';
import eventBus from 'shared/eventBus';
import './BillboardMatrix.css';

const ADS = [
  { headline: 'PIXEL COLA', text: 'TASTE THE FUTURE', bg: '#1a0a00', accent: '#ff8800' },
  { headline: 'NEON BANK', text: 'YOUR CREDITS ARE SAFE', bg: '#001a1a', accent: '#00ff88' },
  { headline: 'SYNTH WEAR', text: 'DRESS LIKE TOMORROW', bg: '#0a001a', accent: '#8b5cf6' },
];

const HACKED_MESSAGES = {
  storm: [{ headline: 'WARNING', text: 'STORM WARNING - EVACUATE NOW', bg: '#1a0a00', accent: '#ff8800' }],
  blackout: [{ headline: 'BLACKOUT', text: 'TOTAL BLACKOUT - SYSTEM FAILURE', bg: '#0a0a0a', accent: '#ff003c' }],
  riot: [
    { headline: 'REVOLUTION', text: 'REVOLUTION - NOW', bg: '#1a0000', accent: '#ff003c' },
    { headline: 'TRUTH', text: 'THEY ARE LYING TO US', bg: '#0a0000', accent: '#ff003c' },
    { headline: 'RESIST', text: 'JOIN THE RESISTANCE', bg: '#1a0000', accent: '#ff003c' },
  ],
  love: [{ headline: 'PEACE', text: 'LOVE IS THE ANSWER', bg: '#1a001a', accent: '#ff69b4' }],
};

const BANNER_BY_COMMAND = {
  storm: 'ALERT - TOXIC STORM INCOMING',
  blackout: 'EMERGENCY - PUBLIC DISPLAYS UNDER ATTACK',
  riot: 'RESISTANCE SIGNAL DETECTED - CITYWIDE BROADCAST',
  love: 'POSITIVE SIGNAL - PEACE MODE ACTIVATED',
};

const normalizePanels = (items) => {
  if (!items || !items.length) return ADS;
  if (items.length >= 3) return items.slice(0, 3);
  if (items.length === 2) return [items[0], items[1], items[0]];
  return [items[0], items[0], items[0]];
};

export default function BillboardMatrix() {
  const [panels, setPanels] = useState(ADS);
  const [glitching, setGlitching] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);
  const [banner, setBanner] = useState('CITY MEDIA FEED ONLINE');

  const inNormalMode = panels === ADS;
  const displayPanels = useMemo(() => normalizePanels(panels), [panels]);

  useEffect(() => {
    setFocusIndex(0);
    if (panels.length <= 1) return undefined;

    const interval = setInterval(() => {
      setFocusIndex((prev) => (prev + 1) % normalizePanels(panels).length);
    }, 2600);

    return () => clearInterval(interval);
  }, [panels]);

  const triggerGlitch = (nextPanels, nextBanner) => {
    setGlitching(true);
    setTimeout(() => {
      setPanels(nextPanels);
      if (nextBanner) setBanner(nextBanner);
      setGlitching(false);
    }, 280);
  };

  useEffect(() => {
    const unsubCommand = eventBus.on('hacker:command', ({ command }) => {
      if (command === 'reset') {
        triggerGlitch(ADS, 'CITY MEDIA FEED ONLINE');
        return;
      }

      const hackedPanels = HACKED_MESSAGES[command];
      if (!hackedPanels) return;

      triggerGlitch(hackedPanels, BANNER_BY_COMMAND[command]);
    });

    const unsubPower = eventBus.on('power:outage', ({ severity }) => {
      if (severity !== 'total') return;

      triggerGlitch(
        [
          {
            headline: 'SYSTEM OFFLINE',
            text: 'TOTAL BLACKOUT - EMERGENCY BROADCAST ONLY',
            bg: '#060606',
            accent: '#ff003c',
          },
        ],
        'CITY POWER LOST - CRITICAL SIGNAL MODE'
      );
    });

    return () => {
      unsubCommand();
      unsubPower();
    };
  }, []);

  return (
    <div className={`billboard-matrix ${glitching ? 'is-glitching' : ''}`}>
      <div className="billboard-top">
        <div className="title-wrap">
          <span className="billboard-title">BILLBOARD MATRIX</span>
          <span className={`billboard-mode ${inNormalMode ? 'normal' : 'hacked'}`}>
            {inNormalMode ? 'MEDIA ONLINE' : 'HACKED FEED'}
          </span>
        </div>

        <button className="simulate-btn" onClick={() => triggerGlitch(HACKED_MESSAGES.riot, BANNER_BY_COMMAND.riot)}>
          ▶ SIMULATE HACK
        </button>
      </div>

      <div className="billboard-banner">
        <span className="signal-dot" />
        <span className="banner-text">{banner}</span>
      </div>

      <div className="panel-strip">
        {displayPanels.map((panel, index) => (
          <article
            key={`${panel.headline}-${index}`}
            className={`panel-tile ${index === focusIndex && panels.length > 1 ? 'active' : ''}`}
            style={{ '--tile-bg': panel.bg, '--tile-accent': panel.accent }}
          >
            <div className="tile-head">SCREEN {String(index + 1).padStart(2, '0')}</div>
            <div className="tile-headline">{panel.headline}</div>
            <p className="tile-text">{panel.text}</p>
            <div className="tile-scan" />
          </article>
        ))}
      </div>
    </div>
  );
}
