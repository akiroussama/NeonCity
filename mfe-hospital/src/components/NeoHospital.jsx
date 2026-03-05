import React, { useState, useEffect, useRef } from 'react';
import eventBus from 'shared/eventBus';
import './NeoHospital.css';

const BEDS = ['BED-01', 'BED-02', 'BED-03', 'BED-04', 'BED-05', 'BED-06',
              'BED-07', 'BED-08', 'BED-09', 'BED-10', 'BED-11', 'BED-12'];

const STATES = {
  normal: {
    label: 'OPÉRATIONNEL',
    color: '#00ff88',
    bpm: 72,
    occupied: 3,
    alert: null,
    power: 'SECTEUR',
    intakes: ['Consultation routine', 'Implant neuronal — check', 'Fracture Zone B'],
  },
  storm: {
    label: 'AFFLUX TOXICOLOGIE',
    color: '#ff8800',
    bpm: 95,
    occupied: 8,
    alert: '⚠️ INTOXICATION ACIDE — AFFLUX EN COURS',
    power: 'SECTEUR',
    intakes: ['Brûlures acide — Zone C', 'Intox respiratoire x3', 'Cas toxicité 42% — critique', 'Évacuation Zone D'],
  },
  blackout: {
    label: 'GÉNÉRATEUR URGENCE',
    color: '#ff8800',
    bpm: 88,
    occupied: 5,
    alert: '⚡ BACKUP POWER ACTIF — BLOC OP MAINTENU',
    power: 'GÉNÉRATEUR',
    intakes: ['Blessé ascenseur — Zone D', 'Traumatisme chute — Zone F', 'Panne pacemaker signalée'],
  },
  crisis: {
    label: '🔴 SATURATION',
    color: '#ff003c',
    bpm: 128,
    occupied: 12,
    alert: '🚨 CAPACITÉ DÉPASSÉE — TRIAGE EN COURS',
    power: 'GÉNÉRATEUR',
    intakes: ['TRIAGE — Zone A', 'TRIAGE — Zone C', 'TRIAGE — Zone D', 'TRIAGE — Zone E', 'TRIAGE — Zone F', '— File d\'attente : 47 personnes —'],
  },
  love: {
    label: '💚 TOUS GUÉRIS',
    color: '#00ff88',
    bpm: 65,
    occupied: 0,
    alert: null,
    power: 'SECTEUR',
    intakes: ['NeoCity en bonne santé 🌈', 'Aucune urgence signalée', 'Médecins en pause café ☕'],
  },
};

const ECG_TICK_MS = 80;
const ECG_POINTS = 88;

const sampleEcgWave = (phase) => {
  if (phase < 0.12) return 0;
  if (phase < 0.18) return Math.sin(((phase - 0.12) / 0.06) * Math.PI) * 0.12;
  if (phase < 0.21) return -((phase - 0.18) / 0.03) * 0.2;
  if (phase < 0.24) return -0.2 + ((phase - 0.21) / 0.03) * 1.45;
  if (phase < 0.28) return 1.25 - ((phase - 0.24) / 0.04) * 1.65;
  if (phase < 0.34) return -0.4 + ((phase - 0.28) / 0.06) * 0.4;
  if (phase < 0.54) return 0;
  if (phase < 0.68) return Math.sin(((phase - 0.54) / 0.14) * Math.PI) * 0.26;
  return 0;
};

