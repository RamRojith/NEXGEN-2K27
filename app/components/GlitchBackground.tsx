'use client';

import { useEffect, useState } from 'react';

type HexFloat = {
  id: number;
  text: string;
  left: string;
  top: string;
  color: string;
  duration: number;
  delay: number;
};

const HEX_CHARS = '0123456789ABCDEF';
const HEX_COLORS = [
  'rgba(6,38,124,0.4)',
  'rgba(0,229,255,0.35)',
  'rgba(95,165,255,0.32)',
  'rgba(196,235,255,0.28)',
];

const createHexValue = () => {
  const length = Math.random() > 0.5 ? 4 : 6;
  let value = '0x';
  for (let index = 0; index < length; index += 1) {
    value += HEX_CHARS[Math.floor(Math.random() * HEX_CHARS.length)];
  }
  return value;
};

const createHexFloat = (id: number): HexFloat => ({
  id,
  text: createHexValue(),
  left: `${10 + Math.random() * 80}%`,
  top: `${15 + Math.random() * 70}%`,
  color: HEX_COLORS[Math.floor(Math.random() * HEX_COLORS.length)],
  duration: 3 + Math.random() * 4,
  delay: Math.random() * 0.4,
});

export default function GlitchBackground() {
  const [hexFloats, setHexFloats] = useState<HexFloat[]>([]);

  useEffect(() => {
    let nextId = 0;

    const addFloat = () => {
      const id = nextId;
      nextId += 1;
      const float = createHexFloat(id);
      setHexFloats((current) => [...current.slice(-20), float]);

      window.setTimeout(() => {
        setHexFloats((current) => current.filter((item) => item.id !== id));
      }, float.duration * 1000 + 600);
    };

    for (let index = 0; index < 5; index += 1) {
      window.setTimeout(addFloat, index * 600);
    }

    const intervalId = window.setInterval(addFloat, 1200);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
        background: '#020514',
      }}
    >
      <style>{`
        .glitch-bg-bar {
          position: absolute;
          left: 0;
          width: 100%;
          pointer-events: none;
          z-index: 3;
        }

        .glitch-bg-bar::before,
        .glitch-bg-bar::after {
          content: '';
          position: absolute;
          left: 0;
          width: 100%;
          mix-blend-mode: screen;
        }

        .glitch-bg-bar::before {
          height: 4px;
          background: #00e5ff;
          animation: glitchBarA 0.15s steps(1) infinite;
        }

        .glitch-bg-bar::after {
          height: 2px;
          background: #5fa5ff;
          animation: glitchBarB 0.1s steps(1) infinite;
        }

        .glitch-bg-block {
          position: absolute;
          height: 8px;
          z-index: 4;
          opacity: 0;
          mix-blend-mode: screen;
          animation: glitchBlockChaos 2s steps(1) infinite;
        }

        .glitch-bg-block.delay-2 { animation-delay: 0.6s; }
        .glitch-bg-block.delay-3 { animation-delay: 1.3s; }

        .glitch-bg-flash {
          position: absolute;
          inset: 0;
          z-index: 2;
          animation: glitchFlashRgb 4s steps(1) infinite;
        }

        .glitch-bg-hex {
          position: absolute;
          font-family: 'Courier New', monospace;
          font-size: 10px;
          letter-spacing: 2px;
          z-index: 1;
          animation-name: glitchHexFade;
          animation-timing-function: linear;
          animation-fill-mode: forwards;
          white-space: nowrap;
        }

        .glitch-bg-center {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1;
          opacity: 0.28;
        }

        .glitch-bg-scene {
          position: absolute;
          width: 100vw;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
        }

        .glitch-bg-scene.phase-1 { animation: glitchSeq1 7s infinite; }
        .glitch-bg-scene.phase-2 { animation: glitchSeq2 7s infinite; opacity: 0; }

        .glitch-bg-text {
          position: relative;
          color: #eef4ff;
          font-family: 'Impact', 'Arial Black', sans-serif;
          font-style: italic;
          text-transform: uppercase;
          margin: 0;
          text-shadow:
            0 0 30px rgba(0,229,255,.34),
            0 0 60px rgba(0,229,255,.16),
            0 0 100px rgba(6,38,124,.18),
            5px 5px 0 #03164a;
        }

        .glitch-bg-title {
          font-size: clamp(4rem, 14vw, 12rem);
          letter-spacing: 6px;
        }

        .glitch-bg-tagline {
          font-size: clamp(2rem, 5vw, 4.5rem);
          color: #00e5ff;
          margin-top: 8px;
          letter-spacing: 18px;
          margin-left: 18px;
        }

        .glitch-bg-phase2 .glitch-bg-title {
          font-size: clamp(2.5rem, 9vw, 7rem);
          letter-spacing: 4px;
        }

        .glitch-bg-layer {
          position: relative;
          display: inline-block;
        }

        .glitch-bg-layer::before,
        .glitch-bg-layer::after {
          content: attr(data-text);
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: #020514;
        }

        .glitch-bg-layer::before {
          left: 5px;
          animation: glitchSliceA .09s steps(1) infinite alternate;
        }

        .glitch-bg-layer::after {
          left: -5px;
          animation: glitchSliceB .13s steps(1) infinite alternate;
        }

        .glitch-bg-accent {
          width: min(50%, 560px);
          height: 2px;
          margin-top: 24px;
          background: linear-gradient(90deg, transparent, #00e5ff, #5fa5ff, #06267c, transparent);
          box-shadow: 0 0 12px #00e5ff;
          animation: glitchAccentBar 1.5s steps(1) infinite;
        }

        .glitch-bg-loader-wrap {
          width: min(320px, 62vw);
          height: 3px;
          margin-top: 22px;
          background: rgba(6,38,124,.14);
          border: 1px solid rgba(0,229,255,.2);
          position: relative;
        }

        .glitch-bg-loader {
          position: absolute;
          top: 0;
          left: 0;
          height: 100%;
          background: linear-gradient(90deg, #06267c, #00e5ff);
          box-shadow: 0 0 10px #00e5ff;
          animation: glitchLoadFill 7s linear infinite;
        }

        .glitch-bg-status {
          font-family: 'Courier New', monospace;
          font-size: 11px;
          color: rgba(0,229,255,.62);
          letter-spacing: 4px;
          margin-top: 12px;
          animation: glitchBlink 1.2s steps(1) infinite;
        }

        @keyframes glitchBarA {
          0%{top:23%;opacity:0} 5%{top:23%;opacity:.7} 10%{opacity:0}
          30%{top:67%;opacity:.5} 35%{opacity:0}
          70%{top:44%;opacity:.6} 75%{opacity:0} 100%{opacity:0}
        }

        @keyframes glitchBarB {
          0%{top:55%;opacity:0} 7%{top:55%;opacity:.9} 12%{opacity:0}
          45%{top:31%;opacity:.4} 50%{opacity:0}
          80%{top:78%;opacity:.7} 85%{opacity:0} 100%{opacity:0}
        }

        @keyframes glitchBlockChaos {
          0%{top:20%;left:10%;width:120px;background:#00e5ff;opacity:0}
          5%{opacity:.8} 8%{opacity:0}
          30%{top:55%;left:65%;width:80px;background:#5fa5ff;opacity:0}
          33%{opacity:.9} 35%{opacity:0}
          60%{top:38%;left:30%;width:200px;height:4px;background:#d4f7ff;opacity:0}
          63%{opacity:.6} 65%{opacity:0}
          85%{top:72%;left:50%;width:60px;height:12px;background:#00e5ff;opacity:0}
          88%{opacity:1} 90%{opacity:0} 100%{opacity:0}
        }

        @keyframes glitchFlashRgb {
          0%,97%{background:transparent;opacity:0}
          97.5%{background:rgba(6,38,124,.09);opacity:1}
          98%{background:rgba(0,229,255,.08)}
          98.5%{background:rgba(255,0,204,.05)}
          99%{background:transparent;opacity:0}
        }

        @keyframes glitchHexFade {
          0%{transform:translateY(0) translateX(0);opacity:0}
          10%{opacity:.5}
          90%{opacity:.25}
          100%{transform:translateY(-80px) translateX(20px);opacity:0}
        }

        @keyframes glitchSeq1 {
          0%{opacity:1;transform:scale(1) skew(0deg);filter:none}
          40%{opacity:1;transform:scale(1.12) skew(0deg);filter:none}
          45%{opacity:1;transform:scale(1.18) skew(6deg);filter:contrast(300%) saturate(200%)}
          46%,100%{opacity:0;transform:scale(1)}
        }

        @keyframes glitchSeq2 {
          0%,47%{opacity:0;transform:scale(0.85)}
          49%{opacity:1;transform:scale(0.9) skew(-6deg)}
          50%{opacity:1;transform:scale(1)}
          88%{opacity:1;transform:scale(1.1)}
          93%{opacity:1;transform:scale(1.15) skew(4deg);filter:hue-rotate(60deg)}
          95%,100%{opacity:0;transform:scale(1)}
        }

        @keyframes glitchSliceA {
          0%{clip-path:inset(15% 0 75% 0);transform:translate(-5px,2px);color:#00e5ff;text-shadow:-4px 0 #5fa5ff,4px 0 #00e5ff}
          14%{clip-path:inset(55% 0 12% 0);transform:translate(5px,-2px);color:#eef4ff;text-shadow:4px 0 #06267c,-4px 0 #00e5ff}
          28%{clip-path:inset(35% 0 45% 0);transform:translate(-5px,2px);color:#5fa5ff;text-shadow:-4px 0 #00e5ff,4px 0 #d4f7ff}
          42%{clip-path:inset(75% 0 3% 0);transform:translate(5px,-2px);color:#00e5ff;text-shadow:4px 0 #5fa5ff,-4px 0 #00e5ff}
          57%{clip-path:inset(5% 0 65% 0);transform:translate(-5px,2px);color:#06267c;text-shadow:-4px 0 #d4f7ff,4px 0 #5fa5ff}
          71%{clip-path:inset(88% 0 2% 0);transform:translate(5px,-2px);color:#eef4ff;text-shadow:4px 0 #00e5ff,-4px 0 #5fa5ff}
          85%{clip-path:inset(25% 0 55% 0);transform:translate(-5px,2px);color:#5fa5ff;text-shadow:-4px 0 #06267c,4px 0 #00e5ff}
          100%{clip-path:inset(48% 0 28% 0);transform:translate(5px,-2px);color:#00e5ff;text-shadow:4px 0 #00e5ff,-4px 0 #5fa5ff}
        }

        @keyframes glitchSliceB {
          0%{clip-path:inset(8% 0 55% 0);transform:translate(5px,-2px);color:#d4f7ff;text-shadow:4px 0 #d4f7ff,-4px 0 #00e5ff}
          16%{clip-path:inset(28% 0 18% 0);transform:translate(-5px,2px);color:#00e5ff;text-shadow:-4px 0 #06267c,4px 0 #00e5ff}
          33%{clip-path:inset(65% 0 8% 0);transform:translate(5px,-2px);color:#5fa5ff;text-shadow:4px 0 #00e5ff,-4px 0 #5fa5ff}
          50%{clip-path:inset(18% 0 48% 0);transform:translate(-5px,2px);color:#06267c;text-shadow:-4px 0 #d4f7ff,4px 0 #06267c}
          66%{clip-path:inset(82% 0 3% 0);transform:translate(5px,-2px);color:#eef4ff;text-shadow:4px 0 #00e5ff,-4px 0 #5fa5ff}
          83%{clip-path:inset(3% 0 78% 0);transform:translate(-5px,2px);color:#5fa5ff;text-shadow:-4px 0 #5fa5ff,4px 0 #00e5ff}
          100%{clip-path:inset(43% 0 38% 0);transform:translate(5px,-2px);color:#00e5ff;text-shadow:4px 0 #d4f7ff,-4px 0 #06267c}
        }

        @keyframes glitchAccentBar {
          0%,89%{width:min(50%,560px)}
          90%{width:min(25%,280px);transform:translateX(30%);background:linear-gradient(90deg,#00e5ff,#06267c)}
          92%{width:min(60%,620px);transform:translateX(-5%)}
          94%,100%{width:min(50%,560px);transform:none}
        }

        @keyframes glitchLoadFill {
          0%{width:0%}
          45%{width:100%}
          46%{width:0%}
          100%{width:0%}
        }

        @keyframes glitchBlink {
          0%,49%{opacity:1}
          50%,100%{opacity:0}
        }

        @media (max-width: 768px) {
          .glitch-bg-center { opacity: 0.18; }
          .glitch-bg-tagline { letter-spacing: 10px; margin-left: 10px; }
          .glitch-bg-status { letter-spacing: 2px; font-size: 10px; }
        }
      `}</style>

      <div className="glitch-bg-bar" />
      <div className="glitch-bg-block" />
      <div className="glitch-bg-block delay-2" />
      <div className="glitch-bg-block delay-3" />
      <div className="glitch-bg-flash" />

      {hexFloats.map((item) => (
        <div
          key={item.id}
          className="glitch-bg-hex"
          style={{
            left: item.left,
            top: item.top,
            color: item.color,
            animationDuration: `${item.duration}s`,
            animationDelay: `${item.delay}s`,
          }}
        >
          {item.text}
        </div>
      ))}

      <div className="glitch-bg-center">
        <div className="glitch-bg-scene phase-1">
          <h1 className="glitch-bg-text glitch-bg-title glitch-bg-layer" data-text="NEXGEN AI">
            NEXGEN AI
          </h1>
          <div className="glitch-bg-accent" />
          <h2 className="glitch-bg-text glitch-bg-tagline glitch-bg-layer" data-text="2K27">
            2K27
          </h2>
          <div className="glitch-bg-loader-wrap">
            <div className="glitch-bg-loader" />
          </div>
          <div className="glitch-bg-status">INITIALIZING NEURAL CORE</div>
        </div>

        <div className="glitch-bg-scene phase-2 glitch-bg-phase2">
          <h1 className="glitch-bg-text glitch-bg-title glitch-bg-layer" data-text="THE INTELLIGENT ERA">
            THE INTELLIGENT ERA
          </h1>
          <div className="glitch-bg-accent" style={{ background: 'linear-gradient(90deg, transparent, #06267c, #00e5ff, #d4f7ff, transparent)' }} />
          <div className="glitch-bg-status" style={{ color: 'rgba(0,229,255,.65)' }}>
            SYSTEM FULLY OPERATIONAL
          </div>
        </div>
      </div>
    </div>
  );
}
