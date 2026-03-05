import React, { useState, useEffect } from 'react';
import eventBus from 'shared/eventBus';
import './PowerGrid.css';

const ZONES = ['A', 'B', 'C', 'D', 'E', 'F'];

const ZONE_NAMES = {
  A: 'QUARTIER NORD', B: 'ZONE CENTRALE', C: 'PORT EST',
  D: 'BANLIEUE SUD',  E: 'DISTRICT X',   F: 'UNDERGROUND',
};

const initialZones = () => Object.fromEntries(ZONES.map(z => [z, { status: 'online', power: 100 }]));

export default function PowerGrid() {
  const [zones, setZones] = useState(initialZones());
  const [cityPower, setCityPower] = useState(100);

  // Calcule la puissance globale depuis les zones
  useEffect(() => {
    const avg = ZONES.reduce((acc, z) => acc + zones[z].power, 0) / ZONES.length;
    setCityPower(Math.round(avg));

    const offlineZones = ZONES.filter(z => zones[z].status === 'offline');
    const power = Math.round(avg);
    const severity = power === 0 ? 'total' : power < 50 ? 'partial' : 'none';
    if (severity !== 'none') {
      eventBus.emit('power:outage', {
        zones: offlineZones,
        severity,
        cityPower: power,
      });
    }
  }, [zones]);

  useEffect(() => {
    const unsub = eventBus.on('hacker:command', ({ command }) => {
      if (command === 'blackout') {
        ZONES.forEach((zone, i) => {
          setTimeout(() => {
            setZones(z => ({ ...z, [zone]: { status: 'offline', power: 0 } }));
          }, i * 300);
        });
      }
      if (command === 'reset' || command === 'love') {
        setZones(initialZones());
      }
    });

    const unsubW = eventBus.on('weather:change', ({ intensity }) => {
      if (intensity > 80) {
        setZones(z => ({
          ...z,
          B: { status: 'critical', power: 25 },
          D: { status: 'critical', power: 20 },
          E: { status: 'warning',  power: 50 },
        }));
      } else if (intensity > 50) {
        setZones(z => ({
          ...z,
          B: { status: 'warning', power: 60 },
          D: { status: 'warning', power: 55 },
        }));
      }
    });

    return () => { unsub(); unsubW(); };
  }, []);

  const getStatusColor = (status) => ({
    online: '#00ff88', warning: '#ff8800', critical: '#ff003c', offline: '#2a2a2a'
  }[status] || '#00ff88');

  return (
    <div className="powergrid">
      <div className="grid-header">
        <span className="grid-title">⚡ POWER GRID</span>
        <span className="city-power" style={{ color: cityPower < 30 ? '#ff003c' : cityPower < 70 ? '#ff8800' : '#00ff88' }}>
          CITY POWER: {cityPower}%
        </span>
      </div>

      <div className="power-bar-track">
        <div className="power-bar-fill" style={{
          width: `${cityPower}%`,
          background: cityPower < 30 ? '#ff003c' : cityPower < 70 ? '#ff8800' : '#00ff88',
          transition: 'width 0.5s ease'
        }} />
      </div>

      {cityPower === 0 && (
        <div className="blackout-alert">⚡ GRID FAILURE — TOTAL BLACKOUT</div>
      )}

      <div className="zones-grid">
        {ZONES.map(zone => (
          <div key={zone} className={`zone zone-${zones[zone].status}`}
            style={{ borderColor: getStatusColor(zones[zone].status) }}>
            <div className="zone-id" style={{ color: getStatusColor(zones[zone].status) }}>Zone {zone}</div>
            <div className="zone-name">{ZONE_NAMES[zone]}</div>
            <div className="zone-power" style={{ color: getStatusColor(zones[zone].status) }}>
              {zones[zone].power}%
            </div>
            <div className="zone-indicator" style={{ background: getStatusColor(zones[zone].status) }} />
          </div>
        ))}
      </div>

      <button className="simulate-btn" onClick={() => {
        ZONES.forEach((zone, i) => {
          setTimeout(() => {
            setZones(z => ({ ...z, [zone]: { status: 'offline', power: 0 } }));
          }, i * 300);
        });
      }}>▶ SIMULATE BLACKOUT</button>
    </div>
  );
}
