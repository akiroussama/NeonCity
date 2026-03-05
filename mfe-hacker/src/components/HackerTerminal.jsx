import React, { useState, useRef, useEffect } from 'react';
import eventBus from 'shared/eventBus';
import './HackerTerminal.css';

// Commandes disponibles
const COMMANDS = {
  storm:    { level: 2, desc: 'Déclenche une tempête toxique' },
  'storm max': { level: 3, desc: 'Tempête maximale' },
  blackout: { level: 2, desc: 'Coupure électrique totale' },
  riot:     { level: 2, desc: 'Déclenche une émeute' },
  drones:   { level: 1, desc: 'Reprogramme les drones (formation crâne)' },
  love:     { level: 1, desc: '??? Easter egg ???' },
  reset:    { level: 0, desc: 'Remet la ville en état normal' },
  help:     { level: -1, desc: 'Affiche cette aide' },
};

export default function HackerTerminal() {
  const [history, setHistory] = useState([
    { type: 'system', text: '[ NEOCITY BREACH v2.7 ] — CONNECTED' },
    { type: 'system', text: 'Type "help" for available commands.' },
    { type: 'system', text: '─────────────────────────────────' },
  ]);
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll vers le bas
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const addLine = (text, type = 'output') => {
    setHistory(h => [...h, { type, text }]);
  };

  const handleCommand = (cmd) => {
    const trimmed = cmd.trim().toLowerCase();
    addLine(`root@neocity:~$ ${cmd}`, 'input');

    if (!trimmed) return;

    if (trimmed === 'help') {
      addLine('Available commands:', 'output');
      Object.entries(COMMANDS).forEach(([name, { desc }]) => {
        if (name !== 'help') addLine(`  ${name.padEnd(12)} — ${desc}`, 'output');
      });
      return;
    }

    const command = COMMANDS[trimmed];
    if (!command) {
      addLine(`⚠️  Command not found: "${trimmed}". Type "help".`, 'error');
      return;
    }

    eventBus.emit('hacker:command', {
      command: trimmed,
      level: command.level,
    });

    addLine(`✓ Command executed: ${trimmed.toUpperCase()} (level ${command.level})`, 'success');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleCommand(input);
      setInput('');
    }
  };

  return (
    <div className="hacker-terminal" onClick={() => inputRef.current?.focus()}>
      <div className="terminal-header">
        <span className="dot red" /><span className="dot orange" /><span className="dot green" />
        <span className="terminal-title">root@neocity — bash</span>
      </div>
      <div className="terminal-body">
        {history.map((line, i) => (
          <div key={i} className={`line line-${line.type}`}>{line.text}</div>
        ))}
        <div className="line line-input">
          <span className="prompt">root@neocity:~$ </span>
          <input
            ref={inputRef}
            className="terminal-input"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            spellCheck={false}
          />
        </div>
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
