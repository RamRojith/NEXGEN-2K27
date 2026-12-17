'use client';

import { useEffect, useRef, useState } from 'react';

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

export default function GlitchIntro() {
  const [hexFloats, setHexFloats] = useState<HexFloat[]>([]);
  const [scrollProgress, setScrollProgress] = useState(0);
  const nextIdRef = useRef(0);
  const timeoutIdsRef = useRef<number[]>([]);

  useEffect(() => {
    const addFloat = () => {
      const id = nextIdRef.current;
      nextIdRef.current += 1;
      const float = createHexFloat(id);
      setHexFloats((current) => [...current.slice(-20), float]);

      const timeoutId = window.setTimeout(() => {
        setHexFloats((current) => current.filter((item) => item.id !== id));
        timeoutIdsRef.current = timeoutIdsRef.current.filter((item) => item !== timeoutId);
      }, float.duration * 1000 + 600);

      timeoutIdsRef.current.push(timeoutId);
    };

    for (let index = 0; index < 5; index += 1) {
      const timeoutId = window.setTimeout(() => {
        addFloat();
        timeoutIdsRef.current = timeoutIdsRef.current.filter((item) => item !== timeoutId);
      }, index * 600);
      timeoutIdsRef.current.push(timeoutId);
    }

    const intervalId = window.setInterval(addFloat, 1200);

    return () => {
      window.clearInterval(intervalId);
      timeoutIdsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId));
      timeoutIdsRef.current = [];
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const maxDistance = Math.max(window.innerHeight * 0.9, 1);
      setScrollProgress(Math.min(window.scrollY / maxDistance, 1));
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const translateY = `-${scrollProgress * 24}vh`;
  const scale = 1 - scrollProgress * 0.12;
  const opacity = 1 - scrollProgress * 0.9;
  const handleScrollDown = () => {
    const infoSection = document.querySelector('section.instruction-section');
    if (!(infoSection instanceof HTMLElement)) {
      window.scrollTo({ top: window.innerHeight, behavior: 'smooth' });
      return;
    }

    const y = infoSection.getBoundingClientRect().top + window.scrollY - 84;
    window.scrollTo({ top: y, behavior: 'smooth' });
  };

  return (
    <section
      aria-label="Glitch intro"
      style={{
        position: 'relative',
        height: '128vh',
        marginTop: 50,
        zIndex: 2,
      }}
    >
      <style>{`
        .glitch-intro-shell {
          position: sticky;
          top: 50px;
          height: calc(100vh - 50px);
          overflow: hidden;
          background:
            radial-gradient(circle at top left, rgba(6, 38, 124, 0.24), transparent 28%),
            radial-gradient(circle at bottom right, rgba(0, 229, 255, 0.16), transparent 30%),
            linear-gradient(180deg, rgba(2, 5, 20, 0.82), rgba(2, 5, 20, 0.58));
          border-bottom: 1px solid rgba(0, 229, 255, 0.15);
          box-shadow: inset 0 -30px 80px rgba(0, 0, 0, 0.25);
        }

        .glitch-intro-bar {
          position: absolute;
          left: 0;
          width: 100%;
          pointer-events: none;
          z-index: 3;
        }

        .glitch-intro-bar::before,
        .glitch-intro-bar::after {
          content: '';
          position: absolute;
          left: 0;
          width: 100%;
          mix-blend-mode: screen;
        }

        .glitch-intro-bar::before {
          height: 4px;
          background: #00e5ff;
          animation: glitchIntroBarA 0.15s steps(1) infinite;
        }

        .glitch-intro-bar::after {
          height: 2px;
          background: #5fa5ff;
          animation: glitchIntroBarB 0.1s steps(1) infinite;
        }

        .glitch-intro-block {
          position: absolute;
          height: 8px;
          z-index: 4;
          opacity: 0;
          mix-blend-mode: screen;
          animation: glitchIntroBlock 2s steps(1) infinite;
        }

        .glitch-intro-block.delay-2 { animation-delay: 0.6s; }
        .glitch-intro-block.delay-3 { animation-delay: 1.3s; }

        .glitch-intro-flash {
          position: absolute;
          inset: 0;
          z-index: 2;
          animation: glitchIntroFlash 4s steps(1) infinite;
        }

        .glitch-intro-grid {
          position: absolute;
          inset: 0;
          opacity: 0.12;
          background-image:
            linear-gradient(rgba(0, 229, 255, 0.08) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 229, 255, 0.08) 1px, transparent 1px);
          background-size: 44px 44px;
        }

        .glitch-intro-hex {
          position: absolute;
          font-family: 'Courier New', monospace;
          font-size: 10px;
          letter-spacing: 2px;
          z-index: 1;
          animation-name: glitchIntroHex;
          animation-timing-function: linear;
          animation-fill-mode: forwards;
          white-space: nowrap;
        }

        .glitch-intro-center {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 5;
          padding: 0 20px 80px;
        }

        .glitch-intro-hud {
          position: absolute;
          top: 18px;
          left: 18px;
          right: 18px;
          display: flex;
          justify-content: space-between;
          gap: 10px;
          color: rgba(226, 240, 255, 0.7);
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          z-index: 2;
        }

        .glitch-intro-stage {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 80px 24px 90px;
        }

        .glitch-intro-scene {
          position: absolute;
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
        }

        .glitch-intro-scene.phase-1 { animation: glitchIntroSeq1 7s infinite; }
        .glitch-intro-scene.phase-2 { animation: glitchIntroSeq2 7s infinite; opacity: 0; }

        .glitch-intro-text {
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

        .glitch-intro-title {
          font-size: clamp(5.5rem, 15vw, 13rem);
          letter-spacing: 8px;
          line-height: 0.92;
        }

        .glitch-intro-tagline {
          font-size: clamp(2rem, 5.8vw, 5rem);
          color: #00e5ff;
          margin-top: 14px;
          letter-spacing: 20px;
          margin-left: 20px;
        }

        .glitch-intro-phase2 .glitch-intro-title {
          font-size: clamp(3rem, 8.8vw, 7.5rem);
          letter-spacing: 6px;
          line-height: 0.95;
        }

        .glitch-intro-layer {
          position: relative;
          display: inline-block;
        }

        .glitch-intro-layer::before,
        .glitch-intro-layer::after {
          content: attr(data-text);
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: #020514;
        }

        .glitch-intro-layer::before {
          left: 5px;
          animation: glitchIntroSliceA .09s steps(1) infinite alternate;
        }

        .glitch-intro-layer::after {
          left: -5px;
          animation: glitchIntroSliceB .13s steps(1) infinite alternate;
        }

        .glitch-intro-accent {
          width: min(50%, 560px);
          height: 2px;
          margin-top: 24px;
          background: linear-gradient(90deg, transparent, #00e5ff, #5fa5ff, #06267c, transparent);
          box-shadow: 0 0 12px #00e5ff;
          animation: glitchIntroAccent 1.5s steps(1) infinite;
        }

        .glitch-intro-loader-wrap {
          width: min(320px, 62vw);
          height: 3px;
          margin-top: 22px;
          background: rgba(6,38,124,.14);
          border: 1px solid rgba(0,229,255,.2);
          position: relative;
        }

        .glitch-intro-loader {
          position: absolute;
          inset: 0 auto 0 0;
          background: linear-gradient(90deg, #06267c, #00e5ff);
          box-shadow: 0 0 10px #00e5ff;
          animation: glitchIntroLoad 7s linear infinite;
        }

        .glitch-intro-status {
          font-family: 'Courier New', monospace;
          font-size: 11px;
          color: rgba(0,229,255,.62);
          letter-spacing: 4px;
          margin-top: 12px;
          animation: glitchIntroBlink 1.2s steps(1) infinite;
        }

        .glitch-intro-scroll {
          position: absolute;
          bottom: 24px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          color: rgba(236, 247, 255, 0.92);
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          z-index: 2;
        }

        .glitch-intro-scroll-btn {
          border: 1px solid rgba(0, 229, 255, 0.28);
          background:
            linear-gradient(180deg, rgba(7, 17, 45, 0.72), rgba(2, 10, 28, 0.52));
          color: inherit;
          text-transform: inherit;
          letter-spacing: inherit;
          font-family: inherit;
          font-size: inherit;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          min-width: min(72vw, 300px);
          padding: 10px 18px 12px;
          border-radius: 28px;
          box-shadow:
            0 0 0 1px rgba(212, 247, 255, 0.04) inset,
            0 0 14px rgba(0, 229, 255, 0.12),
            0 10px 28px rgba(0, 0, 0, 0.28);
          opacity: 0.96;
          backdrop-filter: blur(6px);
          transition: opacity 0.2s ease, transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        }

        .glitch-intro-scroll-copy {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          font-size: clamp(0.72rem, 0.82vw, 0.84rem);
          font-weight: 700;
          line-height: 1.25;
          text-shadow:
            0 0 10px rgba(0, 229, 255, 0.18),
            0 0 24px rgba(95, 165, 255, 0.12);
        }

        .glitch-intro-scroll-btn:hover {
          opacity: 1;
          transform: translateY(-2px);
          border-color: rgba(212, 247, 255, 0.48);
          box-shadow:
            0 0 0 1px rgba(212, 247, 255, 0.08) inset,
            0 0 18px rgba(0, 229, 255, 0.2),
            0 14px 34px rgba(0, 0, 0, 0.34);
        }

        .glitch-intro-scroll-btn:focus-visible {
          outline: 2px solid rgba(212, 247, 255, 0.95);
          outline-offset: 4px;
        }

        .glitch-intro-scroll-line {
          width: 2px;
          height: 38px;
          border-radius: 999px;
          background: linear-gradient(180deg, rgba(0,229,255,0), rgba(212,247,255,0.92), rgba(0,229,255,0));
          box-shadow: 0 0 10px rgba(0, 229, 255, 0.34);
          animation: glitchIntroScrollPulse 1.4s ease-in-out infinite;
        }

        @keyframes glitchIntroBarA {
          0%{top:23%;opacity:0} 5%{top:23%;opacity:.7} 10%{opacity:0}
          30%{top:67%;opacity:.5} 35%{opacity:0}
          70%{top:44%;opacity:.6} 75%{opacity:0} 100%{opacity:0}
        }

        @keyframes glitchIntroBarB {
          0%{top:55%;opacity:0} 7%{top:55%;opacity:.9} 12%{opacity:0}
          45%{top:31%;opacity:.4} 50%{opacity:0}
          80%{top:78%;opacity:.7} 85%{opacity:0} 100%{opacity:0}
        }

        @keyframes glitchIntroBlock {
          0%{top:20%;left:10%;width:120px;background:#00e5ff;opacity:0}
          5%{opacity:.8} 8%{opacity:0}
          30%{top:55%;left:65%;width:80px;background:#5fa5ff;opacity:0}
          33%{opacity:.9} 35%{opacity:0}
          60%{top:38%;left:30%;width:200px;height:4px;background:#d4f7ff;opacity:0}
          63%{opacity:.6} 65%{opacity:0}
          85%{top:72%;left:50%;width:60px;height:12px;background:#00e5ff;opacity:0}
          88%{opacity:1} 90%{opacity:0} 100%{opacity:0}
        }

        @keyframes glitchIntroFlash {
          0%,97%{background:transparent;opacity:0}
          97.5%{background:rgba(6,38,124,.09);opacity:1}
          98%{background:rgba(0,229,255,.08)}
          98.5%{background:rgba(95,165,255,.06)}
          99%{background:transparent;opacity:0}
        }

        @keyframes glitchIntroHex {
          0%{transform:translateY(0) translateX(0);opacity:0}
          10%{opacity:.5}
          90%{opacity:.25}
          100%{transform:translateY(-80px) translateX(20px);opacity:0}
        }

        @keyframes glitchIntroSeq1 {
          0%{opacity:1;transform:scale(1) skew(0deg);filter:none}
          40%{opacity:1;transform:scale(1.12) skew(0deg);filter:none}
          45%{opacity:1;transform:scale(1.18) skew(6deg);filter:contrast(300%) saturate(200%)}
          46%,100%{opacity:0;transform:scale(1)}
        }

        @keyframes glitchIntroSeq2 {
          0%,47%{opacity:0;transform:scale(0.85)}
          49%{opacity:1;transform:scale(0.9) skew(-6deg)}
          50%{opacity:1;transform:scale(1)}
          88%{opacity:1;transform:scale(1.1)}
          93%{opacity:1;transform:scale(1.15) skew(4deg);filter:hue-rotate(60deg)}
          95%,100%{opacity:0;transform:scale(1)}
        }

        @keyframes glitchIntroSliceA {
          0%{clip-path:inset(15% 0 75% 0);transform:translate(-5px,2px);color:#00e5ff;text-shadow:-4px 0 #5fa5ff,4px 0 #00e5ff}
          14%{clip-path:inset(55% 0 12% 0);transform:translate(5px,-2px);color:#eef4ff;text-shadow:4px 0 #06267c,-4px 0 #00e5ff}
          28%{clip-path:inset(35% 0 45% 0);transform:translate(-5px,2px);color:#5fa5ff;text-shadow:-4px 0 #00e5ff,4px 0 #d4f7ff}
          42%{clip-path:inset(75% 0 3% 0);transform:translate(5px,-2px);color:#00e5ff;text-shadow:4px 0 #5fa5ff,-4px 0 #00e5ff}
          57%{clip-path:inset(5% 0 65% 0);transform:translate(-5px,2px);color:#06267c;text-shadow:-4px 0 #d4f7ff,4px 0 #5fa5ff}
          71%{clip-path:inset(88% 0 2% 0);transform:translate(5px,-2px);color:#eef4ff;text-shadow:4px 0 #00e5ff,-4px 0 #5fa5ff}
          85%{clip-path:inset(25% 0 55% 0);transform:translate(-5px,2px);color:#5fa5ff;text-shadow:-4px 0 #06267c,4px 0 #00e5ff}
          100%{clip-path:inset(48% 0 28% 0);transform:translate(5px,-2px);color:#00e5ff;text-shadow:4px 0 #00e5ff,-4px 0 #5fa5ff}
        }

        @keyframes glitchIntroSliceB {
          0%{clip-path:inset(8% 0 55% 0);transform:translate(5px,-2px);color:#d4f7ff;text-shadow:4px 0 #d4f7ff,-4px 0 #00e5ff}
          16%{clip-path:inset(28% 0 18% 0);transform:translate(-5px,2px);color:#00e5ff;text-shadow:-4px 0 #06267c,4px 0 #00e5ff}
          33%{clip-path:inset(65% 0 8% 0);transform:translate(5px,-2px);color:#5fa5ff;text-shadow:4px 0 #00e5ff,-4px 0 #5fa5ff}
          50%{clip-path:inset(18% 0 48% 0);transform:translate(-5px,2px);color:#06267c;text-shadow:-4px 0 #d4f7ff,4px 0 #06267c}
          66%{clip-path:inset(82% 0 3% 0);transform:translate(5px,-2px);color:#eef4ff;text-shadow:4px 0 #00e5ff,-4px 0 #5fa5ff}
          83%{clip-path:inset(3% 0 78% 0);transform:translate(-5px,2px);color:#5fa5ff;text-shadow:-4px 0 #5fa5ff,4px 0 #00e5ff}
          100%{clip-path:inset(43% 0 38% 0);transform:translate(5px,-2px);color:#00e5ff;text-shadow:4px 0 #d4f7ff,-4px 0 #06267c}
        }

        @keyframes glitchIntroAccent {
          0%,89%{width:min(50%,560px)}
          90%{width:min(25%,280px);transform:translateX(30%);background:linear-gradient(90deg,#00e5ff,#06267c)}
          92%{width:min(60%,620px);transform:translateX(-5%)}
          94%,100%{width:min(50%,560px);transform:none}
        }

        @keyframes glitchIntroLoad {
          0%{width:0%}
          45%{width:100%}
          46%{width:0%}
          100%{width:0%}
        }

        @keyframes glitchIntroBlink {
          0%,49%{opacity:1}
          50%,100%{opacity:0}
        }

        @keyframes glitchIntroScrollPulse {
          0%,100%{transform:scaleY(0.65);opacity:0.4}
          50%{transform:scaleY(1);opacity:1}
        }

        @media (max-width: 768px) {
          .glitch-intro-shell {
            height: calc(100svh - 50px);
          }
          .glitch-intro-center {
            padding: 0 14px 40px;
          }
          .glitch-intro-stage {
            padding: 54px 16px 56px;
          }
          .glitch-intro-title { font-size: clamp(4rem, 18vw, 7.5rem); letter-spacing: 5px; }
          .glitch-intro-tagline { font-size: clamp(1.4rem, 8vw, 3rem); letter-spacing: 10px; margin-left: 10px; }
          .glitch-intro-status { letter-spacing: 2px; font-size: 10px; }
          .glitch-intro-hud { font-size: 10px; letter-spacing: 0.08em; }
          .glitch-intro-scroll {
            bottom: 14px;
            font-size: 10px;
          }
          .glitch-intro-scroll-btn {
            min-width: min(80vw, 260px);
            padding: 9px 14px 11px;
            gap: 7px;
          }
          .glitch-intro-scroll-line {
            height: 30px;
          }
        }

        @media (max-width: 480px) {
          .glitch-intro-shell {
            height: calc(100svh - 50px);
          }
          .glitch-intro-stage {
            padding: 44px 12px 44px;
          }
          .glitch-intro-title {
            font-size: clamp(3.1rem, 17vw, 5.6rem);
            letter-spacing: 3px;
            line-height: 0.98;
          }
          .glitch-intro-tagline {
            font-size: clamp(1.05rem, 7vw, 2rem);
            letter-spacing: 6px;
            margin-top: 10px;
            margin-left: 6px;
          }
          .glitch-intro-accent {
            width: min(68%, 250px);
            margin-top: 18px;
          }
          .glitch-intro-loader-wrap {
            width: min(220px, 72vw);
            margin-top: 16px;
          }
          .glitch-intro-status {
            margin-top: 10px;
            font-size: 9px;
            letter-spacing: 1.5px;
          }
          .glitch-intro-scroll-btn {
            min-width: min(84vw, 240px);
            padding: 8px 12px 10px;
          }
          .glitch-intro-scroll-copy {
            font-size: 0.68rem;
          }
        }
      `}</style>

      <div
        className="glitch-intro-shell"
        style={{
          transform: `translate3d(0, ${translateY}, 0) scale(${scale})`,
          opacity,
          transformOrigin: 'center top',
        }}
      >
        <div className="glitch-intro-grid" />
        <div className="glitch-intro-bar" />
        <div className="glitch-intro-block" />
        <div className="glitch-intro-block delay-2" />
        <div className="glitch-intro-block delay-3" />
        <div className="glitch-intro-flash" />

        {hexFloats.map((item) => (
          <div
            key={item.id}
            className="glitch-intro-hex"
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

        <div className="glitch-intro-center">
          
          <div className="glitch-intro-stage">
            <div className="glitch-intro-scene phase-1">
              <h1 className="glitch-intro-text glitch-intro-title glitch-intro-layer" data-text="NEXGEN AI">
                NEXGEN AI
              </h1>
              <div className="glitch-intro-accent" />
              <h2 className="glitch-intro-text glitch-intro-tagline glitch-intro-layer" data-text="2K27">
                2K27
              </h2>
              <div className="glitch-intro-loader-wrap">
                <div className="glitch-intro-loader" />
              </div>
              <div className="glitch-intro-status">INITIALIZING NEURAL CORE</div>
            </div>

            <div className="glitch-intro-scene phase-2 glitch-intro-phase2">
              <h1 className="glitch-intro-text glitch-intro-title glitch-intro-layer" data-text="THE INTELLIGENT ERA">
                THE INTELLIGENT ERA
              </h1>
              <div className="glitch-intro-accent" style={{ background: 'linear-gradient(90deg, transparent, #06267c, #00e5ff, #d4f7ff, transparent)' }} />
              <div className="glitch-intro-status" style={{ color: 'rgba(0,229,255,.65)' }}>
                SYSTEM FULLY OPERATIONAL
              </div>
            </div>
          </div>
        </div>

        <div className="glitch-intro-scroll">
          <button type="button" className="glitch-intro-scroll-btn" onClick={handleScrollDown} aria-label="Scroll down for event information">
            <span className="glitch-intro-scroll-copy">SCROLL DOWN FOR EVENT INFO AND REGISTRATION</span>  
          </button>
        </div>
      </div>
    </section>
  );
}
