'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

const TICKER = [
  'January 29, 2027',
  'ID card mandatory',
  'Discipline required',
  '₹8,000 prizes for each technical event',
  '7 events',
  'Shri PRR Hall, Third Floor',
];

// Blocks that fade up once as they scroll into view; event pages tag theirs with .nx-reveal.
const REVEAL = '.facts-strip, .guide-item, .step, .event-card, .faq-item, .prize-events li, .nx-leadership > div, .nx-footer-grid > div, .closing-inner, .nx-reveal';

const LINKS = [
  { href: '/#guidelines', label: 'Guidelines' },
  { href: '/#how-to-register', label: 'How to register' },
  { href: '/#events', label: 'Events' },
  { href: '/#faq', label: 'FAQ' },
  { href: '/#contact', label: 'Contact' },
];

/** Site header. On the home page pass onRegister to open the form in place; elsewhere it links home with ?register=1. */
export default function SiteNav({ onRegister }: { onRegister?: () => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');

  // Marks the nav link of the section being read (home page only; other pages have none of these ids).
  useEffect(() => {
    const sections = LINKS.map((link) => document.getElementById(link.href.split('#')[1])).filter((el): el is HTMLElement => !!el);
    if (!sections.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let current = atBottom ? sections[sections.length - 1].id : '';
      // Measured from the header's bottom, so an open mobile menu (which pushes the page down) does not shift it.
      const line = (document.querySelector('.nx-nav')?.getBoundingClientRect().bottom ?? 0) + window.innerHeight * 0.25;
      if (!atBottom) for (const section of sections) if (section.getBoundingClientRect().top <= line) current = section.id;
      setActive(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  const current = (href: string) => (href.endsWith(`#${active}`) && active ? 'location' : undefined);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    // Only blocks starting below the first screen are hidden, so nothing visible on load ever blinks.
    const hidden = new Set(
      [...document.querySelectorAll<HTMLElement>(REVEAL)].filter((el) => el.getBoundingClientRect().top > window.innerHeight)
    );
    const observer = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.style.animationDelay = `${Math.min(order++, 5) * 70}ms`;
          el.dataset.reveal = 'shown';
          hidden.delete(el);
          observer.unobserve(el);
        }
      },
      { rootMargin: '0px 0px -6% 0px' }
    );
    // A jump (End key, a far link) can skip blocks without them ever intersecting: show those at once.
    const onScroll = () => {
      for (const el of hidden) {
        if (el.getBoundingClientRect().bottom > 0) continue;
        el.removeAttribute('data-reveal');
        hidden.delete(el);
        observer.unobserve(el);
      }
      if (!hidden.size) window.removeEventListener('scroll', onScroll);
    };
    hidden.forEach((el) => {
      el.dataset.reveal = 'hidden';
      observer.observe(el);
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const registerButton = (extraClass: string) =>
    onRegister ? (
      <button className={`btn-neon nx-nav-cta ${extraClass}`} onClick={() => { setOpen(false); onRegister(); }}>
        Register
      </button>
    ) : (
      <Link href="/?register=1" className={`btn-neon nx-nav-cta ${extraClass}`}>
        Register
      </Link>
    );

  return (
    <>
    <div className="nx-ticker" role="marquee" aria-label="Event announcements">
      <div className="nx-ticker-track">
        {[0, 1].map((copy) => (
          <span key={copy} className="nx-ticker-group" aria-hidden={copy === 1}>
            {TICKER.map((item) => (
              <span key={item} className="nx-ticker-item">{item}</span>
            ))}
          </span>
        ))}
      </div>
    </div>
    <header className="nx-nav">
      <div className="nx-nav-inner">
        <Link href="/" className="nx-brand">
          <Image src="/nexgen-ai-logo.webp" alt="" width={44} height={44} className="nx-brand-logo" priority unoptimized />
          <Image src="/Collegelogo.png" alt="Ramco Institute of Technology logo" width={34} height={40} className="nx-brand-crest" />
          <span>
            <strong>NEXGEN AI 2K27</strong>
            <small>Ramco Institute of Technology</small>
          </span>
        </Link>
        <nav className="nx-nav-links" aria-label="Sections">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} aria-current={current(link.href)}>{link.label}</a>
          ))}
        </nav>
        {registerButton('is-desktop')}
        <button
          className="nx-menu-btn"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="nx-menu-panel"
          onClick={() => setOpen((value) => !value)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>
      <div className="nx-progress" aria-hidden="true" />
      <nav id="nx-menu-panel" className={`nx-menu-panel ${open ? 'is-open' : ''}`} aria-label="Menu">
        {LINKS.map((link) => (
          <a key={link.href} href={link.href} aria-current={current(link.href)} onClick={() => setOpen(false)}>{link.label}</a>
        ))}
        {registerButton('')}
      </nav>
    </header>
    </>
  );
}
