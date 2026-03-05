import React, { useState, useEffect } from 'react';
import eventBus from 'shared/eventBus';
import './WeatherTower.css';

const INITIAL_STATE = {
  condition: 'clear',
  intensity: 0,
  temperature: 18,
  toxicity: 0,
  wind: 12,
};

const CONDITIONS = {
  clear: { icon: '🌃', label: 'CLEAR', bgColor: '#000814' },
  rain: { icon: '🌧️', label: 'RAIN', bgColor: '#1a1a2e' },
  storm: { icon: '⛈️', label: 'STORM', bgColor: '#2d1b69' },
  acid: { icon: '☢️', label: 'ACID STORM', bgColor: '#1a0a2e' },
  rainbow: { icon: '🌈', label: 'CLEAR', bgColor: '#0a1a1a' },
};

const WEATHER_BY_COMMAND = {
  storm: { condition: 'storm', intensity: 72, temperature: -3, toxicity: 42, wind: 95 },
  'storm max': { condition: 'acid', intensity: 100, temperature: -12, toxicity: 87, wind: 180 },
  blackout: { condition: 'acid', intensity: 98, temperature: -16, toxicity: 95, wind: 210 },
  riot: { condition: 'acid', intensity: 90, temperature: -10, toxicity: 82, wind: 165 },
  love: { condition: 'rainbow', intensity: 0, temperature: 22, toxicity: 0, wind: 5 },
};

export default function WeatherTower() {
  const [weather, setWeather] = useState(INITIAL_STATE);

  useEffect(() => {
    const unsub = eventBus.on('hacker:command', ({ command }) => {
      if (command === 'reset') {
        setWeather(INITIAL_STATE);
        return;
      }

      const nextWeather = WEATHER_BY_COMMAND[command];
      if (nextWeather) setWeather(nextWeather);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    eventBus.emit('weather:change', {
      condition: weather.condition,
      intensity: weather.intensity,
      temperature: weather.temperature,
      toxicity: weather.toxicity,
    });
  }, [weather]);

  const cond = CONDITIONS[weather.condition] || CONDITIONS.clear;

  return (
    <div className="weather-tower" style={{ background: cond.bgColor }}>
      <div className="weather-header">
        <span className="weather-label">⚡ WEATHER TOWER</span>
        <span className={`weather-status ${weather.condition}`}>{cond.label}</span>
      </div>

      <div className="weather-icon">{cond.icon}</div>

      <div className="weather-gauges">
        <Gauge label="🌡️ TEMP" value={`${weather.temperature}°C`} color={weather.temperature < 0 ? '#8b5cf6' : '#00ff88'} />
        <Gauge label="💨 WIND" value={`${weather.wind} km/h`} color={weather.wind > 100 ? '#ff8800' : '#00ff88'} />
        <Gauge label="💧 HUMIDITY" value={`${weather.intensity}%`} color="#4a9eff" bar={weather.intensity} />
        <Gauge
          label="☣️ TOXICITY"
          value={`${weather.toxicity}%`}
          color={weather.toxicity > 50 ? '#ff003c' : '#00ff88'}
          bar={weather.toxicity}
          danger={weather.toxicity > 50}
        />
      </div>

      {/* Bouton SIMULATE - pour tester sans HackerTerminal */}
      <button
        className="simulate-btn"
        onClick={() => {
          setWeather({ condition: 'storm', intensity: 72, temperature: -3, toxicity: 42, wind: 95 });
        }}
      >
        ▶ SIMULATE STORM
      </button>
    </div>
  );
}

function Gauge({ label, value, color, bar, danger }) {
  return (
    <div className="gauge">
      <div className="gauge-label">{label}</div>
      <div className="gauge-value" style={{ color, animation: danger ? 'pulse 0.8s infinite' : 'none' }}>
        {value}
      </div>
      {bar !== undefined && (
        <div className="gauge-bar-track">
          <div className="gauge-bar-fill" style={{ width: `${bar}%`, background: color }} />
        </div>
      )}
    </div>
  );
}
