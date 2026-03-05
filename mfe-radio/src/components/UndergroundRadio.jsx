import React, { useState, useEffect, useRef } from 'react';
import eventBus from 'shared/eventBus';
import './UndergroundRadio.css';

const BROADCASTS = {
  normal:   { freq: '87.7', title: 'NEON FM', subtitle: 'La Voix de la Cité', message: 'Synthwave non-stop. La ville brille pour vous.', emergency: false },
  storm:    { freq: '87.7', title: 'NEON FM', subtitle: '⚠️ ALERTE MÉTÉO',    message: 'ALERTE — Pluie toxique détectée. Toxicité 42%. Restez chez vous.', emergency: true },
  blackout: { freq: '91.3', title: 'EMERGENCY', subtitle: 'DIFFUSION URGENTE', message: 'BLACKOUT TOTAL. La ville est dans le noir. Restez calmes.', emergency: true },
  riot:     { freq: '666.6', title: '☢️ UNDERGROUND', subtitle: 'Signal Piraté', message: 'LA RÉSISTANCE PARLE. LE MOMENT EST VENU. NEON CITY APPARTIENT AU PEUPLE.', emergency: true },
  love:     { freq: '88.8', title: '💕 PEACE FM', subtitle: 'Un message de paix', message: 'UN MESSAGE DE PAIX DE VOS HACKERS AMIS. AIMEZ-VOUS. LA NUIT EST BELLE.', emergency: false },
};

export default function UndergroundRadio() {
  const [broadcast, setBroadcast] = useState(BROADCASTS.normal);
  const [displayed, setDisplayed] = useState('');
  const [barHeights] = useState(() => Array(14).fill(0).map(() => Math.random()));

  // Effet machine à écrire
  const typeMessage = (text) => {
    setDisplayed('');
    let i = 0;
    const interval = setInterval(() => {
      setDisplayed(text.slice(0, ++i));
      if (i >= text.length) clearInterval(interval);
    }, 35);
    return () => clearInterval(interval);
  };

  useEffect(() => {
    const cleanup = typeMessage(broadcast.message);
    return cleanup;
  }, [broadcast]);

  useEffect(() => {
    const unsub = eventBus.on('hacker:command', ({ command }) => {
      const b = BROADCASTS[command] || BROADCASTS.normal;
      setBroadcast(b);
    });

    const unsubP = eventBus.on('power:outage', ({ severity }) => {
      if (severity === 'total') setBroadcast(BROADCASTS.blackout);
    });

    const unsubW = eventBus.on('weather:change', ({ condition }) => {
      if (condition === 'storm' || condition === 'acid') setBroadcast(BROADCASTS.storm);
    });

    return () => { unsub(); unsubP(); unsubW(); };
  }, []);

  useEffect(() => {
    eventBus.emit('radio:broadcast', {
      message: broadcast.message,
      frequency: broadcast.freq,
      isEmergency: broadcast.emergency,
    });
  }, [broadcast]);

  const accentColor = broadcast.emergency ? '#ff003c' : '#00ff88';

  return (
    <div className="underground-radio" style={{ borderTop: `2px solid ${accentColor}` }}>
      <div className="radio-top">
        <div className="radio-freq" style={{ color: accentColor }}>{broadcast.freq} FM</div>
        <div className="on-air" style={{ color: accentColor }}>● ON AIR</div>
      </div>

      <div className="radio-station">
        <div className="station-title" style={{ color: accentColor }}>{broadcast.title}</div>
        <div className="station-sub">{broadcast.subtitle}</div>
      </div>

      <div className="vu-meter">
        {barHeights.map((h, i) => (
          <div key={i} className="vu-bar" style={{
            height: `${20 + h * 40}px`,
            background: accentColor,
            animationDelay: `${i * 0.1}s`,
            animationDuration: `${0.4 + h * 0.4}s`,
          }} />
        ))}
      </div>

      <div className="radio-message">
        <span style={{ color: accentColor }}>{displayed}</span>
        <span className="cursor">▌</span>
      </div>

      <button className="simulate-btn" onClick={() => setBroadcast(BROADCASTS.riot)}>
        ▶ SIMULATE PIRATE SIGNAL
      </button>
    </div>
  );
}
