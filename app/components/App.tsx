'use client';

import React, { useRef, useState, useEffect, ChangeEvent, FormEvent } from 'react';
import { useMutation, useQuery, useConvex } from 'convex/react';
import { ConvexError } from 'convex/values';
import { getEventDisplayName, getEventProtocol } from '@/lib/event-protocols';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import SiteNav from './SiteNav';
import TechText from './TechText';
import TextCursor from './TextCursor';
import Aurora from './Aurora';
import DecodeText from './DecodeText';
import NeuralNet from './NeuralNet';
import EventTape from './EventTape';
import SiteFooter from './SiteFooter';
import PaperIntro from './PaperIntro';

// ─── Types ────────────────────────────────────────────────────────────────────

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

interface ModalProps {
  onClose: () => void;
}

const FRIENDLY_DUPLICATE_TEAM_MESSAGE = 'A team with this name is already registered. Please use a different team name.';
const ONLINE_REGISTRATION_DEADLINE = new Date('2027-01-29T23:59:00+05:30').getTime();
const ON_SPOT_REGISTRATION_FEE_PER_MEMBER = 450;

const getFriendlyRegistrationError = (error: unknown) => {
  // Messages sent with ConvexError (e.g. a student already in another team) reach the browser as error.data.
  if (error instanceof ConvexError && typeof error.data === 'string') return error.data;
  const message = error instanceof Error ? error.message : String(error);
  return message.includes(FRIENDLY_DUPLICATE_TEAM_MESSAGE) ? FRIENDLY_DUPLICATE_TEAM_MESSAGE : message;
};

// ─── Main App ─────────────────────────────────────────────────────────────────

const svgProps = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

const GUIDELINES: Array<{ title: string; icon: React.ReactNode; lines: string[] }> = [
  {
    title: 'Registration fee',
    icon: <svg {...svgProps}><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>,
    lines: [
      'Online registration is ₹400 per participant and covers all selected events.',
      'On-spot registration is ₹450 per participant and covers all selected events.',
    ],
  },
  {
    title: 'Team size',
    icon: <svg {...svgProps}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>,
    lines: ['2 to 4 members per team (minimum 2, maximum 4).'],
  },
  {
    title: 'Event choice',
    icon: <svg {...svgProps}><polyline points="9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>,
    lines: [
      'Select only 1 technical event and 0 to 2 non-technical events.',
      'Selecting 2 technical events is not allowed.',
    ],
  },
  {
    title: 'Cash prize',
    icon: <svg {...svgProps}><path d="M8 21h8" /><path d="M12 17v4" /><path d="M7 4h10v4a5 5 0 0 1-10 0V4z" /><path d="M17 6h2a2 2 0 0 1 0 4h-2" /><path d="M7 6H5a2 2 0 0 0 0 4h2" /></svg>,
    lines: ['Cash prizes are provided only for technical events.'],
  },
  {
    title: 'Reporting',
    icon: <svg {...svgProps}><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 14" /></svg>,
    lines: ['Reporting time is 9:00 AM.', 'Venue: Shri PRR Hall, Third Floor.'],
  },
  {
    title: 'Food',
    icon: <svg {...svgProps}><path d="M18 8h1a4 4 0 0 1 0 8h-1" /><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" /><line x1="6" y1="1" x2="6" y2="4" /><line x1="10" y1="1" x2="10" y2="4" /><line x1="14" y1="1" x2="14" y2="4" /></svg>,
    lines: ['Lunch and refreshments will be provided for all participants.'],
  },
  {
    title: 'Laptop',
    icon: <svg {...svgProps}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M2 20h20" /></svg>,
    lines: ['Students must bring their own laptops for the event.'],
  },
];

type HomeEvent = { slug: string; name: string; tagline: string; poster: string };
const HOME_EVENTS: Record<'technical' | 'non-technical', HomeEvent[]> = {
  technical: [
    { slug: 'hackxpress', name: 'HACKXPRESS', tagline: 'Showcase cutting edge research in dynamic presentation. Registration fee applies for this event.', poster: '/posters/HackXpress.jpg' },
    { slug: 'project-expo', name: 'PROJECT EXPO', tagline: 'Unlock your potential; dive into code with your project models. Registration fee applies for this event.', poster: '/posters/project-expo.jpg' },
    { slug: 'glitch-hunters', name: 'GLITCH HUNTERS', tagline: 'Clear paired challenge rounds with speed, logic, and tight team coordination.', poster: '/posters/Glitch Hunters.jpg' },
  ],
  'non-technical': [
    { slug: 'mystique', name: 'MYSTIQUE', tagline: 'Unleash your inner detective with creative sparks on campus.', poster: '/posters/Mystique.jpg' },
    { slug: 'pixel-blend', name: 'PIXEL BLEND', tagline: 'Capture the Colour. Create the Collage!', poster: '/posters/PixelBlend.jpg' },
    { slug: 'frame-flix', name: 'FRAME FLIX', tagline: 'Capture. Create. Inspire!', poster: '/posters/Frame Flix.jpg' },
    { slug: 'fun-frenzy', name: 'FUN FRENZY', tagline: 'Squad up, survive, and outplay rival teams in Free Fire matches.', poster: '/posters/Fun Frenzy.jpg' },
  ],
};

const LINEUP = [...HOME_EVENTS.technical, ...HOME_EVENTS['non-technical']];

const REGISTRATION_STEPS = [
  { title: 'Gather your team', text: "2 to 4 members. Keep each member's Register Number, email, phone number and a student ID card photo ready." },
  { title: 'Pick your events', text: 'Choose 1 technical event and 0 to 2 non-technical events.' },
  { title: 'Pay the fee', text: 'Pay ₹400 per member from a single account, then enter the transaction ID and upload the payment screenshot.' },
  { title: 'Check your status', text: 'Enter your team name in Check registration status to see when your payment is verified.' },
];

const FAQS = [
  { q: 'How much does registration cost?', a: '₹400 per participant when you register online, or ₹450 per participant on the spot. The fee covers every event you select.' },
  { q: 'Do Ramco Institute of Technology students pay?', a: 'No. Tick the Ramco Institute of Technology box in the registration form and the payment step is skipped.' },
  { q: 'How many events can my team take part in?', a: 'Exactly one technical event and 0 to 2 non-technical events.' },
  { q: 'Can we register on the event day?', a: 'Yes. On-spot registration is available at the registration desk at ₹450 per participant.' },
  { q: 'Which events have cash prizes?', a: 'Cash prizes are provided only for technical events, with ₹8,000 in prizes for each technical event.' },
  { q: 'Is food provided?', a: 'Lunch and refreshments are provided for all participants.' },
  { q: 'What should we bring?', a: 'Your student ID card, which is mandatory, and your own laptop.' },
  { q: 'How do we know our registration is confirmed?', a: 'Select Check registration status and enter your team name. The payment status changes to Verified once the organizers confirm your payment.' },
];

