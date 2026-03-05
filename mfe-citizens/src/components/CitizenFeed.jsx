import React, { useState, useEffect, useRef } from 'react';
import eventBus from 'shared/eventBus';
import './CitizenFeed.css';

const AVATARS = ['🧑‍💻','👩‍🔬','🧑‍🎤','👨‍🚀','🧕','👩‍🦰','🧔','👩‍🦱','🤖','👾'];

const POSTS_BY_STATE = {
  normal: [
    { user: 'NightRunner_42',   text: 'La vue depuis la Zone A ce soir... 🌃 #NeonCity' },
    { user: 'PixelShopOwner',   text: 'Soldes implants neuronaux -20% jusqu\'à minuit 🦾' },
    { user: 'CityNightlife',    text: 'La queue au Synth Club ce soir 🎵 ça valait le coup' },
    { user: 'Traveler_88',      text: 'NeoCity by night c\'est toujours aussi beau 💜' },
    { user: 'DevNomad',         text: 'Café au Neon Diner = parfait pour coder 💻' },
    { user: 'ZoneA_Local',      text: 'Les nouvelles lumières de la rue principale sont magnifiques ✨' },
  ],
  storm: [
    { user: 'ZoneB_Resident',   text: 'Il pleut un truc violet... ça brûle non ?? 😰' },
    { user: 'ConcernedCitizen', text: 'Quelqu\'un a vu le ciel ?? C\'est quoi cette couleur ?!' },
    { user: 'WeatherNerd',      text: 'Toxicité à 42% selon mes capteurs. RENTREZ CHEZ VOUS.' },
    { user: 'NeoPolice_Off',    text: 'Situation météo sous surveillance. Restez calmes. #NeoPolice' },
    { user: 'StormChaser99',    text: 'C\'est la plus grande tempête acide depuis 2019... 😱' },
  ],
  blackout: [
    { user: 'ZoneC_Resident',   text: 'COUPURE DE COURANT CHEZ MOI !! Quelqu\'un sait ?? 😱' },
    { user: 'Restaurant_Neon',  text: 'Toutes nos tables annulées. Blackout total en Zone B.' },
    { user: 'Anonymous_777',    text: 'ILS NOUS MENTENT DEPUIS LE DÉBUT #Résistance' },
    { user: 'HackerWatcher',    text: 'Ce n\'est pas un accident. Quelqu\'un a hacké le réseau.' },
    { user: 'NeoPolice_Off',    text: 'COUVRE-FEU IMMÉDIAT Zones A-F. Restez chez vous.' },
    { user: 'TrappedInLift',    text: 'Je suis coincé dans l\'ascenseur Zone D depuis 10 min... HELP' },
  ],
  riot: [
    { user: 'Anonymous_777',    text: '🔥 RIOT ZONE C — REJOIGNEZ-NOUS 🔥' },
    { user: 'ResistanceFighter',text: 'LA RÉVOLUTION COMMENCE MAINTENANT #NeoRevolt' },
    { user: 'MediaNeoCity',     text: 'BREAKING: Émeutes signalées en Zones B, C et D' },
    { user: 'ScaredCitizen',    text: 'Je ferme à clé. La rue est folle dehors 😨' },
    { user: 'ProvokerX',        text: 'On était combien à attendre ça ?? L\'HEURE EST VENUE ✊' },
  ],
  love: [
    { user: 'Surprised_Neo',    text: 'C\'est magnifique 😭 Qui a fait ça ??' },
    { user: 'ArtLover',         text: 'Je comprends pas mais je pleure ?? 🌈' },
    { user: 'RomeoNeon',        text: '@JulietNeon t\'as vu le ciel ?? Je t\'aime 💕' },
    { user: 'PhiloNeoCity',     text: 'Au milieu du chaos... de la beauté. On a nos réponses.' },
    { user: 'HackerFan',        text: 'Les hackers nous ont offert la plus belle chose ce soir 🥹' },
  ],
};

let avatarCache = {};
const getAvatar = (user) => {
  if (!avatarCache[user]) avatarCache[user] = AVATARS[Math.floor(Math.random() * AVATARS.length)];
  return avatarCache[user];
};

export default function CitizenFeed() {
  const [posts, setPosts] = useState([]);
  const [state, setState] = useState('normal');
  const [panicLevel, setPanicLevel] = useState(0);
  const stateRef = useRef('normal');
  const bottomRef = useRef(null);

  stateRef.current = state;

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [posts]);

  // Generateur de posts
  useEffect(() => {
    const speeds = { normal: 4000, storm: 2000, blackout: 800, riot: 600, love: 3000 };
    let timer;

    const addPost = () => {
      const pool = POSTS_BY_STATE[stateRef.current] || POSTS_BY_STATE.normal;
      const post = pool[Math.floor(Math.random() * pool.length)];
      const newPost = { ...post, id: Date.now(), avatar: getAvatar(post.user), ts: new Date().toLocaleTimeString() };
      setPosts(p => [...p.slice(-30), newPost]); // Garder max 30 posts
      timer = setTimeout(addPost, speeds[stateRef.current] || 3000);
    };

    timer = setTimeout(addPost, 1000);
    return () => clearTimeout(timer);
  }, [state]);

  // Calcul du niveau de panique
  useEffect(() => {
    const levels = { normal: 5, storm: 40, blackout: 80, riot: 90, love: 10 };
    const level = levels[state] || 5;
    setPanicLevel(level);

    eventBus.emit('crowd:panic', {
      level,
      trending: state === 'riot' ? '#NeoRevolt' : state === 'blackout' ? '#Blackout' : '#NeonCity',
    });
  }, [state]);

  useEffect(() => {
    const unsubP = eventBus.on('power:outage', ({ severity }) => {
      if (severity === 'total' || severity === 'partial') setState('blackout');
    });

    const unsubW = eventBus.on('weather:change', ({ condition }) => {
      if (condition === 'storm' || condition === 'acid') setState('storm');
      if (condition === 'rainbow') setState('love');
    });

    const unsubH = eventBus.on('hacker:command', ({ command }) => {
      if (command === 'riot')  setState('riot');
      if (command === 'love')  setState('love');
      if (command === 'reset') setState('normal');
    });

    return () => { unsubP(); unsubW(); unsubH(); };
  }, []);

  const panicColor = panicLevel > 75 ? '#ff003c' : panicLevel > 40 ? '#ff8800' : '#00ff88';

  return (
    <div className="citizen-feed">
      <div className="feed-header">
        <span>📱 NEOCITY SOCIAL</span>
        <span style={{ color: panicColor, fontSize: '0.7rem' }}>
          PANIC LEVEL: {panicLevel}%
        </span>
      </div>

      <div className="panic-bar">
        <div className="panic-fill" style={{ width: `${panicLevel}%`, background: panicColor }} />
      </div>

      <div className="feed-posts">
        {posts.map(post => (
          <div key={post.id} className="post">
            <div className="post-avatar">{post.avatar}</div>
            <div className="post-content">
              <div className="post-user">@{post.user} <span className="post-ts">{post.ts}</span></div>
              <div className="post-text">{post.text}</div>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <button className="simulate-btn" onClick={() => setState('blackout')}>
        ▶ SIMULATE CRISIS
      </button>
    </div>
  );
}
