import React, { useState, useEffect, useRef } from 'react';
import eventBus from 'shared/eventBus';
import './DroneSwarm.css';

const GRID_COLS = 8;
const GRID_ROWS = 6;
const TOTAL = GRID_COLS * GRID_ROWS; // 48 drones

// Formations : tableau de 48 booléens (true = drone actif à cette position)
const FORMATIONS = {
  grid: Array(TOTAL).fill(true),

  skull: [
    0,0,1,1,1,1,0,0,
    0,1,1,1,1,1,1,0,
    1,1,0,1,1,0,1,1,
    1,1,1,1,1,1,1,1,
    0,1,0,1,1,0,1,0,
    0,0,1,0,0,1,0,0,
  ],

  heart: [
    0,1,1,0,0,1,1,0,
    1,1,1,1,1,1,1,1,
    1,1,1,1,1,1,1,1,
    0,1,1,1,1,1,1,0,
    0,0,1,1,1,1,0,0,
    0,0,0,1,1,0,0,0,
  ],

  X: [
    1,0,0,0,0,0,0,1,
    0,1,0,0,0,0,1,0,
    0,0,1,0,0,1,0,0,
    0,0,0,1,1,0,0,0,
    0,0,1,0,0,1,0,0,
    1,0,0,0,0,0,0,1,
  ],

  chaos: Array(TOTAL).fill(0).map(() => Math.random() > 0.5),
  off:   Array(TOTAL).fill(false),
};

const COLORS = {
  grid: '#ffffff', skull: '#ff003c', heart: '#ff69b4', X: '#ff003c', chaos: '#ff8800', off: '#111',
};

export default function DroneSwarm() {
  const [formation, setFormation] = useState('grid');
  const [drones, setDrones] = useState(FORMATIONS.grid);

  const changeFormation = (name) => {
    setFormation(name);
    setDrones(FORMATIONS[name] || FORMATIONS.grid);
    eventBus.emit('drone:formation', {
      pattern: name,
      count: (FORMATIONS[name] || []).filter(Boolean).length,
    });
  };

  useEffect(() => {
    const unsub = eventBus.on('hacker:command', ({ command }) => {
      if (command === 'drones')   changeFormation('skull');
      if (command === 'riot')     changeFormation('X');
      if (command === 'storm')    changeFormation('chaos');
      if (command === 'love')     changeFormation('heart');
      if (command === 'reset')    changeFormation('grid');
    });

    const unsubP = eventBus.on('power:outage', ({ severity }) => {
      if (severity === 'total') changeFormation('off');
    });

    return () => { unsub(); unsubP(); };
  }, []);

  const color = COLORS[formation] || '#ffffff';

  return (
    <div className="drone-swarm">
      <div className="drone-header">
        <span>🛸 DRONE SWARM</span>
        <span style={{ color, fontSize: '0.7rem' }}>FORMATION: {formation.toUpperCase()}</span>
      </div>

      <div className="drone-grid">
        {drones.map((active, i) => (
          <div
            key={i}
            className={`drone ${active ? 'active' : 'inactive'}`}
            style={{ boxShadow: active ? `0 0 6px ${color}` : 'none', background: active ? color : '#111' }}
          />
        ))}
      </div>

      <div className="formation-buttons">
        {Object.keys(FORMATIONS).map(f => (
          <button key={f} onClick={() => changeFormation(f)}
            className={`formation-btn ${formation === f ? 'active' : ''}`}
            style={{ borderColor: formation === f ? color : '#333', color: formation === f ? color : '#4a5568' }}>
            {f}
          </button>
        ))}
      </div>
    </div>
  );
}
