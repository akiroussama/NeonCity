import React, { useState, useEffect } from 'react';
import eventBus from 'shared/eventBus';
import './CCTVMatrix.css';

const CAMERAS = [
  { id: 'CAM-A', zone: 'Zone Nord',     location: 'Rue Principale' },
  { id: 'CAM-B', zone: 'Zone Centrale', location: 'Place du Marché' },
  { id: 'CAM-C', zone: 'Port Est',      location: 'Dock 7' },
  { id: 'CAM-D', zone: 'Banlieue Sud',  location: 'Boulevard X' },
  { id: 'CAM-E', zone: 'District X',    location: 'Accès Sécurisé' },
  { id: 'CAM-F', zone: 'Underground',   location: 'Tunnel Principal' },
];

const FEEDS_BY_STATE = {
  normal: [
    'RAS — Circulation normale',
    'Marché nocturne actif — 34 civils',
    'Dock 7 — 2 véhicules stationnés',
    'Patrouille Alpha en transit',
    'Accès autorisé — Zone sécurisée',
    'Flux tunnel normal — 12 km/h',
  ],
  storm: [
    'Visibilité réduite — Pluie toxique',
    'Évacuation en cours — Place',
    'Dock 7 — Personnel évacué',
    'Patrouille annulée — Conditions',
    'Zone sécurisée — Personnel confiné',
    'Tunnel fermé — Inondation',
  ],
  riot: [
    '⚠️ ATTROUPEMENT DÉTECTÉ — 200+',
    '🔥 FEU EN COURS — Place du marché',
    'SIGNAL DÉGRADÉ',
    '⚠️ BARRICADES SIGNALÉES',
    'SIGNAL PERDU',
    'TUNNEL BLOQUÉ — Résistance',
  ],
  blackout: [
    'SIGNAL PERDU',
    'SIGNAL PERDU',
    'SIGNAL PERDU',
    'SIGNAL PERDU',
    'SIGNAL PERDU',
    'SIGNAL PERDU',
  ],
  love: [
    '💕 Zone Nord — Paix',
    '💕 Place — Rassemblement pacifique',
    '💕 Dock 7 — Câlins signalés',
    '💕 Boulevard X — RAS, ambiance love',
    '💕 District X — Accès ouvert à tous',
    '💕 Tunnel — 🌈',
  ],
};

const STATUS_BY_STATE = {
  normal:  () => 'online',
  storm:   (i) => i % 3 === 0 ? 'degraded' : 'online',
  riot:    (i) => i >= 4 ? 'offline' : 'hacked',
  blackout: () => 'offline',
  love:    () => 'online',
};

export default function CCTVMatrix() {
  const [cityState, setCityState] = useState('normal');
  const [dronePattern, setDronePattern] = useState(null);
  const [camerasDown, setCamerasDown] = useState(0);
  const [glitching, setGlitching] = useState(false);

  const triggerGlitch = () => {
    setGlitching(true);
    setTimeout(() => setGlitching(false), 600);
  };

  useEffect(() => {
    const unsub = eventBus.on('hacker:command', ({ command }) => {
      triggerGlitch();
      if (command === 'storm')   setCityState('storm');
      if (command === 'riot')    setCityState('riot');
      if (command === 'blackout')setCityState('blackout');
      if (command === 'love')    setCityState('love');
      if (command === 'reset')   { setCityState('normal'); setDronePattern(null); }
    });

    const unsubP = eventBus.on('power:outage', ({ severity }) => {
      if (severity === 'total') { triggerGlitch(); setCityState('blackout'); }
    });

    // Premier MFE à écouter un event émis par un autre groupe étudiant (Drones)
    const unsubD = eventBus.on('drone:formation', ({ pattern }) => {
      setDronePattern(pattern === 'grid' || pattern === 'off' ? null : pattern);
    });

    return () => { unsub(); unsubP(); unsubD(); };
  }, []);

  useEffect(() => {
    const down = CAMERAS.filter((_, i) => {
      const status = STATUS_BY_STATE[cityState]?.(i) ?? 'online';
      return status === 'offline';
    }).length;
    setCamerasDown(down);

    eventBus.emit('surveillance:breach', {
      camerasDown: down,
      status: cityState === 'blackout' ? 'total_loss' : cityState === 'riot' ? 'compromised' : 'operational',
    });
  }, [cityState]);

  const feeds = FEEDS_BY_STATE[cityState] || FEEDS_BY_STATE.normal;

  return (
    <div className="cctv-matrix">
      <div className="cctv-header">
        <span>📷 SURVEILLANCE — NEOCITY CCTV</span>
        <span className={`breach-badge ${camerasDown > 0 ? 'active' : ''}`}>
          {camerasDown > 0 ? `⚠️ ${camerasDown} CAMÉRA(S) HORS LIGNE` : '● TOUTES OPÉRATIONNELLES'}
        </span>
      </div>

      {dronePattern && (
        <div className="drone-alert">
          🛸 DRONE FORMATION DÉTECTÉE : {dronePattern.toUpperCase()} — TRACKING EN COURS
        </div>
      )}

      <div className={`cameras-grid ${glitching ? 'glitching' : ''}`}>
        {CAMERAS.map((cam, i) => {
          const status = STATUS_BY_STATE[cityState]?.(i) ?? 'online';
          const feed = feeds[i];
          return (
            <div key={cam.id} className={`camera camera-${status}`}>
              <div className="camera-header">
                <span className="cam-id">{cam.id}</span>
                <span className={`cam-status ${status}`}>
                  {status === 'online' ? '● REC' : status === 'degraded' ? '◐ DGR' : status === 'hacked' ? '⚠ HCK' : '✕ OFF'}
                </span>
              </div>
              <div className="camera-feed">
                {status === 'offline'
                  ? <div className="no-signal">NO SIGNAL</div>
                  : <div className={`feed-text ${status}`}>{feed}</div>
                }
                {dronePattern && status !== 'offline' && (
                  <div className="drone-overlay">🛸 {dronePattern.toUpperCase()}</div>
                )}
              </div>
              <div className="camera-footer">
                <span>{cam.zone}</span>
                <span className="cam-time">{new Date().toLocaleTimeString()}</span>
              </div>
              <div className="scanlines" />
            </div>
          );
        })}
      </div>

      <button className="simulate-btn" onClick={() => { triggerGlitch(); setCityState('riot'); }}>
        ▶ SIMULATE BREACH
      </button>
    </div>
  );
}
