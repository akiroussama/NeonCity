import React, { useState, useEffect, useRef } from 'react';
import eventBus from 'shared/eventBus';
import './TrafficGrid.css';

// 12 feux en grille 4x3
const LIGHTS = Array(12).fill(0).map((_, i) => ({ id: i, offset: i * 3 }));

// En mode normal, chaque feu alterne à son propre rythme (offset par index)
// Cycle de 14 ticks : 7 rouge → 1 jaune → 6 vert
const getPhaseColor = (tick, offset) => {
  const phase = (tick + offset) % 14;
  if (phase < 7)  return 'red';
  if (phase === 7) return 'yellow';
  return 'green';
};

const LOCKDOWN_MESSAGES = {
  storm:    '⚠️ CIRCULATION PRUDENTE — MÉTÉO DÉGRADÉE',
  blackout: '⚡ PANNE SECTEUR — FEUX HORS SERVICE',
  riot:     '🔴 COUVRE-FEU — CIRCULATION INTERDITE',
  love:     '💚 VOIE LIBRE — BONNE ROUTE NEOCITY',
};

export default function TrafficGrid() {
  const [mode, setMode] = useState('normal'); // 'normal' | 'storm' | 'blackout' | 'riot' | 'love'
  const [tick, setTick] = useState(0);
  const [offlineCount, setOfflineCount] = useState(0);
  const tickRef = useRef(0);

  // Timer global pour le mode normal
  useEffect(() => {
    const interval = setInterval(() => {
      tickRef.current += 1;
      setTick(t => t + 1);
    }, 700);
    return () => clearInterval(interval);
  }, []);

  // Cascade d'extinction au blackout
  useEffect(() => {
    if (mode !== 'blackout') { setOfflineCount(0); return; }
    let count = 0;
    const interval = setInterval(() => {
      count += 1;
      setOfflineCount(count);
      if (count >= LIGHTS.length) clearInterval(interval);
    }, 200);
    return () => clearInterval(interval);
  }, [mode]);

  useEffect(() => {
    const unsub = eventBus.on('hacker:command', ({ command }) => {
      if (command === 'storm')    setMode('storm');
      if (command === 'blackout') setMode('blackout');
      if (command === 'riot')     setMode('riot');
      if (command === 'love')     setMode('love');
      if (command === 'reset')    setMode('normal');
    });

    const unsubP = eventBus.on('power:outage', ({ severity }) => {
      if (severity === 'total') setMode('blackout');
      if (severity === 'none')  setMode('normal');
    });

    return () => { unsub(); unsubP(); };
  }, []);

  useEffect(() => {
    const jams = mode === 'riot' ? 12 : mode === 'blackout' ? offlineCount : 0;
    eventBus.emit('traffic:chaos', {
      jams,
      lockdown: mode === 'riot',
    });
  }, [mode, offlineCount]);

  const getLightColor = (light) => {
    if (mode === 'blackout') return light.id < offlineCount ? 'off' : getPhaseColor(tick, light.offset);
    if (mode === 'riot')     return 'red';
    if (mode === 'love')     return 'green';
    if (mode === 'storm')    return light.id % 4 === 0 ? 'yellow' : getPhaseColor(tick, light.offset);
    return getPhaseColor(tick, light.offset);
  };

  return (
    <div className="traffic-grid">
      <div className="traffic-header">
        <span>🚦 TRAFFIC CONTROL — NEOCITY</span>
        <span className={`traffic-mode mode-${mode}`}>
          {mode === 'normal' ? '● NOMINAL' : LOCKDOWN_MESSAGES[mode]}
        </span>
      </div>

      <div className="lights-grid">
        {LIGHTS.map(light => {
          const color = getLightColor(light);
          return (
            <div key={light.id} className="traffic-light">
              <div className="light-body">
                <div className={`led led-red    ${color === 'red'    ? 'on' : ''}`} />
                <div className={`led led-yellow ${color === 'yellow' ? 'on' : ''}`} />
                <div className={`led led-green  ${color === 'green'  ? 'on' : ''}`} />
              </div>
              <div className="light-pole" />
            </div>
          );
        })}
      </div>

      <div className="traffic-stats">
        <span>Feux actifs : {mode === 'blackout' ? LIGHTS.length - offlineCount : LIGHTS.length}/{LIGHTS.length}</span>
        <span>Mode : {mode.toUpperCase()}</span>
      </div>

      <button className="simulate-btn" onClick={() => setMode(mode === 'normal' ? 'riot' : 'normal')}>
        ▶ {mode === 'normal' ? 'SIMULATE LOCKDOWN' : 'RESTORE NORMAL'}
      </button>
    </div>
  );
}