export default function App() {
  const [showRegistration, setShowRegistration] = useState<boolean>(false);
  const [showStatusCheck, setShowStatusCheck] = useState<boolean>(false);
  const [showRegistrationClosedNotice, setShowRegistrationClosedNotice] = useState<boolean>(false);
  // The opening sequence prints the hero on paper, so 2K27 must be complete (no assemble) when it runs.
  const [yearIntro, setYearIntro] = useState<'none' | 'assemble'>('assemble');
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [activeCategory, setActiveCategory] = useState<'technical' | 'non-technical'>('technical');

  useEffect(() => {
    const lockup = document.querySelector<HTMLElement>('.hero-title-lockup');
    const year = document.querySelector<HTMLElement>('.hero-year');
    const context = document.createElement('canvas').getContext('2d');
    if (!lockup || !year || !context) return;

    let frame = 0;
    let disposed = false;
    const trackingSupported = 'letterSpacing' in context;
    const measure = (text: string, size: number, family: string) => {
      context.font = `800 ${size}px ${family}`;
      const tracking = -0.02 * size;
      if (trackingSupported) context.letterSpacing = `${tracking}px`;
      const metrics = context.measureText(text);
      const width = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
      const trackedWidth = trackingSupported ? width : width + tracking * Math.max(0, text.length - 1);
      return { width: trackedWidth, height: metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent };
    };

    const fit = () => {
      frame = 0;
      if (disposed || !year.clientWidth || !year.clientHeight) return;
      const family = getComputedStyle(lockup).fontFamily;
      const yearAtBaseSize = measure('2K27', 320, family);
      const scale = Math.min(1, (year.clientWidth * 0.9) / yearAtBaseSize.width, (year.clientHeight * 0.66) / yearAtBaseSize.height);
      const yearTextWidth = measure('2K27', 320 * scale, family).width;
      const nameAtBaseSize = measure('NEXGEN AI', 100, family).width;
      const titleSize = (yearTextWidth / nameAtBaseSize) * 100;
      const logoLeft = (lockup.clientWidth - year.clientWidth) / 2 + (year.clientWidth - yearTextWidth) / 2 - titleSize * 1.12;
      lockup.style.fontSize = `${titleSize}px`;
      lockup.style.setProperty('--hero-name-width', `${yearTextWidth}px`);
      lockup.style.setProperty('--hero-logo-left', `${logoLeft}px`);
    };
    const scheduleFit = () => {
      if (!frame) frame = requestAnimationFrame(fit);
    };
    const observer = new ResizeObserver(scheduleFit);
    observer.observe(year);
    window.addEventListener('resize', scheduleFit, { passive: true });
    void document.fonts.ready.then(scheduleFit);
    scheduleFit();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', scheduleFit);
    };
  }, []);

  const handleRegisterClick = () => {
    setShowStatusCheck(false);
    if (Date.now() > ONLINE_REGISTRATION_DEADLINE) {
      setShowRegistration(false);
      setShowRegistrationClosedNotice(true);
      return;
    }
    setShowRegistration(true);
    setShowRegistrationClosedNotice(false);
  };

  useEffect(() => {
    const targetDate = new Date('January 29, 2027 09:00:00').getTime();
    const tick = () => {
      const now = new Date().getTime();
      const distance = targetDate - now;
      if (distance < 0) { clearInterval(interval); return; }
      setTimeLeft({
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((distance % (1000 * 60)) / 1000),
      });
    };
    const interval = setInterval(tick, 1000);
    const first = setTimeout(tick, 0); // fill the countdown in straight away, not after the first second
    return () => { clearInterval(interval); clearTimeout(first); };
  }, []);

  // Event pages link to /?register=1 so their Register button opens the form here.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('register') !== '1') return;
    window.history.replaceState(null, '', window.location.pathname);
    // One-time read of the URL on load; the URL is the external source here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    handleRegisterClick();
  }, []);

  return (
    <div className="nx">
      <PaperIntro onYear={setYearIntro} />
      <SiteNav onRegister={handleRegisterClick} />

      <main id="top">
        {/* Hero */}
        <div className="home-hero-wrap">
          <Aurora className="hero-aurora" colorStops={['#8B6CFF', '#FFB627', '#4F35D6']} lightMode speed={0.5} height={0.28} opacity={0.45} dpr={1} />
          <TextCursor text="Nexgen AI" className="hero-cursor" color="#8B6CFF" fontFamily="var(--display)" fontSize={13} fontWeight={700} spacing={100} maxPoints={6} />
          <section className="nx-container home-hero">
            <div className="hero-copy">
              <span className="nx-chip hero-kicker">A National Level Technical Symposium</span>
              <h1 className="hero-title">
                <span className="hero-word">
                  <span className="sr-only">NEXGEN AI</span>
                  {/* Letters blur in one by one (site.css); each word stays unbroken. */}
                <span className="hero-title-lockup" aria-hidden="true">
                    <Image src="/nexgen-ai-logo.webp" alt="" width={88} height={88} className="hero-title-logo" priority unoptimized />
                    <span className="hero-title-words">
                      {['NEXGEN', 'AI'].map((word, w) => (
                        <React.Fragment key={word}>
                          {w > 0 && ' '}
                          <span className="hero-word-part">
                            {word.split('').map((ch, c) => (
                              <span key={c} className="hero-char" style={{ '--i': w * 7 + c } as React.CSSProperties}>{ch}</span>
                            ))}
                          </span>
                        </React.Fragment>
                      ))}
                    </span>
                  </span>
                </span>
                <TechText text="2K27" className="hero-year" color="#4F35D6" accentColor="#8B6CFF" fontWeight={800} fontSize={320} letterSpacing={-0.02} align="center" intro={yearIntro} />
              </h1>
              <p className="hero-theme">The Intelligent Era</p>
              <p className="hero-host">
                Hosted by the Department of Artificial Intelligence and Data Science,
                Ramco Institute of Technology, Rajapalayam.
              </p>
              <div className="cta-container">
                <button className="btn-neon" onClick={handleRegisterClick}>
                  Register your team
                </button>
                <button className="btn-outline" onClick={() => { setShowStatusCheck(true); setShowRegistration(false); }}>
                  Check registration status
                </button>
              </div>
            </div>

            <div className="hero-stage">
              <svg className="stage-stamp" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
                <defs><path id="stamp-ring" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" /></defs>
                <circle cx="60" cy="60" r="58" />
                <g className="stage-stamp-ring">
                  <text><textPath href="#stamp-ring" textLength="272">NEXGEN AI 2K27 ✦ 29 JAN 2027 ✦ </textPath></text>
                </g>
                <text x="60" y="68" textAnchor="middle" className="stage-stamp-core">AI</text>
              </svg>
            <aside className="pass" aria-label="Event day details">
              <p className="pass-label">Event pass</p>
              <div className="pass-date">
                <span className="pass-day">29</span>
                <span className="pass-month">January 2027<span>Friday</span></span>
              </div>
              <dl className="pass-facts">
                <div><dt>Reporting</dt><dd>9:00 AM</dd></div>
                <div><dt>Venue</dt><dd>Shri PRR Hall, Third Floor</dd></div>
              </dl>
              <div className="pass-perf" aria-hidden="true" />
              <p className="pass-label">Starts in</p>
              <div className="countdown" role="timer" aria-live="off">
                {([
                  { num: timeLeft.days, label: 'Days' },
                  { num: timeLeft.hours, label: 'Hours' },
                  { num: timeLeft.minutes, label: 'Mins' },
                  { num: timeLeft.seconds, label: 'Secs' },
                ] as Array<{ num: number; label: string }>).map(({ num, label }) => (
                  <div key={label} className="countdown-cell">
                    <span className="countdown-num">{num.toString().padStart(2, '0')}</span>
                    <span className="countdown-label">{label}</span>
                  </div>
                ))}
              </div>
              <p className="pass-note">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M14 10h4M14 14h4M6 16.5c.8-1.5 2-2 3-2s2.2.5 3 2"/></svg>
                ID card is mandatory, and discipline is required throughout the event.
              </p>
            </aside>
            </div>
          </section>
        </div>

        <div className="nx-container">
          <div className="facts-strip">
            <div><strong>₹8,000</strong><span>Cash prizes for each technical event</span></div>
            <div><strong>7 events</strong><span>3 technical and 4 non-technical</span></div>
            <div><strong>2 to 4</strong><span>Members in each team</span></div>
            <div><strong>₹400</strong><span>Per participant, covers all your events</span></div>
          </div>
        </div>

        <EventTape />

        <section className="prize-block" id="prizes" aria-labelledby="prize-heading">
          <NeuralNet className="prize-neural" />
          <div className="nx-container prize-inner">
            <div>
              <p className="prize-kicker">Cash prizes</p>
              <h2 id="prize-heading" className="prize-amount">₹24,000</h2>
              <p className="prize-copy">₹8,000 in cash prizes for each of the 3 technical events. Cash prizes are provided only for technical events.</p>
            </div>
            <ul className="prize-events">
              {HOME_EVENTS.technical.map((ev) => (
                <li key={ev.slug}>
                  <Link href={`/protocol/${ev.slug}`}>
                    <span className="prize-thumb"><Image src={ev.poster} alt="" fill sizes="120px" /></span>
                    <span><strong>{ev.name}</strong><small>₹8,000 in prizes</small></span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Events */}
        <section className="nx-section" id="events">
          <div className="nx-container">
            <div className="events-head">
              <div>
                <h2 className="nx-heading"><DecodeText text="Events" /></h2>
                <p className="nx-lead">Each team picks one technical event and one or more non-technical events.</p>
              </div>
              <div className="category-toggle-container" role="tablist" aria-label="Event track">
                <button
                  role="tab"
                  aria-selected={activeCategory === 'technical'}
                  className={`category-btn ${activeCategory === 'technical' ? 'active' : ''}`}
                  onClick={() => setActiveCategory('technical')}
                >
                  Technical<span>3</span>
                </button>
                <button
                  role="tab"
                  aria-selected={activeCategory === 'non-technical'}
                  className={`category-btn ${activeCategory === 'non-technical' ? 'active' : ''}`}
                  onClick={() => setActiveCategory('non-technical')}
                >
                  Non-technical<span>4</span>
                </button>
              </div>
            </div>

            <div className="events-grid" key={activeCategory}>
              {HOME_EVENTS[activeCategory].map((ev) => (
                <article key={ev.slug} className="event-card">
                  <div className="event-card-media">
                    <Image src={ev.poster} alt={`${ev.name} poster`} fill sizes="(max-width: 760px) 100vw, 380px" />
                  </div>
                  <div className="event-card-body">
                    <div className="event-card-meta">
                      {activeCategory === 'technical' && <span className="nx-chip is-amber">₹8,000 prizes</span>}
                      <span className="nx-chip">{getEventProtocol(ev.slug)?.venue}</span>
                    </div>
                    <h3 className="event-card-name">{ev.name}</h3>
                    <p className="event-card-tagline">{ev.tagline}</p>
                    <Link href={`/protocol/${ev.slug}`} className="event-card-btn">
                      Rules and details
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Guidelines */}
        <section className="nx-section" id="guidelines">
          <div className="nx-container guide-layout">
            <div className="guide-intro">
              <h2 className="nx-heading"><DecodeText text="Before you register" /></h2>
              <p className="nx-lead">
                NEXGEN AI 2K27 brings together the brightest minds in AI and Data Science for a day of
                competition and ideas, organized by RIT. Here is what every team needs to know.
              </p>
            </div>

            <ul className="guide-list">
              {GUIDELINES.map((item) => (
                <li key={item.title} className="guide-item">
                  <span className="guide-icon" aria-hidden="true">{item.icon}</span>
                  <h3>{item.title}</h3>
                  <div>
                    {item.lines.map((line) => <p key={line}>{line}</p>)}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How to register */}
        <section className="nx-section nx-section-band" id="how-to-register">
          <div className="nx-container">
            <h2 className="nx-heading"><DecodeText text="How to register" /></h2>
            <p className="nx-lead">Registration takes a few minutes. One member fills the form for the whole team.</p>
            <ol className="steps">
              {REGISTRATION_STEPS.map((step, index) => (
                <li key={step.title} className="step">
                  <span className="step-num" aria-hidden="true">{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
            <div className="steps-cta">
              <button className="btn-neon" onClick={handleRegisterClick}>Register your team</button>
              <p>Ramco Institute of Technology teams skip the payment step.</p>
            </div>
          </div>
        </section>

        {/* Lineup */}
        <section className="lineup" aria-labelledby="lineup-heading">
          <div className="nx-container lineup-head">
            <h2 id="lineup-heading" className="nx-heading"><DecodeText text="The lineup" /></h2>
            <p>Seven events in one day. Pick yours.</p>
          </div>
          <div className="lineup-track-wrap">
            <div className="lineup-track">
              {[...LINEUP, ...LINEUP].map((ev, index) => (
                <Link
                  key={`${ev.slug}-${index}`}
                  href={`/protocol/${ev.slug}`}
                  className="lineup-item"
                  aria-hidden={index >= LINEUP.length}
                  tabIndex={index >= LINEUP.length ? -1 : undefined}
                >
                  <span className="lineup-poster">
                    <Image src={ev.poster} alt={`${ev.name} poster`} fill sizes="360px" />
                  </span>
                  <span className="lineup-name">{ev.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="nx-section nx-section-band" id="faq">
          <div className="nx-container faq-layout">
            <div>
              <h2 className="nx-heading"><DecodeText text="Questions" /></h2>
              <p className="nx-lead">Answers to what teams usually ask before the event.</p>
              <div className="faq-help">
                <p>Still unsure? Call any of the <a href="#contact">co-ordinators</a> listed below.</p>
              </div>
            </div>
            <div className="faq-list">
              {FAQS.map((faq) => (
                <details key={faq.q} className="faq-item">
                  <summary>{faq.q}</summary>
                  <p>{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing banner */}
        <section className="closing" aria-labelledby="closing-heading">
          <div className="nx-container closing-inner">
            <h2 id="closing-heading" className="closing-title"><DecodeText text="See you on 29 January 2027." /></h2>
            <p>Bring your team, your student ID card and your best ideas.</p>
            <div className="cta-container">
              <button className="btn-neon" onClick={handleRegisterClick}>Register your team</button>
              <button className="btn-outline" onClick={() => { setShowStatusCheck(true); setShowRegistration(false); }}>Check registration status</button>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />


      {/* Modals */}
      {showRegistration && <RegistrationModal onClose={() => setShowRegistration(false)} />}
      {showRegistrationClosedNotice && <RegistrationClosedModal onClose={() => setShowRegistrationClosedNotice(false)} />}
      {showStatusCheck && <StatusCheckModal onClose={() => setShowStatusCheck(false)} />}
      {/* <AdminDashboard /> */}
    </div>
  );
}

// ─── Tilted Card Component is imported from TiltedCard.tsx ─────────────

// ─── Proof Link Helper ────────────────────────────────────────────────────────

// ─── Admin Dashboard ───────────────────────────────────────────────────────────

function RegistrationClosedModal({ onClose }: ModalProps) {
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-head">
          <button className="close-btn" onClick={onClose} aria-label="Close">&larr;</button>
          <h2 className="modal-title">Online registration</h2>
        </div>

        <div className="form-section">
          <div className="notice-card">
            <strong>Online registration closed</strong>
            Online registration closed on January 29, 2027 at 11:59 PM IST.
          </div>
          <p className="helper-copy">
            On-spot registration is available now at Rs. {ON_SPOT_REGISTRATION_FEE_PER_MEMBER} per member, covering all selected events.
            Visit the registration desk at the venue with your team details and complete payment there.
          </p>
          <button className="btn-neon" onClick={onClose} style={{ marginTop: '16px', width: '100%' }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// function AdminDashboard() {
//   const [isAdmin, setIsAdmin] = useState<boolean>(false);
//   const [showDashboard, setShowDashboard] = useState<boolean>(false);
//   const [password, setPassword] = useState<string>('');
//   const [filter, setFilter] = useState<string>('All');

//   const adminSecret = 'adminpassword123';

//   const allRegistrations = useQuery(
//     api.registrations.getAllRegistrations,
//     showDashboard && isAdmin ? {} : 'skip'
//   );

//   const login = (e: FormEvent<HTMLFormElement>) => {
//     e.preventDefault();
//     if (password === adminSecret) { setIsAdmin(true); }
//     else { alert('INVALID ACCESS KEY'); }
//   };

//   if (!showDashboard) {
//     return (
//       <button
//         onClick={() => setShowDashboard(true)}
//         style={{ position: 'fixed', bottom: '20px', right: '20px', opacity: 0.1, background: 'var(--neon-accent)', border: 'none', padding: '5px', cursor: 'pointer', zIndex: 1000 }}
//         title="Admin Access"
//       >
//         ADMIN
//       </button>
//     );
//   }

//   return (
//     <div className="modal-overlay" style={{ padding: '20px' }}>
//       <div className="modal-content" style={{ maxWidth: '1200px', width: '95%' }}>
//         <button className="close-btn" onClick={() => setShowDashboard(false)}>&larr;</button>
//         <h2 className="modal-title font-mono" style={{ paddingLeft: '50px' }}>&gt; SECURE_ADMIN_CORE</h2>

//         {!isAdmin ? (
//           <form onSubmit={login} className="font-mono">
//             <p style={{ marginBottom: '20px' }}>ENTER ADMINISTRATIVE KEY TO PROCEED.</p>
//             <input
//               type="password"
//               className="form-control"
//               value={password}
//               onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
//               placeholder="ACCESS_KEY"
//               autoFocus
//             />
//             <button type="submit" className="btn-neon" style={{ marginTop: '20px', width: '100%' }}>
//               AUTHORIZE_ACCESS
//             </button>
//           </form>
//         ) : (
//           <div className="font-mono">
//             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', flexWrap: 'wrap', gap: '20px' }}>
//               <div>
//                 <span style={{ color: 'var(--neon-accent)', fontSize: '0.85rem' }}>{'// LIVE — auto-synced with Convex'}</span>
//                 <select
//                   className="form-control"
//                   value={filter}
//                   onChange={(e: ChangeEvent<HTMLSelectElement>) => setFilter(e.target.value)}
//                   style={{ width: '150px', display: 'inline-block', marginLeft: '15px' }}
//                 >
//                   <option value="All">ALL</option>
//                 </select>
//               </div>
//               <p style={{ color: 'var(--neon-accent)' }}>TOTAL_NODES: {allRegistrations?.length ?? 0}</p>
//             </div>

//             {!allRegistrations ? (
//               <p>SYNCING_WITH_DATABASE...</p>
//             ) : (
//               <div style={{ overflowX: 'auto' }}>
//                 <table style={{ width: '100%', borderCollapse: 'collapse', color: 'var(--text-main)', fontSize: '0.9rem' }}>
//                   <thead>
//                     <tr style={{ borderBottom: '1px solid var(--neon-accent)', color: 'var(--neon-accent)', textAlign: 'left' }}>
//                       {['TEAM / COLLEGE', 'MEMBERS', 'CONTACT', 'EVENTS', 'PROOF', 'REGISTERED'].map((h) => (
//                         <th key={h} style={{ padding: '10px' }}>{h}</th>
//                       ))}
//                     </tr>
//                   </thead>
//                   <tbody>
//                     {allRegistrations
//                       .filter(() => filter === 'All')
//                       .map((t) => (
//                         <tr key={t._id} style={{ borderBottom: '1px solid var(--border-neon)' }}>
//                           <td style={{ padding: '15px' }}>
//                             <strong>{t.team_name}</strong><br />
//                             <span style={{ fontSize: '0.8rem', color: 'var(--dim-gray)' }}>{t.college_name}</span>
//                           </td>
//                           <td style={{ padding: '15px' }}>
//                             {t.member_1_name}<br />
//                             <span style={{ fontSize: '0.75rem', color: 'var(--dim-gray)' }}>{t.member_1_email}</span><br />
//                             <br />
//                             {t.member_2_name}<br />
//                             <span style={{ fontSize: '0.75rem', color: 'var(--dim-gray)' }}>{t.member_2_email}</span>
//                           </td>
//                           <td style={{ padding: '15px' }}>
//                             <span style={{ color: 'var(--neon-accent)', fontSize: '0.85rem' }}>📞 {t.member_1_phone}</span><br /><br />
//                             <span style={{ color: 'var(--neon-accent)', fontSize: '0.85rem' }}>📞 {t.member_2_phone}</span>
//                           </td>
//                           <td style={{ padding: '15px' }}>
//                             <span style={{ color: 'var(--neon-accent)' }}>[T]</span> {t.technical_event.join(', ')}<br />
//                             <span style={{ color: 'var(--neon-accent)' }}>[N]</span> {t.non_technical_event.join(', ')}
//                           </td>
//                           <td style={{ padding: '15px' }}>
//                             <ProofLink storageId={t.payment_proof_storage_id} />
//                           </td>
//                           <td style={{ padding: '15px', fontSize: '0.75rem', color: 'var(--dim-gray)' }}>
//                             {new Date(t.created_at).toLocaleDateString()}
//                           </td>
//                         </tr>
//                       ))}
//                   </tbody>
//                 </table>
//               </div>
//             )}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

// ─── Registration Modal ────────────────────────────────────────────────────────

interface RegFormData {
  team_name: string;
  college_name: string;
  is_ramco_team: boolean;
  member_1_name: string;
  member_1_college_id: string;
  member_1_email: string;
  member_1_phone: string;
  member_2_name: string;
  member_2_college_id: string;
  member_2_email: string;
  member_2_phone: string;
  member_3_name: string;
  member_3_college_id: string;
  member_3_email: string;
  member_3_phone: string;
  member_4_name: string;
  member_4_college_id: string;
  member_4_email: string;
  member_4_phone: string;
  technical_event: string[];
  non_technical_event: string[];
  optional_events: string[];
  payment_id: string;
  payment_proof: File | null;
  id_cards: [File | null, File | null, File | null, File | null];
}

interface RegistrationSuccessSummary {
  team_name: string;
  college_name: string;
  technical_event: string[];
  non_technical_event: string[];
  payment_id?: string;
  is_ramco_team: boolean;
  team_member_count: number;
  registration_fee_total: number;
}

const TECHNICAL_EVENT_OPTIONS = ['HACKXPRESS', 'PROJECT EXPO', 'GLITCH HUNTERS'];
const NON_TECHNICAL_EVENT_OPTIONS = ['MYSTIQUE', 'PIXEL BLEND', 'FRAME FLIX', 'FUN FRENZY'];
const RAMCO_COLLEGE_NAME = 'Ramco Institute of Technology';
const LEAD_MEMBER_COUNT = 1; // Member 1 is always present
const MIN_TEAM_MEMBERS = 2;
const MAX_TEAM_MEMBERS = 4;
const REGISTRATION_FEE_PER_MEMBER = 400;

const INITIAL_REG_FORM_DATA: RegFormData = {
  team_name: '', college_name: '', is_ramco_team: false,
  member_1_name: '', member_1_college_id: '', member_1_email: '', member_1_phone: '',
  member_2_name: '', member_2_college_id: '', member_2_email: '', member_2_phone: '',
  member_3_name: '', member_3_college_id: '', member_3_email: '', member_3_phone: '',
  member_4_name: '', member_4_college_id: '', member_4_email: '', member_4_phone: '',
  technical_event: [], non_technical_event: [], optional_events: [], payment_id: '', payment_proof: null,
  id_cards: [null, null, null, null],
};

const toggleOption = (current: string[], value: string) =>
  current.includes(value) ? current.filter((item) => item !== value) : [...current, value];

function RegistrationModal({ onClose }: ModalProps) {
  const [formData, setFormData] = useState<RegFormData>(INITIAL_REG_FORM_DATA);
  const [nonTechnicalLimitMessage, setNonTechnicalLimitMessage] = useState('');

  const [status, setStatus] = useState<{ loading: boolean; message: string; type: string }>({ loading: false, message: '', type: '' });
  const [successSummary, setSuccessSummary] = useState<RegistrationSuccessSummary | null>(null);
  const submitInFlightRef = useRef(false);

  const convex = useConvex();
  const router = useRouter();
  const generateUploadUrl = useMutation(api.registrations.generateUploadUrl);
  const submitRegistration = useMutation(api.registrations.submitRegistration);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const isCheckbox = e.target instanceof HTMLInputElement && e.target.type === 'checkbox';
    const checked = e.target instanceof HTMLInputElement ? e.target.checked : false;

    setFormData((prev) => {
      if (isCheckbox) {
        const next = { ...prev, [name]: checked };
        if (name === 'is_ramco_team' && checked) {
          return {
            ...next,
            college_name: RAMCO_COLLEGE_NAME,
            payment_id: '',
            payment_proof: null,
          };
        }
        return next;
      }
      return { ...prev, [name]: value };
    });
  };

  // Same limits as the server: JPG, PNG or WebP, between 5 KB and 10 MB.
  const getImageFileProblem = (file: File, label: string) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return `${label} must be a JPG, PNG or WebP image.`;
    if (file.size < 5 * 1024) return `${label} is too small to read. Please upload a clear screenshot or photo.`;
    if (file.size > 10 * 1024 * 1024) return `${label} is larger than 10 MB. Please upload a smaller image.`;
    return null;
  };

  // Returns the picked file, or null (and clears the input) when it is not acceptable.
  const takeImageFile = (e: ChangeEvent<HTMLInputElement>, label: string) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return null;
    const problem = getImageFileProblem(file, label);
    if (problem) {
      e.target.value = '';
      setStatus({ loading: false, message: 'ERR: ' + problem, type: 'error' });
      return null;
    }
    setStatus((prev) => (prev.type === 'error' ? { loading: false, message: '', type: '' } : prev));
    return file;
  };

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = takeImageFile(e, 'Payment screenshot');
    setFormData((prev) => ({ ...prev, payment_proof: file }));
  };

  const handleIdCardFile = (memberIndex: number) => (e: ChangeEvent<HTMLInputElement>) => {
    const file = takeImageFile(e, `Member ${memberIndex + 1} ID card`);
    setFormData((prev) => {
      const id_cards: RegFormData['id_cards'] = [...prev.id_cards];
      id_cards[memberIndex] = file;
      return { ...prev, id_cards };
    });
  };

  const member2PreviewProvided = [
    formData.member_2_name,
    formData.member_2_college_id,
    formData.member_2_email,
    formData.member_2_phone,
  ].every((value) => value.trim().length > 0);
  const member3PreviewProvided = [
    formData.member_3_name,
    formData.member_3_college_id,
    formData.member_3_email,
    formData.member_3_phone,
  ].every((value) => value.trim().length > 0);
  const member4PreviewProvided = [
    formData.member_4_name,
    formData.member_4_college_id,
    formData.member_4_email,
    formData.member_4_phone,
  ].every((value) => value.trim().length > 0);
  const previewTeamMemberCount =
    LEAD_MEMBER_COUNT + (member2PreviewProvided ? 1 : 0) + (member3PreviewProvided ? 1 : 0) + (member4PreviewProvided ? 1 : 0);
  const paymentRequired = !formData.is_ramco_team;
  // Fee: members x Rs. 400. One fee per member covers all selected events.
  const effectiveFeePerMember = paymentRequired ? REGISTRATION_FEE_PER_MEMBER : 0;
  const previewTotalPayable = previewTeamMemberCount * effectiveFeePerMember;

  // Everything the team must complete before the submit button is enabled.
  const memberStates = ([1, 2, 3, 4] as const).map((n) => {
    const values = [
      formData[`member_${n}_name`],
      formData[`member_${n}_college_id`],
      formData[`member_${n}_email`],
      formData[`member_${n}_phone`],
    ].map((value) => value.trim());
    const filled = values.filter(Boolean).length;
    return { n, started: filled > 0, complete: filled === values.length };
  });
  const missingRequirements: string[] = [];
  if (!formData.team_name.trim()) missingRequirements.push('Team name');
  if (!formData.is_ramco_team && !formData.college_name.trim()) missingRequirements.push('College name');
  memberStates.forEach(({ n, started, complete }) => {
    const needed = n <= MIN_TEAM_MEMBERS || started;
    if (!needed) return;
    if (!complete) missingRequirements.push(`Member ${n} details`);
    if (!formData.id_cards[n - 1]) missingRequirements.push(`Member ${n} ID card`);
  });
  if (memberStates[3].started && !memberStates[2].started) missingRequirements.push('Member 3 (add before Member 4)');
  if (formData.technical_event.length !== 1) missingRequirements.push('1 Technical Event');
  if (formData.non_technical_event.length > 2) missingRequirements.push('At most 2 Non-Technical Events');
  if (paymentRequired) {
    if (!formData.payment_id.trim()) missingRequirements.push('Transaction ID');
    if (!formData.payment_proof) missingRequirements.push('Payment screenshot');
  }
  const canSubmit = missingRequirements.length === 0;

  const handleSuccessPopupClose = () => {
    setSuccessSummary(null);
    onClose();
    router.refresh();
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitInFlightRef.current) return;
    
    // Validate all required fields
    if (!formData.team_name.trim()) {
      setStatus({ loading: false, message: 'ERR: Team name is required.', type: 'error' });
      return;
    }
    if (!formData.is_ramco_team && !formData.college_name.trim()) {
      setStatus({ loading: false, message: 'ERR: College name is required.', type: 'error' });
      return;
    }
    const normalizedCollegeName = formData.is_ramco_team
      ? RAMCO_COLLEGE_NAME
      : formData.college_name.trim();
    if (!formData.member_1_name.trim()) {
      setStatus({ loading: false, message: 'ERR: Member 1 name is required.', type: 'error' });
      return;
    }
    if (!formData.member_1_college_id.trim()) {
      setStatus({ loading: false, message: 'ERR: Member 1 Register Number is required.', type: 'error' });
      return;
    }
    if (!formData.member_1_email.trim()) {
      setStatus({ loading: false, message: 'ERR: Member 1 email is required.', type: 'error' });
      return;
    }
    if (!formData.member_1_phone.trim()) {
      setStatus({ loading: false, message: 'ERR: Member 1 contact number is required.', type: 'error' });
      return;
    }
    const member2Fields = [
      formData.member_2_name.trim(),
      formData.member_2_college_id.trim(),
      formData.member_2_email.trim(),
      formData.member_2_phone.trim(),
    ];
    const member3Fields = [
      formData.member_3_name.trim(),
      formData.member_3_college_id.trim(),
      formData.member_3_email.trim(),
      formData.member_3_phone.trim(),
    ];
    const member4Fields = [
      formData.member_4_name.trim(),
      formData.member_4_college_id.trim(),
      formData.member_4_email.trim(),
      formData.member_4_phone.trim(),
    ];
    const filledMember2Fields = member2Fields.filter(Boolean).length;
    const filledMember3Fields = member3Fields.filter(Boolean).length;
    const filledMember4Fields = member4Fields.filter(Boolean).length;
    const member2Provided = filledMember2Fields === member2Fields.length;
    const member3Provided = filledMember3Fields === member3Fields.length;
    const member4Provided = filledMember4Fields === member4Fields.length;

    if (filledMember2Fields > 0 && !member2Provided) {
      setStatus({ loading: false, message: 'ERR: Member 2 details are incomplete.', type: 'error' });
      return;
    }
    if (filledMember3Fields > 0 && !member3Provided) {
      setStatus({ loading: false, message: 'ERR: Member 3 details are incomplete.', type: 'error' });
      return;
    }
    if (filledMember4Fields > 0 && !member4Provided) {
      setStatus({ loading: false, message: 'ERR: Member 4 details are incomplete.', type: 'error' });
      return;
    }
    if (member3Provided && !member2Provided) {
      setStatus({ loading: false, message: 'ERR: Add Member 2 before Member 3.', type: 'error' });
      return;
    }
    if (member4Provided && !member3Provided) {
      setStatus({ loading: false, message: 'ERR: Add Member 3 before Member 4.', type: 'error' });
      return;
    }
    const teamMemberCount = LEAD_MEMBER_COUNT + (member2Provided ? 1 : 0) + (member3Provided ? 1 : 0) + (member4Provided ? 1 : 0);
    if (teamMemberCount < MIN_TEAM_MEMBERS || teamMemberCount > MAX_TEAM_MEMBERS) {
      setStatus({ loading: false, message: 'ERR: Team size must be between 2 and 4 members.', type: 'error' });
      return;
    }
    const membersProvided = [true, member2Provided, member3Provided, member4Provided];
    const missingIdCardIndex = membersProvided.findIndex((provided, index) => provided && !formData.id_cards[index]);
    if (missingIdCardIndex !== -1) {
      setStatus({ loading: false, message: `ERR: Upload the ID card for Member ${missingIdCardIndex + 1}.`, type: 'error' });
      return;
    }
    if (formData.technical_event.length !== 1) {
      setStatus({ loading: false, message: 'ERR: Select exactly 1 Technical Event.', type: 'error' });
      return;
    }
    if (formData.non_technical_event.length > 2) {
      setStatus({ loading: false, message: 'ERR: You can select a maximum of 2 non-technical events.', type: 'error' });
      return;
    }
    if (paymentRequired) {
      if (!formData.payment_id.trim()) {
        setStatus({ loading: false, message: 'ERR: Transaction ID is required.', type: 'error' });
        return;
      }
      if (!formData.payment_proof) {
        setStatus({ loading: false, message: 'ERR: Upload payment proof.', type: 'error' });
        return;
      }
    }

    submitInFlightRef.current = true;
    setStatus({ loading: true, message: 'VALIDATING SUBMISSION...', type: 'loading' });

    try {
      const isTeamNameAvailable = await convex.query(api.registrations.isTeamNameAvailable, {
        team_name: formData.team_name,
      });
      if (!isTeamNameAvailable) {
        throw new Error(FRIENDLY_DUPLICATE_TEAM_MESSAGE);
      }

      // Upload one file to Convex storage and return its storage id.
      const uploadFile = async (file: File, label: string): Promise<Id<'_storage'>> => {
        let postUrl: string;
        try {
          postUrl = await generateUploadUrl();
        } catch (err) {
          console.error('[DEBUG] generateUploadUrl error:', err);
          throw new Error(`Failed to get upload URL: ${err instanceof Error ? err.message : String(err)}`);
        }
        let uploadResult: Response;
        try {
          uploadResult = await fetch(postUrl, {
            method: 'POST',
            headers: { 'Content-Type': file.type || 'application/octet-stream' },
            body: file,
          });
        } catch (err) {
          console.error('[DEBUG] fetch error:', err);
          throw new Error(`${label} upload network error: ${err instanceof Error ? err.message : String(err)}`);
        }
        if (!uploadResult.ok) {
          const text = await uploadResult.text().catch(() => uploadResult.statusText);
          throw new Error(`${label} upload failed (${uploadResult.status}): ${text}`);
        }
        const uploadJson = await uploadResult.json() as { storageId?: Id<'_storage'> };
        if (!uploadJson.storageId) {
          throw new Error(`${label} upload succeeded but no storageId was returned.`);
        }
        return uploadJson.storageId;
      };

      const uploads: Array<{ file: File; label: string; memberIndex?: number }> = [];
      membersProvided.forEach((provided, index) => {
        const file = formData.id_cards[index];
        if (provided && file) uploads.push({ file, label: `Member ${index + 1} ID card`, memberIndex: index });
      });
      if (paymentRequired && formData.payment_proof) {
        uploads.push({ file: formData.payment_proof, label: 'Payment proof' });
      }

      let storageId: Id<'_storage'> | undefined;
      const idCardStorageIds: Array<Id<'_storage'> | undefined> = [undefined, undefined, undefined, undefined];
      for (let i = 0; i < uploads.length; i += 1) {
        const upload = uploads[i];
        setStatus({ loading: true, message: `UPLOADING FILE ${i + 1}/${uploads.length}: ${upload.label.toUpperCase()}...`, type: 'loading' });
        const uploadedId = await uploadFile(upload.file, upload.label);
        if (upload.memberIndex === undefined) storageId = uploadedId;
        else idCardStorageIds[upload.memberIndex] = uploadedId;
      }
      setStatus({ loading: true, message: 'SAVING REGISTRATION...', type: 'loading' });

      // Step 3: save to DB
      await submitRegistration({
        team_name: formData.team_name,
        college_name: normalizedCollegeName,
        member_1_name: formData.member_1_name,
        member_1_college_id: formData.member_1_college_id,
        member_1_email: formData.member_1_email,
        member_1_phone: formData.member_1_phone,
        member_2_name: member2Provided ? formData.member_2_name : undefined,
        member_2_college_id: member2Provided ? formData.member_2_college_id : undefined,
        member_2_email: member2Provided ? formData.member_2_email : undefined,
        member_2_phone: member2Provided ? formData.member_2_phone : undefined,
        member_3_name: member3Provided ? formData.member_3_name : undefined,
        member_3_college_id: member3Provided ? formData.member_3_college_id : undefined,
        member_3_email: member3Provided ? formData.member_3_email : undefined,
        member_3_phone: member3Provided ? formData.member_3_phone : undefined,
        member_4_name: member4Provided ? formData.member_4_name : undefined,
        member_4_college_id: member4Provided ? formData.member_4_college_id : undefined,
        member_4_email: member4Provided ? formData.member_4_email : undefined,
        member_4_phone: member4Provided ? formData.member_4_phone : undefined,
        technical_event: formData.technical_event,
        non_technical_event: formData.non_technical_event,
        optional_events: formData.optional_events,
        is_ramco_team: formData.is_ramco_team,
        payment_proof_storage_id: storageId,
        transaction_hash_id: paymentRequired ? formData.payment_id.trim() : undefined,
        member_1_id_card_storage_id: idCardStorageIds[0],
        member_2_id_card_storage_id: idCardStorageIds[1],
        member_3_id_card_storage_id: idCardStorageIds[2],
        member_4_id_card_storage_id: idCardStorageIds[3],
      });

      setSuccessSummary({
        team_name: formData.team_name,
        college_name: normalizedCollegeName,
        technical_event: formData.technical_event,
        non_technical_event: formData.non_technical_event,
        payment_id: paymentRequired ? formData.payment_id.trim() : undefined,
        is_ramco_team: formData.is_ramco_team,
        team_member_count: teamMemberCount,
        registration_fee_total: previewTotalPayable,
      });
      setFormData(INITIAL_REG_FORM_DATA);
      setStatus({ loading: false, message: '', type: '' });
    } catch (err: unknown) {
      const msg = getFriendlyRegistrationError(err);
      console.error('[DEBUG] Submit failed:', err);
      setStatus({ loading: false, message: msg === FRIENDLY_DUPLICATE_TEAM_MESSAGE ? msg : 'ERR: ' + msg, type: 'error' });
    } finally {
      submitInFlightRef.current = false;
    }
  };

  return (
    <>
      <div className="modal-overlay">
        <div className="modal-content">
          <div className="modal-head">
            <button className="close-btn" onClick={onClose} aria-label="Close">&larr;</button>
            <h2 className="modal-title">Register your team</h2>
          </div>

          <form onSubmit={submit}>
            <div className="form-section">
              <div className="form-display-heading">Team</div>
              <p className="helper-copy">Teams have 2 to 4 members. Members 1 and 2 are required; members 3 and 4 are optional.</p>
              <p className="helper-copy">Every member must upload a photo of their student ID card.</p>
              <div className="form-grid">
                <div className="form-group">
                  <label>Team name *</label>
                  <input type="text" className="form-control" name="team_name" placeholder="Team Alpha" value={formData.team_name} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>College name *</label>
                  <input
                    type="text"
                    className="form-control"
                    name="college_name"
                    placeholder="Institute Name"
                    value={formData.is_ramco_team ? RAMCO_COLLEGE_NAME : formData.college_name}
                    onChange={handleChange}
                    required
                    readOnly={formData.is_ramco_team}
                  />
                </div>
              </div>
              <div className="ramco-toggle-wrap">
                <label className={`selection-option tech ramco-toggle-label ${formData.is_ramco_team ? 'is-selected' : ''}`}>
                  <input
                    type="checkbox"
                    name="is_ramco_team"
                    checked={formData.is_ramco_team}
                    onChange={handleChange}
                    className="selection-checkbox tech"
                  />
                  <span className="selection-option-text">Our team is from Ramco Institute of Technology (fee waived)</span>
                </label>
                <p className="ramco-toggle-help">
                  Tick this to skip payment details.
                </p>
              </div>
            </div>

            <div className="form-section">
              <div className="form-display-heading">Member 1 (team lead)</div>
              <div className="form-grid">
                <div className="form-group"><label>Full name *</label><input type="text" className="form-control" name="member_1_name" placeholder="John Doe" value={formData.member_1_name} onChange={handleChange} required /></div>
                <div className="form-group"><label>Register Number *</label><input type="text" className="form-control" name="member_1_college_id" placeholder="Register Number" value={formData.member_1_college_id} onChange={handleChange} required /></div>
                <div className="form-group"><label>Email *</label><input type="email" className="form-control" name="member_1_email" placeholder="lead@college.edu" value={formData.member_1_email} onChange={handleChange} required /></div>
                <div className="form-group"><label>Phone *</label><input type="tel" className="form-control" name="member_1_phone" placeholder="+91 XXXX..." value={formData.member_1_phone} onChange={handleChange} required /></div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}><label>Student ID card photo *</label><input type="file" className="form-control" name="member_1_id_card" accept="image/jpeg,image/png,image/webp" onChange={handleIdCardFile(0)} required /></div>
              </div>
            </div>

            <div className="form-section">
              <div className="form-display-heading">Member 2</div>
              <p className="helper-copy">All fields are required.</p>
              <div className="form-grid">
                <div className="form-group"><label>Full name *</label><input type="text" className="form-control" name="member_2_name" placeholder="Jane Doe" value={formData.member_2_name} onChange={handleChange} required /></div>
                <div className="form-group"><label>Register Number *</label><input type="text" className="form-control" name="member_2_college_id" placeholder="Register Number" value={formData.member_2_college_id} onChange={handleChange} required /></div>
                <div className="form-group"><label>Email *</label><input type="email" className="form-control" name="member_2_email" placeholder="member2@college.edu" value={formData.member_2_email} onChange={handleChange} required /></div>
                <div className="form-group"><label>Phone *</label><input type="tel" className="form-control" name="member_2_phone" placeholder="+91 XXXX..." value={formData.member_2_phone} onChange={handleChange} required /></div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}><label>Student ID card photo *</label><input type="file" className="form-control" name="member_2_id_card" accept="image/jpeg,image/png,image/webp" onChange={handleIdCardFile(1)} required /></div>
              </div>
            </div>

            <div className="form-section">
              <div className="form-display-heading">Member 3 (optional)</div>
              <p className="helper-copy">Once you start member 3, all of their fields are required. Complete member 2 first.</p>
              <div className="form-grid">
                <div className="form-group"><label>Full name</label><input type="text" className="form-control" name="member_3_name" placeholder="Full name" value={formData.member_3_name} onChange={handleChange} /></div>
                <div className="form-group"><label>Register Number</label><input type="text" className="form-control" name="member_3_college_id" placeholder="Register Number" value={formData.member_3_college_id} onChange={handleChange} /></div>
                <div className="form-group"><label>Email</label><input type="email" className="form-control" name="member_3_email" placeholder="member3@college.edu" value={formData.member_3_email} onChange={handleChange} /></div>
                <div className="form-group"><label>Phone</label><input type="tel" className="form-control" name="member_3_phone" placeholder="+91 XXXX..." value={formData.member_3_phone} onChange={handleChange} /></div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}><label>Student ID card photo (required if member is added)</label><input type="file" className="form-control" name="member_3_id_card" accept="image/jpeg,image/png,image/webp" onChange={handleIdCardFile(2)} required={memberStates[2].started} /></div>
              </div>
            </div>

            <div className="form-section">
              <div className="form-display-heading">Member 4 (optional)</div>
              <p className="helper-copy">Complete member 3 before adding member 4.</p>
              <div className="form-grid">
                <div className="form-group"><label>Full name</label><input type="text" className="form-control" name="member_4_name" placeholder="Full name" value={formData.member_4_name} onChange={handleChange} /></div>
                <div className="form-group"><label>Register Number</label><input type="text" className="form-control" name="member_4_college_id" placeholder="Register Number" value={formData.member_4_college_id} onChange={handleChange} /></div>
                <div className="form-group"><label>Email</label><input type="email" className="form-control" name="member_4_email" placeholder="member4@college.edu" value={formData.member_4_email} onChange={handleChange} /></div>
                <div className="form-group"><label>Phone</label><input type="tel" className="form-control" name="member_4_phone" placeholder="+91 XXXX..." value={formData.member_4_phone} onChange={handleChange} /></div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}><label>Student ID card photo (required if member is added)</label><input type="file" className="form-control" name="member_4_id_card" accept="image/jpeg,image/png,image/webp" onChange={handleIdCardFile(3)} required={memberStates[3].started} /></div>
              </div>
            </div>

            <div className="form-section">
              <div className="form-display-heading">Events</div>
              <p className="helper-copy">Select exactly 1 technical event and 0 to 2 non-technical events.</p>
              <p className="helper-copy">The fee is Rs. 400 per member and covers all selected events. Cash prizes are provided only for technical events.</p>

              {/* Technical Events — choose exactly 1 */}
              <label className="selection-group-label tech">Technical events (choose 1)</label>
              <div className="selection-grid">
                {TECHNICAL_EVENT_OPTIONS.map((ev) => {
                  const checked = formData.technical_event.includes(ev);
                  return (
                    <label key={ev} className={`selection-option tech ${checked ? 'is-selected' : ''}`}>
                      <input
                        type="checkbox"
                        name="technical_event"
                        checked={checked}
                        onChange={() =>
                          setFormData((prev) => ({
                            ...prev,
                            technical_event: prev.technical_event.includes(ev) ? [] : [ev],
                          }))
                        }
                        className="selection-checkbox tech"
                      />
                      <span className="selection-option-text">{getEventDisplayName(ev)}</span>
                    </label>
                  );
                })}
              </div>

              {/* Non-Technical Events — choose up to 2 */}
              <label className="selection-group-label non-tech">Non-technical events (choose up to 2)</label>
              <div className="selection-grid">
                {NON_TECHNICAL_EVENT_OPTIONS.map((ev) => {
                  const checked = formData.non_technical_event.includes(ev);
                  return (
                    <label key={ev} className={`selection-option non-tech ${checked ? 'is-selected' : ''}`}>
                      <input
                        type="checkbox"
                        name="non_technical_event"
                        checked={checked}
                        onChange={() => {
                          if (checked) {
                            setFormData((prev) => ({ ...prev, non_technical_event: toggleOption(prev.non_technical_event, ev) }));
                            setNonTechnicalLimitMessage('');
                            return;
                          }
                          if (formData.non_technical_event.length >= 2) {
                            setNonTechnicalLimitMessage('You can select a maximum of 2 non-technical events.');
                            return;
                          }
                          setFormData((prev) => ({ ...prev, non_technical_event: toggleOption(prev.non_technical_event, ev) }));
                          setNonTechnicalLimitMessage('');
                        }}
                        className="selection-checkbox non-tech"
                      />
                      <span className="selection-option-text">{getEventDisplayName(ev)}</span>
                    </label>
                  );
                })}
              </div>
              {nonTechnicalLimitMessage && <p className="helper-copy" role="alert">{nonTechnicalLimitMessage}</p>}
            </div>

            {formData.is_ramco_team ? null : (
              <div className="form-section">
                <div className="form-display-heading">Payment</div>
                <div className="payment-panel">
                  <div className="payment-panel-copy">
                    <p className="payment-fee">Entry fee: Rs. {REGISTRATION_FEE_PER_MEMBER} per member</p>
                    <div className="payment-total-box">
                      <span className="payment-total-label">Total payable</span>
                      <span className="payment-total-amount">Rs. {previewTotalPayable.toLocaleString('en-IN')}</span>
                      <span className="payment-total-breakdown">
                        {previewTeamMemberCount} member(s) × Rs. {REGISTRATION_FEE_PER_MEMBER}
                      </span>
                    </div>
                    <p className="payment-note">
                      Standard team registration supports 2 to 4 members. <br />
                      Total payable range: Rs. 800 to Rs. 1600 per team. <br />
                      The fee covers all selected events, technical and non-technical. <br />
                      Cash prizes are provided only for Technical Events. <br />
                      Lunch included. <br />
                      Pay from single account for the entire team.
                    </p>
                  </div>
                  <figure className="payment-qr">
                    <Image src="/payment-qr.png" alt="UPI QR code to pay RIT OTHER FEES" width={196} height={196} unoptimized />
                    <figcaption>Scan with any UPI app<br /><span>UPI ID: ritotherfees700@fbl</span></figcaption>
                  </figure>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label>Transaction ID *</label>
                    <input type="text" className="form-control" name="payment_id" placeholder="UTR / Ref No." value={formData.payment_id} onChange={handleChange} required={paymentRequired} />
                  </div>
                  <div className="form-group">
                    <label>Payment screenshot *</label>
                    <input type="file" className="form-control" onChange={handleFile} accept="image/jpeg,image/png,image/webp" required={paymentRequired} />
                  </div>
                </div>
              </div>
            )}

            {status.message && status.type !== 'success' && (
              <div className={`status-message ${status.type}`}>
                {status.message}
              </div>
            )}

            <button type="submit" className="btn-neon submit-btn" disabled={status.loading || !canSubmit}>
              {status.loading ? 'Submitting…' : 'Submit registration'}
            </button>
            {!canSubmit && !status.loading && (
              <p className="helper-copy" style={{ marginTop: '12px' }}>
                {`To submit, complete: ${missingRequirements.join(', ')}.`}
              </p>
            )}
          </form>
        </div>
      </div>

      {successSummary && (
        <div className="success-popup-overlay" onClick={handleSuccessPopupClose}>
          <div className="success-popup-card" onClick={(e) => e.stopPropagation()}>
            <div className="confetti" aria-hidden="true">
              {Array.from({ length: 18 }, (_, i) => <span key={i} style={{ '--i': i } as React.CSSProperties} />)}
            </div>
            <button className="success-popup-close" onClick={handleSuccessPopupClose}>
              Close
            </button>
            <div className="success-popup-copy">
              <p className="success-popup-tag">Registration complete</p>
              <h3 className="success-popup-title">Your team is registered</h3>
              <p className="success-popup-subtitle">
                Your registration has been saved. Keep your team name handy to check your status later.
              </p>
            </div>
            <div className="success-popup-grid">
              <div className="success-popup-item">
                <span>Team</span>
                <strong>{successSummary.team_name}</strong>
              </div>
              <div className="success-popup-item">
                <span>College</span>
                <strong>{successSummary.college_name}</strong>
              </div>
              <div className="success-popup-item">
                <span>Technical</span>
                <strong>{successSummary.technical_event.map(getEventDisplayName).join(', ')}</strong>
              </div>
              <div className="success-popup-item">
                <span>Non-Technical</span>
                <strong>{successSummary.non_technical_event.map(getEventDisplayName).join(', ')}</strong>
              </div>
              {successSummary.payment_id && (
                <div className="success-popup-item success-popup-item-wide">
                  <span>Transaction ID</span>
                  <strong>{successSummary.payment_id}</strong>
                </div>
              )}
              <div className="success-popup-item success-popup-item-wide">
                <span>Total Fee</span>
                <strong>
                  {successSummary.is_ramco_team
                    ? `WAIVED (Rs. 0) - ${successSummary.team_member_count} members`
                    : successSummary.registration_fee_total === 0
                      ? `NO PAYMENT REQUIRED (Rs. 0) - ${successSummary.team_member_count} members`
                      : `Rs. ${successSummary.registration_fee_total} (${successSummary.team_member_count} members)`}
                </strong>
              </div>
            </div>
            <button className="btn-neon success-popup-btn" onClick={handleSuccessPopupClose}>
              Close and refresh
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// ─── Status Check Modal ────────────────────────────────────────────────────────

function StatusCheckModal({ onClose }: ModalProps) {
  const [teamName, setTeamName] = useState<string>('');
  const [submitted, setSubmitted] = useState<string>('');

  const result = useQuery(
    api.registrations.getRegistrationByTeamName,
    submitted ? { team_name: submitted } : 'skip'
  );

  const checkStatus = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(teamName);
  };

  const registeredMembers =
    result && result !== null
      ? [
          { label: 'MEMBER 1', name: result.member_1_name, email: result.member_1_email },
          ...(result.member_2_name
            ? [{ label: 'MEMBER 2', name: result.member_2_name, email: result.member_2_email || '-' }]
            : []),
          ...(result.member_3_name
            ? [{ label: 'MEMBER 3', name: result.member_3_name, email: result.member_3_email || '-' }]
            : []),
          ...(result.member_4_name
            ? [{ label: 'MEMBER 4', name: result.member_4_name, email: result.member_4_email || '-' }]
            : []),
        ]
      : [];
  const paymentStatus =
    result && result !== null
      ? result.is_ramco_team
        ? result.payment_verified === true
          ? { label: 'VERIFIED', tone: 'verified' as const }
          : result.payment_verified === false
            ? { label: 'REJECTED', tone: 'rejected' as const }
            : { label: 'PENDING', tone: 'pending' as const }
        : result.payment_verified === true
          ? { label: 'VERIFIED', tone: 'verified' as const }
        : result.payment_verified === false
          ? { label: 'REJECTED', tone: 'rejected' as const }
          : { label: 'PENDING', tone: 'pending' as const }
      : null;
  const isOnSpotRegistration =
    result !== null && result !== undefined
      ? (result as { on_spot?: boolean }).on_spot === true
      : false;
  const resultFeePerMember =
    result !== null && result !== undefined
      ? (result as { fee_per_member?: number }).fee_per_member
      : undefined;
  const resultRegistrationFeeTotal =
    result !== null && result !== undefined
      ? (result as { registration_fee_total?: number }).registration_fee_total
      : undefined;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-head">
          <button className="close-btn" onClick={onClose} aria-label="Close">&larr;</button>
          <h2 className="modal-title">Check registration status</h2>
        </div>

        <div className="form-section">
          {!submitted ? (
            <form onSubmit={checkStatus}>
              <p className="helper-copy">Enter the exact team name used during registration.</p>
              <div className="form-group">
                <label htmlFor="status-team-name">Team name *</label>
                <input
                  id="status-team-name"
                  type="text"
                  className="form-control"
                  placeholder="Team Alpha"
                  value={teamName}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setTeamName(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn-neon" style={{ width: '100%', marginTop: '20px' }}>
                Check status
              </button>
            </form>
          ) : result === undefined ? (
            <p className="status-message loading">Looking up your registration…</p>
          ) : result === null ? (
            <div>
              <p className="status-message error">No registration found for &ldquo;{submitted}&rdquo;. Check the spelling and try again.</p>
              <button className="btn-outline" onClick={() => setSubmitted('')} style={{ width: '100%' }}>
                Search again
              </button>
            </div>
          ) : (
            <div>
              <dl className="status-result-card">
                <div className="status-row"><dt>Team</dt><dd>{result.team_name}</dd></div>
                <div className="status-row"><dt>College</dt><dd>{result.college_name}</dd></div>
                <div className="status-row"><dt>Payment status</dt><dd><span className={`status-chip ${paymentStatus?.tone ?? 'pending'}`}>{paymentStatus?.label ?? 'PENDING'}</span></dd></div>
                <div className="status-row"><dt>Registration</dt><dd>{isOnSpotRegistration ? 'On-spot' : 'Online'}</dd></div>
                <div className="status-row">
                  <dt>Members ({registeredMembers.length})</dt>
                  <dd>
                    {registeredMembers.map((member) => (
                      <p key={member.label}>{member.name}<small>{member.email}</small></p>
                    ))}
                  </dd>
                </div>
                <div className="status-row">
                  <dt>Events</dt>
                  <dd>
                    <p>Technical: {(result.technical_event ?? []).map(getEventDisplayName).join(', ')}</p>
                    <p>Non-technical: {(result.non_technical_event ?? []).map(getEventDisplayName).join(', ')}</p>
                  </dd>
                </div>
                <div className="status-row">
                  <dt>Fee</dt>
                  <dd>
                    {typeof resultRegistrationFeeTotal === 'number' ? `Rs. ${resultRegistrationFeeTotal}` : 'Pending'}
                    <small>{typeof resultFeePerMember === 'number' ? `Rs. ${resultFeePerMember}` : `Rs. ${isOnSpotRegistration ? ON_SPOT_REGISTRATION_FEE_PER_MEMBER : 0}`} per member</small>
                  </dd>
                </div>
              </dl>
              <button className="btn-outline" onClick={() => setSubmitted('')} style={{ marginTop: '20px', width: '100%' }}>
                Check another team
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