export default function NeoHospital() {
  const [state, setState] = useState('normal');
  const [bpmDisplay, setBpmDisplay] = useState(72);
  const [ecgTick, setEcgTick] = useState(0);
  const bpmRef = useRef(72);

  // Battement ECG
  useEffect(() => {
    const interval = setInterval(() => {
      setEcgTick(t => t + 1);
    }, ECG_TICK_MS);
    return () => clearInterval(interval);
  }, []);

  // Suivi BPM réel avec légère variation
  useEffect(() => {
    const target = STATES[state]?.bpm ?? 72;
    bpmRef.current = target;
    const interval = setInterval(() => {
      const variation = Math.floor(Math.random() * 5) - 2;
      setBpmDisplay(bpmRef.current + variation);
    }, 800);
    return () => clearInterval(interval);
  }, [state]);

  useEffect(() => {
    const unsubW = eventBus.on('weather:change', ({ condition, toxicity }) => {
      if (condition === 'acid' || toxicity > 60) setState('storm');
      else if (condition === 'storm' && toxicity > 30) setState('storm');
      else if (condition === 'clear' || condition === 'rainbow') setState(s => s === 'storm' ? 'normal' : s);
    });

    const unsubP = eventBus.on('power:outage', ({ severity }) => {
      if (severity === 'total') setState(s => s === 'crisis' ? 'crisis' : 'blackout');
      if (severity === 'none')  setState(s => s === 'blackout' ? 'normal' : s);
    });

    // Ce MFE écoute crowd:panic — premier à exploiter cet event hors du Shell
    const unsubC = eventBus.on('crowd:panic', ({ level }) => {
      if (level > 80)      setState('crisis');
      else if (level > 40) setState(s => s === 'crisis' ? 'crisis' : 'storm');
      else if (level < 15) setState(s => ['crisis', 'storm'].includes(s) ? 'normal' : s);
    });

    const unsubH = eventBus.on('hacker:command', ({ command }) => {
      if (command === 'love')  setState('love');
      if (command === 'reset') setState('normal');
    });

    return () => { unsubW(); unsubP(); unsubC(); unsubH(); };
  }, []);

  useEffect(() => {
    const s = STATES[state];
    eventBus.emit('hospital:alert', {
      capacity: Math.round((s.occupied / BEDS.length) * 100),
      status: state,
    });
  }, [state]);

  const s = STATES[state];
  const isCritical = state === 'crisis';
  const isBackup = s.power === 'GÉNÉRATEUR';

  // ECG : signal simplifié — pic à chaque battement (bpm/60 Hz)
  const ticksPerBeat = Math.max(5, Math.round((60000 / (s.bpm || 72)) / ECG_TICK_MS));
  const phaseShift = (ecgTick / ticksPerBeat) % 1;
  const ecgPoints = Array.from({ length: ECG_POINTS }, (_, i) => {
    const x = (i / (ECG_POINTS - 1)) * 100;
    const phase = ((i / (ECG_POINTS - 1)) + phaseShift) % 1;
    const wave = sampleEcgWave(phase);
    const baselineNoise = wave === 0
      ? (Math.sin((i + ecgTick) * 0.63) + Math.sin((i + ecgTick) * 0.21)) * 0.01
      : 0;
    const y = 27 - (wave + baselineNoise) * 14;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="neo-hospital" style={{ '--accent': s.color }}>
      <div className="hospital-header">
        <span>🏥 NEO HOSPITAL — URGENCES</span>
        <span className="hospital-status" style={{ color: s.color, animation: isCritical ? 'pulse 0.4s infinite' : 'none' }}>
          {s.label}
        </span>
      </div>

      {s.alert && (
        <div className="hospital-alert" style={{ borderColor: s.color, color: s.color }}>
          {s.alert}
        </div>
      )}

      <div className="hospital-body">
        {/* ECG Monitor */}
        <div className="ecg-section">
          <div className="ecg-label">
            <span style={{ color: s.color }}>♥ ECG</span>
            <span className="bpm-display" style={{ color: isCritical ? '#ff003c' : s.color, animation: isCritical ? 'pulse 0.3s infinite' : 'none' }}>
              {bpmDisplay} BPM
            </span>
          </div>
          <div className="ecg-screen">
            <svg className="ecg-wave" viewBox="0 0 100 54" preserveAspectRatio="none" aria-hidden="true">
              <polyline className="ecg-path-glow" points={ecgPoints} />
              <polyline className="ecg-path" points={ecgPoints} />
            </svg>
            <div className="ecg-scanline" />
          </div>
          <div className="power-badge" style={{ color: isBackup ? '#ff8800' : '#4a5568' }}>
            {isBackup ? '⚡ GÉNÉRATEUR' : '● SECTEUR'}
          </div>
        </div>

        {/* Lits */}
        <div className="beds-section">
          <div className="beds-label">Lits ({s.occupied}/{BEDS.length})</div>
          <div className="beds-grid">
            {BEDS.map((bed, i) => {
              const occupied = i < s.occupied;
              const critical = occupied && isCritical && i >= BEDS.length - 3;
              return (
                <div key={bed} className={`bed ${occupied ? (critical ? 'bed-critical' : 'bed-occupied') : 'bed-empty'}`}
                  style={{ borderColor: critical ? '#ff003c' : occupied ? s.color : '#1a2332' }}>
                  <span>{occupied ? (critical ? '🚨' : '🤕') : '▢'}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Fil d'arrivées */}
      <div className="intakes-section">
        <div className="intakes-label" style={{ color: s.color }}>ADMISSIONS RÉCENTES</div>
        {s.intakes.map((intake, i) => (
          <div key={i} className="intake-line" style={{ opacity: 1 - i * 0.15 }}>
            <span className="intake-time">{new Date().toLocaleTimeString()}</span>
            <span>{intake}</span>
          </div>
        ))}
      </div>

      <button className="simulate-btn" onClick={() => setState(state === 'normal' ? 'crisis' : 'normal')}>
        ▶ {state === 'normal' ? 'SIMULATE CRISIS' : 'RESTORE NORMAL'}
      </button>
    </div>
  );
}
