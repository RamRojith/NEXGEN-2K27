'use client';

import React, { useRef, useState, useEffect, ChangeEvent, FormEvent } from 'react';
import { useMutation, useQuery, useConvex } from 'convex/react';
import { ConvexError } from 'convex/values';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import MatrixRain from './NeuralNetworkBackground';
import GlitchIntro from './GlitchIntro';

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

export default function App() {
  const [showRegistration, setShowRegistration] = useState<boolean>(false);
  const [showStatusCheck, setShowStatusCheck] = useState<boolean>(false);
  const [showRegistrationClosedNotice, setShowRegistrationClosedNotice] = useState<boolean>(false);
  const isBright = false;
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [activeCategory, setActiveCategory] = useState<'technical' | 'non-technical'>('technical');
  const [matrixOpacity, setMatrixOpacity] = useState(0);
  const campusPlusCode = 'FGJ7+VP Rajapalayam, Tamil Nadu, India';
  const campusMapQuery = `Ramco Institute of Technology AI&DS ${campusPlusCode}`;
  const campusMapEmbed = `https://www.google.com/maps?q=${encodeURIComponent(campusMapQuery)}&z=16&output=embed`;
  const campusMapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(campusMapQuery)}`;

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
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = targetDate - now;
      if (distance < 0) { clearInterval(interval); return; }
      setTimeLeft({
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((distance % (1000 * 60)) / 1000),
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const updateMatrixVisibility = () => {
      const introStart = window.innerHeight * 0.9;
      const introFadeDistance = window.innerHeight * 0.35;
      const progress = Math.min(Math.max((window.scrollY - introStart) / Math.max(introFadeDistance, 1), 0), 1);
      setMatrixOpacity(progress * (isBright ? 0.35 : 0.85));
    };

    updateMatrixVisibility();
    window.addEventListener('scroll', updateMatrixVisibility, { passive: true });
    window.addEventListener('resize', updateMatrixVisibility);
    return () => {
      window.removeEventListener('scroll', updateMatrixVisibility);
      window.removeEventListener('resize', updateMatrixVisibility);
    };
  }, [isBright]);

  return (
    <div className={`app-container ${isBright ? 'theme-bright' : 'theme-dark'}`}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&family=JetBrains+Mono:wght@400;700&display=swap');

        .theme-dark {
          color-scheme: dark;
          --bg-color: #040b1f;
          --bg-darker: #020616;
          --card-bg: #0b1638;
          --primary-accent: #06267c;
          --neon-accent: #74e7ff;
          --secondary-accent: #00e5ff;
          --accent-rgb: 116, 231, 255;
          --secondary-rgb: 0, 229, 255;
          --neon-glow: rgba(116, 231, 255, 0.42);
          --dim-gray: #94a3b8;
          --text-main: #ffffff;
          --border-neon: rgba(116, 231, 255, 0.24);
          --modal-bg: rgba(2, 2, 8, 0.95);
          --input-bg: #0d0d2b;
        }

        .theme-bright {
          color-scheme: light;
          --bg-color: #f8fafc;
          --bg-darker: #f1f5f9;
          --card-bg: #ffffff;
          --primary-accent: #06267c;
          --neon-accent: #0f6fff;
          --secondary-accent: #00bfff;
          --accent-rgb: 15, 111, 255;
          --secondary-rgb: 0, 191, 255;
          --neon-glow: rgba(0, 191, 255, 0.24);
          --dim-gray: #64748b;
          --text-main: #0f172a;
          --border-neon: rgba(15, 111, 255, 0.18);
          --modal-bg: rgba(255, 255, 255, 0.95);
          --input-bg: #ffffff;
        }

        * { box-sizing: border-box; margin: 0; padding: 0; scrollbar-width: thin; scrollbar-color: var(--neon-accent) var(--bg-color); }

        .app-container {
          background-color: transparent;
          color: var(--text-main);
          min-height: 100vh;
          transition: color 0.4s ease;
        }

        body { font-family: 'Inter', sans-serif; overflow-x: hidden; background-color: #020817; }

        .font-mono { font-family: 'JetBrains Mono', monospace; }

        .neon-ticker-wrapper {
          background: linear-gradient(90deg, var(--primary-accent), var(--secondary-accent)); color: #f8fbff; overflow: hidden; padding: 6px 0;
          position: fixed; top: 0; width: 100%; z-index: 100;
          border-bottom: 2px solid var(--text-main); box-shadow: 0 0 15px var(--neon-glow);
        }
        .theme-dark .neon-ticker-wrapper { border-bottom: none; }
        .neon-ticker {
          display: flex; white-space: nowrap; animation: tickerScroll 30s linear infinite;
          font-size: 0.9rem; font-weight: 800; text-transform: uppercase;
        }
        @keyframes tickerScroll { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        .container { max-width: 1200px; margin: 0 auto; padding: 0 20px; position: relative; z-index: 10; }
        main { margin-top: 50px; }

        .status-header {
          display: flex; justify-content: space-between; align-items: center;
          padding: 20px 0; color: var(--neon-accent); font-size: 0.85rem;
          border-bottom: 1px solid var(--border-neon); margin-bottom: 60px;
        }

        .theme-toggle-btn {
          background: var(--card-bg); border: 1px solid var(--neon-accent);
          color: var(--neon-accent); padding: 8px 18px; cursor: pointer;
          font-family: inherit; font-weight: bold; transition: 0.3s; border-radius: 8px;
        }
        .theme-toggle-btn:hover { background: var(--neon-accent); color: #fff; box-shadow: 0 0 15px var(--neon-glow); }

        .hero { text-align: center; padding: 80px 0; position: relative; }
        .hero-tagline { color: var(--neon-accent); font-size: 2.5rem; margin-bottom: 15px; font-weight: 800; letter-spacing: 2px; }
        .hero-title {
          font-size: clamp(3.5rem, 10vw, 7rem); font-weight: 900; line-height: 1.1;
          letter-spacing: -2px; margin-bottom: 15px; color: var(--text-main);
          text-shadow: 0 0 30px var(--neon-glow);
        }
        .hero-subtitle { color: var(--dim-gray); font-size: 1.2rem; text-transform: uppercase; letter-spacing: 0.3em; font-weight: 700; }
        
        .organization { margin-top: 30px; font-size: 1.1rem; color: var(--text-main); line-height: 1.6; opacity: 0.8; }
        .organization strong { color: var(--neon-accent); }

        .terminal-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin: 60px auto; max-width: 700px; }
        .terminal-card {
          background: var(--card-bg); border: 1px solid var(--border-neon);
          padding: 25px 10px; text-align: center; border-radius: 12px;
          position: relative; overflow: hidden; box-shadow: 0 10px 20px rgba(0,0,0,0.2);
        }
        .terminal-num { font-size: 3rem; font-weight: 800; display: block; color: var(--text-main); }
        .terminal-label { color: var(--neon-accent); font-size: 0.8rem; text-transform: uppercase; margin-top: 8px; display: block; font-weight: 800; }

        .cta-container { text-align: center; margin-bottom: 100px; display: flex; justify-content: center; gap: 25px; flex-wrap: wrap; }
        .btn-neon {
          background: linear-gradient(135deg, var(--primary-accent), var(--secondary-accent)); color: #fff; border: none;
          padding: 18px 45px; font-size: 1.1rem; font-weight: 800; cursor: pointer;
          transition: 0.3s; border-radius: 12px; box-shadow: 0 10px 20px var(--border-neon);
        }
        .theme-dark .btn-neon { color: #fff; }
        .btn-neon:hover { transform: translateY(-3px); box-shadow: 0 15px 30px var(--neon-glow); }
        .btn-neon:disabled { opacity: 0.45; cursor: not-allowed; transform: none; box-shadow: none; }
        
        .btn-outline {
          background-color: rgba(var(--accent-rgb), 0.08); color: var(--secondary-accent); border: 2px solid var(--secondary-accent);
          padding: 16px 45px; font-size: 1.1rem; font-weight: 800; cursor: pointer;
          transition: 0.3s; border-radius: 12px;
        }
        .btn-outline:hover { background: linear-gradient(135deg, var(--primary-accent), var(--secondary-accent)); color: #fff; box-shadow: 0 10px 20px var(--neon-glow); }

        .instruction-section {
          background: var(--card-bg);
          border-radius: 20px;
          padding: 40px;
          margin-bottom: 60px;
          border: 1px solid var(--border-neon);
          box-shadow: 0 20px 50px rgba(0,0,0,0.3);
        }

        .instruction-content { flex: 1; text-align: left; }
        .instruction-content h2 { font-size: 2.5rem; font-weight: 800; margin-bottom: 20px; color: var(--text-main); }
        .instruction-content p { color: var(--dim-gray); line-height: 1.6; margin-bottom: 25px; }
        
        .event-detail-list { list-style: none; }
        .event-detail-list li { margin-bottom: 15px; display: flex; align-items: flex-start; gap: 15px; }
        .event-detail-dot {
          width: 20px; height: 20px; border-radius: 50%; background: var(--secondary-accent);
          flex-shrink: 0; margin-top: 4px; box-shadow: 0 0 10px var(--secondary-accent);
        }
        .event-detail-text strong { color: var(--neon-accent); display: block; font-size: 0.9rem; text-transform: uppercase; }
        .event-detail-text span { color: var(--text-main); font-size: 1.1rem; }

        .section-header { text-align: center; margin: 80px 0 40px; }
        .section-header h2 { font-size: 3rem; font-weight: 900; color: var(--text-main); }

        .events-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 40px;
          margin-bottom: 80px;
        }
        @media (max-width: 1200px) { .events-grid { grid-template-columns: 1fr 1fr; } }
        @media (max-width: 768px) { .events-grid { grid-template-columns: 1fr; } }

        .event-card {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(20px);
          padding: 30px;
          display: flex;
          gap: 30px;
          border: 1px solid rgba(var(--secondary-rgb), 0.15);
          border-radius: 20px;
          transition: all 0.5s cubic-bezier(0.2, 1, 0.3, 1);
          position: relative;
          overflow: hidden;
        }

        .event-card::before {
          content: ''; position: absolute; top: 0; left: 0; width: 100%; height: 100%;
          background: linear-gradient(135deg, rgba(var(--accent-rgb), 0.09) 0%, transparent 100%);
          opacity: 0; transition: 0.5s;
        }

        .event-card:hover {
          transform: translateY(-12px) scale(1.02);
          border-color: var(--neon-accent);
          background: rgba(255, 255, 255, 0.07);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4), 0 0 20px rgba(var(--secondary-rgb), 0.24);
        }

        .event-card:hover::before { opacity: 1; }

        .event-card-img {
          width: 130px; height: 130px; background: rgba(var(--accent-rgb), 0.08);
          border-radius: 18px; display: flex; align-items: center; justify-content: center;
          font-size: 3.5rem; flex-shrink: 0; border: 1px solid rgba(var(--secondary-rgb), 0.14);
          transition: 0.5s;
        }
        .event-card:hover .event-card-img {
          transform: rotate(5deg) scale(1.1);
          background: rgba(var(--secondary-rgb), 0.16);
          box-shadow: 0 0 20px var(--neon-glow);
        }
        .event-card-info { flex: 1; }
        .event-card-info h3 { font-size: 1.5rem; font-weight: 700; margin-bottom: 8px; color: var(--text-main); }
        .event-card-info p { color: var(--dim-gray); font-size: 0.95rem; line-height: 1.4; margin-bottom: 20px; font-style: italic; }
        
        .event-card-btns { display: flex; gap: 15px; }
        .btn-sm-neon {
          background: var(--neon-accent); color: #fff; border: none; padding: 10px 20px;
          border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 0.85rem; transition: 0.3s;
        }
        .theme-dark .btn-sm-neon { color: #000; }
        .btn-sm-neon:hover { filter: brightness(1.2); box-shadow: 0 0 15px var(--neon-glow); }
        
        .btn-sm-outline {
          background: transparent; border: 2px solid var(--neon-accent); color: var(--neon-accent);
          padding: 8px 18px; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 0.85rem; transition: 0.3s;
        }
        .btn-sm-outline:hover { background: var(--neon-accent); color: var(--bg-color); }

        @media (max-width: 768px) {
          .info-grid { grid-template-columns: 1fr; }
          .terminal-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
            margin: 40px auto;
          }
          .container { padding: 0 16px; }
          .terminal-card { padding: 20px 10px; }
          .terminal-num { font-size: 1.8rem; }
          .status-header { flex-direction: column; gap: 15px; }
          .cta-container {
            flex-direction: column;
            align-items: stretch;
            gap: 14px;
            margin-bottom: 70px;
          }
          .btn-neon,
          .btn-outline {
            width: 100%;
            max-width: 100%;
            padding: 16px 20px;
            font-size: 1rem;
          }
          .instruction-content h2,
          .section-header h2 {
            font-size: 2rem;
          }
          .category-toggle-container {
            flex-direction: column;
            align-items: stretch;
            gap: 12px;
            margin: 40px 0 28px;
          }
          .category-btn {
            width: 100%;
            padding: 14px 18px;
            text-align: center;
            white-space: normal;
          }
          .events-grid {
            grid-template-columns: 1fr;
            gap: 20px;
            margin-bottom: 56px;
          }
          .event-card {
            flex-direction: column;
            align-items: stretch;
            gap: 20px;
            padding: 24px;
          }
          .event-card-img {
            width: 100%;
            height: 120px;
            font-size: 3rem;
          }
          .event-card-btns {
            flex-direction: column;
          }
          .btn-sm-neon,
          .btn-sm-outline {
            width: 100%;
          }
          .event-static-card {
            height: 260px;
          }
          .event-card-overlay {
            opacity: 1;
            justify-content: flex-end;
            align-items: flex-start;
            text-align: left;
            background: linear-gradient(180deg, rgba(0, 0, 0, 0.12) 0%, rgba(0, 0, 0, 0.86) 58%, rgba(0, 0, 0, 0.94) 100%);
            padding: 20px;
          }
          .event-card-name {
            transform: translateY(0);
            font-size: 1.3rem;
            margin-bottom: 10px;
          }
          .event-card-tagline {
            max-width: 100%;
            font-size: 0.92rem;
            margin-bottom: 16px;
          }
          .event-card-btn {
            width: 100%;
            padding: 12px 16px;
          }
          .page-footer-shell { padding: 26px 20px; }
          .footer-leadership,
          .footer-main-grid { grid-template-columns: 1fr; }
          .footer-leadership { padding: 0; gap: 18px; }
          .footer-brand-block,
          .footer-column { text-align: center; }
          .footer-brand-block { max-width: none; }
          .footer-brand-mark { justify-content: center; flex-wrap: wrap; }
          .footer-map-card { width: min(100%, 270px); margin-left: auto; margin-right: auto; }
          .footer-column-title,
          .footer-list-item { text-align: center; }
          .modal-content {
            padding: 72px 20px 24px;
            border-radius: 18px;
          }
          .modal-title {
            font-size: 1.9rem;
            margin-bottom: 28px;
            padding-left: 0 !important;
          }
          .close-btn {
            top: 16px;
            left: 16px;
          }
          .form-section {
            padding: 22px;
          }
          .timeline-section {
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
          }
          .timeline-container {
            width: max-content;
            min-width: 100%;
            padding: 40px 20px;
          }
          .timeline-track {
            left: 20px;
            width: calc(100% - 40px);
          }
          .timeline-nodes {
            gap: 120px;
            padding-left: 20px;
            padding-right: 20px;
          }
          .timeline-node {
            min-width: 180px;
          }
        }

        @media (max-width: 480px) {
          .hero { padding: 56px 0; }
          .hero-tagline { font-size: 0.9rem; letter-spacing: 1.5px; }
          .hero-subtitle { font-size: 0.95rem; letter-spacing: 0.18em; }
          .organization { font-size: 0.95rem; }
          .terminal-grid { grid-template-columns: 1fr 1fr; }
          .terminal-label { font-size: 0.72rem; }
          .instruction-section { padding: 40px 0; }
          .protocol-grid { gap: 16px; }
          .protocol-card { padding: 22px; }
          .event-static-card { height: 230px; }
          .event-card {
            padding: 20px;
          }
          .event-card-img {
            height: 100px;
            font-size: 2.5rem;
          }
          .footer-map-pin-label {
            right: 8px;
            top: 52px;
            max-width: calc(100% - 16px);
            font-size: 0.68rem;
          }
          .qr-expanded img {
            width: min(92vw, 340px);
            height: auto;
          }
          .page-footer { padding: 0 16px 28px; }
          .page-footer-copy { font-size: 0.88rem; }
        }

        .modal-overlay {
          position: fixed; top: 0; left: 0; width: 100%; height: 100%;
          background: rgba(2, 2, 8, 0.85); backdrop-filter: blur(12px); z-index: 200;
          display: flex; justify-content: center; align-items: flex-start;
          padding: 50px 20px; overflow-y: auto;
        }
        .modal-content {
          background: var(--bg-darker); border: 1px solid var(--border-neon);
          width: 100%; max-width: 900px; padding: 50px;
          box-shadow: 0 0 80px rgba(var(--secondary-rgb), 0.12); border-radius: 24px;
          margin-bottom: 50px; position: relative;
          max-height: calc(100vh - 100px); overflow-y: auto; overscroll-behavior: contain;
        }
        .close-btn { 
          color: var(--neon-accent); background: rgba(var(--accent-rgb), 0.12); 
          border: 1px solid var(--border-neon); font-size: 1.2rem; cursor: pointer; 
          position: absolute; top: 25px; left: 25px; width: 40px; height: 40px;
          border-radius: 10px; display: flex; align-items: center; justify-content: center;
          transition: 0.3s; font-weight: 900;
        }
        .close-btn:hover { background: var(--neon-accent); color: var(--bg-darker); box-shadow: 0 0 15px var(--neon-glow); }
        .modal-title { 
          color: var(--neon-accent); margin-bottom: 40px; font-size: 2.5rem; 
          font-weight: 900; letter-spacing: -1px; text-transform: uppercase;
        }

        .form-section { 
          background: rgba(255, 255, 255, 0.02); border: 1px solid var(--border-neon);
          padding: 30px; border-radius: 16px; margin-bottom: 30px;
        }
        .form-section-title {
          color: var(--text-main); font-size: 0.9rem; font-weight: 800; 
          letter-spacing: 2px; text-transform: uppercase; margin-bottom: 25px;
          display: flex; align-items: center; gap: 10px;
        }
        .form-section-title::before { content: '//'; color: var(--neon-accent); }

        .form-group { margin-bottom: 25px; }
        .form-group label { display: block; color: var(--dim-gray); margin-bottom: 10px; font-size: 0.75rem; font-weight: 800; letter-spacing: 1px; }
        .form-control {
          width: 100%; background-color: rgba(2, 2, 8, 0.6) !important; border: 1px solid var(--border-neon);
          color: var(--text-main) !important; padding: 15px; font-family: 'JetBrains Mono', monospace;
          font-weight: bold; transition: all 0.3s ease; border-radius: 10px; font-size: 0.95rem;
        }
        .form-control::placeholder { color: var(--dim-gray); opacity: 0.4; }
        .form-control:focus { outline: none; border-color: var(--secondary-accent); box-shadow: 0 0 20px rgba(var(--secondary-rgb), 0.16); background: rgba(var(--accent-rgb), 0.05) !important; }
        .form-control option { background-color: #020208; color: #fff; }
        .form-control:-webkit-autofill,
        .form-control:-webkit-autofill:hover,
        .form-control:-webkit-autofill:focus {
          -webkit-text-fill-color: var(--text-main);
          -webkit-box-shadow: 0 0 0px 1000px var(--input-bg) inset;
          transition: background-color 5000s ease-in-out 0s;
        }
        .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        @media (max-width: 600px) { .form-grid { grid-template-columns: 1fr; gap: 0; } }
        .system-overview-copy {
          color: var(--dim-gray);
          max-width: 800px;
          line-height: 1.6;
          width: 100%;
        }
        .status-message {
          padding: 15px;
          margin-bottom: 20px;
          border-radius: 12px;
          border: 1px solid var(--border-neon);
          font-family: 'JetBrains Mono', monospace;
          font-weight: bold;
          overflow-wrap: anywhere;
        }
        .status-message.success {
          border-color: var(--neon-accent);
          color: var(--neon-accent);
        }
        .status-message.error {
          border-color: #ff4d4d;
          color: #ff4d4d;
        }
        .status-message.loading {
          border-color: var(--secondary-accent);
          color: var(--secondary-accent);
        }
        .helper-copy {
          color: var(--dim-gray);
          margin-bottom: 20px;
          font-size: 0.8rem;
          opacity: 0.8;
          line-height: 1.6;
        }
        .ramco-toggle-wrap {
          margin-top: 12px;
        }
        .ramco-toggle-label {
          width: 100%;
          min-height: 58px;
        }
        .ramco-toggle-label .selection-option-text {
          font-weight: 800;
          letter-spacing: 0.3px;
        }
        .ramco-toggle-help {
          margin: 10px 2px 0;
          font-size: 0.72rem;
          color: var(--dim-gray);
          opacity: 0.9;
          line-height: 1.5;
        }
        .selection-group-label {
          display: block;
          margin-bottom: 10px;
          font-size: 0.75rem;
          font-weight: 800;
          letter-spacing: 1px;
        }
        .selection-group-label.tech { color: var(--neon-accent); }
        .selection-group-label.non-tech {
          color: var(--secondary-accent);
          margin-top: 20px;
        }
        .selection-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          gap: 12px;
          margin-bottom: 8px;
        }
        .selection-option {
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 54px;
          padding: 12px 14px;
          border-radius: 10px;
          cursor: pointer;
          border: 1px solid var(--border-neon);
          background: rgba(0, 0, 0, 0.2);
          color: var(--text-main);
          font-size: 0.85rem;
          transition: 0.2s;
          overflow-wrap: anywhere;
        }
        .selection-option-text {
          min-width: 0;
          line-height: 1.45;
        }
        .selection-option.tech.is-selected {
          border-color: var(--neon-accent);
          background: rgba(var(--accent-rgb), 0.12);
          color: var(--neon-accent);
          font-weight: 800;
        }
        .selection-option.non-tech.is-selected {
          border-color: var(--secondary-accent);
          background: rgba(var(--secondary-rgb), 0.1);
          color: var(--secondary-accent);
          font-weight: 800;
        }
        .selection-checkbox {
          width: 16px;
          height: 16px;
          flex-shrink: 0;
        }
        .selection-checkbox.tech { accent-color: var(--neon-accent); }
        .selection-checkbox.non-tech { accent-color: var(--secondary-accent); }
        .payment-panel {
          background: rgba(0, 0, 0, 0.3);
          padding: 25px;
          border-radius: 16px;
          border: 1px solid var(--border-neon);
          margin-bottom: 25px;
          display: flex;
          gap: 30px;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
        }
        .payment-qr-trigger {
          flex: 0 0 auto;
          display: inline-flex;
          justify-content: center;
          align-items: center;
        }
        .payment-qr-image {
          width: 140px;
          height: auto;
          max-width: 100%;
          display: block;
        }
        .payment-panel-copy {
          flex: 1;
          min-width: 200px;
        }
        .payment-fee {
          color: var(--neon-accent);
          font-size: 1.4rem;
          margin-bottom: 8px;
          font-weight: 900;
        }
        .payment-note {
          color: var(--dim-gray);
          font-size: 0.9rem;
          line-height: 1.5;
        }
        .payment-note span {
          color: var(--text-main);
          opacity: 0.6;
        }
        .payment-total-box {
          border: 1px solid var(--border-neon);
          background: rgba(var(--accent-rgb), 0.08);
          border-radius: 12px;
          padding: 12px 16px;
          margin-bottom: 12px;
        }
        .payment-total-label {
          display: block;
          color: var(--dim-gray);
          font-size: 0.75rem;
          letter-spacing: 0.12em;
          font-weight: 700;
        }
        .payment-total-amount {
          display: block;
          color: var(--secondary-accent);
          font-size: 1.9rem;
          font-weight: 900;
          line-height: 1.2;
          margin: 4px 0 2px;
        }
        .payment-total-breakdown {
          display: block;
          color: var(--dim-gray);
          font-size: 0.85rem;
        }
        .status-result-card {
          background: rgba(var(--accent-rgb), 0.05);
          border: 1px solid var(--border-neon);
          padding: 25px;
          border-radius: 16px;
          overflow-wrap: anywhere;
        }
        .status-section {
          margin-top: 20px;
          padding-top: 20px;
          border-top: 1px dashed var(--border-neon);
        }
        .status-section.centered { text-align: center; }
        .status-chip {
          display: inline-block;
          max-width: 100%;
          padding: 12px 30px;
          background: rgba(0, 0, 0, 0.4);
          font-weight: 900;
          font-size: 1.1rem;
          letter-spacing: 2px;
          border-radius: 8px;
          overflow-wrap: anywhere;
        }
        .status-chip.verified {
          border: 2px solid var(--neon-accent);
          color: var(--neon-accent);
        }
        .status-chip.rejected {
          border: 2px solid #ff4d4d;
          color: #ff4d4d;
        }
        .status-chip.pending {
          border: 2px solid #ff9d00;
          color: #ff9d00;
        }
        .success-popup-overlay {
          position: fixed;
          inset: 0;
          z-index: 260;
          background: rgba(2, 2, 8, 0.86);
          backdrop-filter: blur(12px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }
        .success-popup-card {
          width: min(100%, 560px);
          background: var(--bg-darker);
          border: 1px solid var(--border-neon);
          border-radius: 24px;
          box-shadow: 0 0 80px rgba(var(--secondary-rgb), 0.16);
          padding: 28px;
          position: relative;
          display: grid;
          gap: 22px;
        }
        .success-popup-close {
          justify-self: end;
          min-height: 38px;
          padding: 0 16px;
          border-radius: 999px;
          border: 1px solid var(--border-neon);
          background: rgba(var(--accent-rgb), 0.12);
          color: var(--neon-accent);
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.76rem;
          font-weight: 800;
          letter-spacing: 0.18em;
          cursor: pointer;
          transition: 0.3s;
        }
        .success-popup-close:hover {
          background: rgba(var(--secondary-rgb), 0.16);
          box-shadow: 0 0 18px rgba(var(--secondary-rgb), 0.2);
        }
        .success-popup-copy {
          display: grid;
          gap: 10px;
        }
        .success-popup-tag {
          color: var(--neon-accent);
          font-size: 0.74rem;
          font-weight: 800;
          letter-spacing: 0.22em;
          text-transform: uppercase;
        }
        .success-popup-title {
          color: var(--text-main);
          font-size: clamp(1.5rem, 3vw, 2rem);
          line-height: 1.2;
          font-weight: 900;
        }
        .success-popup-subtitle {
          color: var(--dim-gray);
          font-size: 0.92rem;
          line-height: 1.7;
        }
        .success-popup-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        .success-popup-item {
          display: grid;
          gap: 8px;
          padding: 14px 16px;
          border-radius: 16px;
          border: 1px solid rgba(var(--secondary-rgb), 0.12);
          background: rgba(255, 255, 255, 0.035);
        }
        .success-popup-item span {
          color: var(--dim-gray);
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.16em;
          text-transform: uppercase;
        }
        .success-popup-item strong {
          color: var(--text-main);
          font-size: 0.96rem;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }
        .success-popup-item-wide {
          grid-column: 1 / -1;
        }
        .success-popup-btn {
          width: 100%;
          padding: 16px 18px;
          border-radius: 14px;
          font-size: 0.95rem;
          letter-spacing: 0.14em;
        }

        .qr-container img { cursor: zoom-in; transition: 0.3s transform; }
        .qr-expanded {
          position: fixed; top:0; left:0; width:100vw; height:100vh;
          background: rgba(0,0,0,0.9); z-index: 9999;
          display: flex; justify-content: center; align-items: center; cursor: zoom-out;
        }
        .qr-expanded img {
          width: min(400px, 90vw);
          height: auto;
          max-height: 90vh;
          border: 3px solid var(--neon-accent);
          box-shadow: 0 0 50px var(--neon-accent);
        }

        .page-footer {
          position: relative;
          z-index: 10;
          padding: 0 20px 40px;
        }
        .page-footer-shell {
          max-width: 1200px;
          margin: 0 auto;
          padding: 32px 28px;
          border-radius: 24px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.03));
          box-shadow:
            0 20px 50px rgba(0, 0, 0, 0.28),
            0 0 30px rgba(var(--secondary-rgb), 0.08),
            inset 0 1px 0 rgba(255, 255, 255, 0.06);
          color: var(--dim-gray);
          backdrop-filter: blur(20px);
          overflow: hidden;
        }
        .footer-leadership {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          column-gap: 28px;
          row-gap: 18px;
          margin-bottom: 28px;
          padding: 0 20px;
          align-items: stretch;
        }
        .footer-leadership-card {
          text-align: center;
          padding: 0 12px 16px;
          min-width: 0;
        }
        .footer-leadership-card:nth-child(-n + 2) {
          border-bottom: 1px solid rgba(255, 255, 255, 0.16);
          padding-bottom: 18px;
        }
        .footer-leadership-name {
          color: var(--text-main);
          font-size: 1.1rem;
          font-weight: 800;
          margin-bottom: 8px;
          line-height: 1.45;
          overflow-wrap: anywhere;
          text-wrap: balance;
        }
        .footer-leadership-role {
          color: var(--dim-gray);
          font-size: 0.96rem;
          line-height: 1.4;
        }
        .footer-main-grid {
          display: grid;
          grid-template-columns: minmax(250px, 320px) minmax(240px, 1fr) minmax(240px, 1fr);
          gap: 42px;
          align-items: start;
        }
        .footer-brand-block {
          text-align: left;
          max-width: 300px;
        }
        .footer-brand-mark {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 16px;
        }
        .footer-brand-copy {
          color: var(--text-main);
          font-size: 1.05rem;
          font-weight: 100;
          line-height: 1.2;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          overflow-wrap: anywhere;
        }
        .footer-brand-subcopy {
          color: var(--dim-gray);
          font-size: 0.84rem;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }
        .footer-map-card {
          margin-top: 10px;
          width: min(100%, 270px);
          border-radius: 10px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.08);
          background: rgba(255, 255, 255, 0.04);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
          position: relative;
          min-width: 0;
        }
        .footer-map-frame {
          width: 100%;
          height: 145px;
          border: 0;
          display: block;
          filter: saturate(0.9) contrast(1.02);
        }
        .footer-map-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 0;
          padding: 0;
          border-top: 0;
        }
        .footer-map-address {
          display: none;
        }
        .footer-map-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          white-space: nowrap;
          padding: 8px 12px;
          border-radius: 8px;
          border: 1px solid rgba(15, 23, 42, 0.08);
          background: rgba(255, 255, 255, 0.92);
          color: #2563eb;
          font-size: 0.88rem;
          font-weight: 800;
          text-decoration: none;
          position: absolute;
          top: 10px;
          left: 10px;
          z-index: 2;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.12);
        }
        .footer-map-pin-label {
          position: absolute;
          right: 12px;
          top: 54px;
          z-index: 2;
          padding: 8px 10px;
          border-radius: 10px;
          background: rgba(0, 0, 0, 0.72);
          border: 1px solid rgba(var(--secondary-rgb), 0.18);
          color: #ffffff;
          font-size: 0.72rem;
          line-height: 1.3;
          font-weight: 700;
          box-shadow: 0 8px 18px rgba(0, 0, 0, 0.22);
          text-align: left;
        }
        .footer-map-pin-label strong {
          display: block;
          color: var(--neon-accent);
          font-size: 0.68rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-bottom: 2px;
        }
        .footer-column {
          text-align: left;
          padding-top: 6px;
        }
        .footer-column-title {
          color: var(--text-main);
          font-size: 0.98rem;
          font-weight: 900;
          margin-bottom: 16px;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .footer-column-list {
          display: grid;
          gap: 14px;
          color: var(--text-main);
          min-width: 0;
        }
        .footer-list-item {
          line-height: 1.6;
          padding-bottom: 12px;
          border-bottom: 1px dashed rgba(255, 255, 255, 0.08);
          display: grid;
          gap: 6px;
          overflow-wrap: anywhere;
        }
        .footer-list-item:last-child {
          border-bottom: none;
          padding-bottom: 0;
        }
        .footer-list-item strong {
          display: block;
          margin-top: 6px;
          color: var(--neon-accent);
          font-size: 0.88rem;
        }
        .page-footer-kicker {
          margin-bottom: 8px;
          color: var(--neon-accent);
          letter-spacing: 0.12em;
          font-size: 0.78rem;
          font-weight: 800;
          text-transform: uppercase;
        }
        .page-footer-copy {
          margin: 0 auto 12px;
          max-width: 700px;
          font-size: 0.92rem;
          line-height: 1.7;
          text-align: center;
        }
        .page-footer-credit {
          margin-bottom: 0;
          font-size: 0.85rem;
          color: var(--neon-accent);
          letter-spacing: 0.08em;
          text-align: center;
        }
        .page-footer-meta {
          margin-top: 26px;
          padding-top: 18px;
          border-top: 1px solid rgba(var(--secondary-rgb), 0.12);
          text-align: center;
        }

        .category-toggle-container {
          display: flex; justify-content: center; margin: 60px 0 40px; gap: 20px;
        }
        .category-btn {
          background: transparent; border: 1px solid var(--border-neon);
          color: var(--dim-gray); padding: 12px 30px; border-radius: 50px;
          font-family: 'JetBrains Mono', monospace; font-weight: bold; cursor: pointer;
          transition: all 0.4s ease; font-size: 0.9rem; letter-spacing: 1px;
          position: relative; overflow: hidden;
        }
        .category-btn.active {
          color: var(--neon-accent); border-color: var(--neon-accent);
          background: rgba(var(--accent-rgb), 0.08);
          box-shadow: 0 0 20px rgba(var(--secondary-rgb), 0.2);
        }
        .category-btn:hover:not(.active) { color: var(--text-main); border-color: var(--text-main); }

        .fade-in {
          animation: fadeIn 0.5s ease forward;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .timeline-section {
          padding: 100px 0; overflow: hidden; position: relative;
        }
        .timeline-container { 
          position: relative; width: 200%; display: flex; align-items: center;
          padding: 50px 0; transition: transform 0.1s cubic-bezier(0.17, 0.67, 0.83, 0.67);
        }
        .timeline-track {
          position: absolute; top: 50%; left: 0; width: 100%; height: 2px;
          background: linear-gradient(90deg, transparent 0%, var(--neon-accent) 5%, var(--neon-accent) 95%, transparent 100%);
          box-shadow: 0 0 15px var(--neon-glow); z-index: 1;
        }
        .timeline-nodes { display: flex; gap: 300px; padding-left: 100px; z-index: 2; }
        .timeline-node { position: relative; min-width: 250px; }
        .timeline-dot {
          width: 20px; height: 20px; background: var(--bg-color); border: 2px solid var(--neon-accent);
          border-radius: 50%; margin: 0 auto 20px; box-shadow: 0 0 10px var(--neon-glow);
          transition: 0.3s; cursor: pointer;
        }
        .timeline-node:hover .timeline-dot { transform: scale(1.5); background: var(--neon-accent); box-shadow: 0 0 20px var(--neon-accent); }
        .timeline-info { text-align: center; font-family: 'JetBrains Mono', monospace; }
        .timeline-time { display: block; color: var(--neon-accent); font-weight: bold; font-size: 1.1rem; margin-bottom: 5px; }
        .timeline-event { color: var(--text-main); font-size: 0.9rem; text-transform: uppercase; letter-spacing: 1px; }

        @media (max-width: 768px) {
          .timeline-nodes { gap: 150px; }
        }

        @media (max-width: 1024px) {
          .footer-leadership {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 18px;
            padding: 0;
          }
          .footer-main-grid {
            grid-template-columns: 1fr 1fr;
            gap: 28px;
          }
          .footer-brand-block {
            grid-column: 1 / -1;
            max-width: none;
          }
          .stats-grid {
            grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          }
          .protocol-grid {
            grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          }
        }

        /* System Overview Styles */
        .system-overview {
          padding: 80px 0;
          text-align: left;
          position: relative;
        }
        .system-pill {
          display: inline-block;
          background: rgba(var(--accent-rgb), 0.12);
          border: 1px solid var(--neon-accent);
          color: var(--neon-accent);
          padding: 6px 16px;
          border-radius: 50px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.75rem;
          font-weight: 800;
          margin-bottom: 30px;
        }
        .system-title {
          font-size: clamp(2.5rem, 6vw, 4.5rem);
          font-weight: 900;
          line-height: 1;
          margin-bottom: 25px;
          color: var(--text-main);
          text-transform: uppercase;
        }
        .system-title span { color: var(--neon-accent); text-shadow: 0 0 20px var(--neon-glow); }
        
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 30px;
          margin-top: 50px;
          align-items: stretch;
        }
        .stat-card {
          background: rgba(0, 0, 0, 0.4);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(var(--secondary-rgb), 0.1);
          border-radius: 4px;
          padding: 45px 30px;
          position: relative;
          transition: all 0.4s cubic-bezier(0.165, 0.84, 0.44, 1);
          overflow: hidden;
          min-height: 100%;
        }

        .stat-card::before, .stat-card::after,
        .stat-corner-bl, .stat-corner-br {
          content: '';
          position: absolute;
          width: 20px;
          height: 20px;
          border-color: var(--neon-accent);
          border-style: solid;
          opacity: 0.3;
          transition: 0.3s;
          pointer-events: none;
        }
        .stat-card::before { top: 0; left: 0; border-width: 2px 0 0 2px; }
        .stat-card::after { top: 0; right: 0; border-width: 2px 2px 0 0; }
        .stat-corner-bl { bottom: 0; left: 0; border-width: 0 0 2px 2px; }
        .stat-corner-br { bottom: 0; right: 0; border-width: 0 2px 2px 0; }

        .stat-card:hover {
          border-color: rgba(var(--secondary-rgb), 0.3);
          background: rgba(var(--accent-rgb), 0.06);
          transform: translateY(-5px);
          box-shadow: 0 15px 40px rgba(0, 0, 0, 0.6), inset 0 0 20px rgba(var(--secondary-rgb), 0.08);
        }
        .stat-card:hover::before, .stat-card:hover::after,
        .stat-card:hover .stat-corner-bl, .stat-card:hover .stat-corner-br {
          opacity: 1;
          width: 30px;
          height: 30px;
          filter: drop-shadow(0 0 8px var(--neon-accent));
        }

        .stat-terminal-header {
          position: absolute;
          top: 15px;
          left: 30px;
          right: 30px;
          display: flex;
          justify-content: space-between;
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.65rem;
          color: var(--neon-accent);
          opacity: 0.6;
          letter-spacing: 1px;
        }

        .stat-grid-pattern {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(var(--secondary-rgb), 0.08) 1px, transparent 1px);
          background-size: 20px 20px;
          opacity: 0.4;
          pointer-events: none;
        }

        .stat-icon { font-size: 2.5rem; margin-bottom: 25px; display: block; filter: drop-shadow(0 0 10px rgba(var(--secondary-rgb), 0.3)); }
        .stat-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 4rem;
          font-weight: 900;
          color: #fff;
          line-height: 1;
          margin-bottom: 8px;
          animation: pulse-data 2.5s infinite ease-in-out;
        }
        @keyframes pulse-data {
          0%, 100% { opacity: 1; transform: scale(1); filter: drop-shadow(0 0 0px var(--neon-accent)); }
          50% { opacity: 0.9; transform: scale(0.97); color: var(--neon-accent); filter: drop-shadow(0 0 15px var(--neon-accent)); }
        }
        .stat-label {
          font-family: 'JetBrains Mono', monospace;
          color: var(--dim-gray);
          font-size: 0.85rem;
          text-transform: uppercase;
          letter-spacing: 2.5px;
          font-weight: 700;
        }

        /* Static Hover Card Styles */
        .event-static-card {
          position: relative;
          width: 100%;
          height: 300px;
          min-height: 300px;
          border-radius: 20px;
          overflow: hidden;
          background-size: contain;
          background-position: center;
          background-repeat: no-repeat;
          background-color: #020817;
          border: 1px solid rgba(var(--secondary-rgb), 0.2);
          transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          cursor: pointer;
        }
        .event-static-card:hover {
          border-color: var(--neon-accent);
          box-shadow: 0 0 25px rgba(var(--secondary-rgb), 0.24);
          transform: translateY(-5px);
        }
        .event-card-overlay {
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.85);
          backdrop-filter: blur(8px);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 24px;
          opacity: 0;
          transition: opacity 0.35s ease;
          text-align: center;
        }
        .event-static-card:hover .event-card-overlay {
          opacity: 1;
        }
        .event-card-name {
          font-family: 'JetBrains Mono', monospace;
          color: var(--neon-accent);
          font-size: 1.6rem;
          font-weight: 900;
          text-transform: uppercase;
          margin-bottom: 12px;
          transform: translateY(20px);
          transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
        .event-static-card:hover .event-card-name {
          transform: translateY(0);
        }
        .event-card-tagline {
          color: #fff;
          font-size: 0.95rem;
          line-height: 1.5;
          margin-bottom: 20px;
          opacity: 0.9;
          max-width: 90%;
          text-wrap: balance;
        }
        .event-card-btn {
          background: var(--neon-accent);
          color: #000;
          border: none;
          padding: 12px 24px;
          border-radius: 10px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-family: 'JetBrains Mono', monospace;
          font-weight: 800;
          font-size: 0.85rem;
          cursor: pointer;
          text-decoration: none;
          transition: 0.3s;
          box-shadow: 0 4px 15px rgba(var(--secondary-rgb), 0.2);
        }
        .event-card-btn:hover {
          background: #fff;
          transform: scale(1.05);
          box-shadow: 0 6px 20px rgba(255, 255, 255, 0.3);
        }

        /* Protocol Grid Styles */
        .instruction-section {
          background: transparent;
          border: none;
          box-shadow: none;
          padding: 60px 0;
          margin-bottom: 40px;
        }
        .instruction-content h2 { 
          font-size: 3rem; 
          font-weight: 900; 
          margin-bottom: 40px; 
          color: var(--text-main); 
          text-align: center;
          text-transform: uppercase;
          letter-spacing: -1px;
        }
        .protocol-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 25px;
          margin-top: 40px;
        }
        .protocol-card {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(var(--secondary-rgb), 0.1);
          border-radius: 20px;
          padding: 30px;
          position: relative;
          overflow: hidden;
          transition: all 0.4s ease;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .protocol-card:hover {
          border-color: var(--neon-accent);
          background: rgba(var(--accent-rgb), 0.05);
          transform: translateY(-8px);
          box-shadow: 0 15px 40px rgba(0, 0, 0, 0.4), 0 0 20px rgba(var(--secondary-rgb), 0.1);
        }
        .protocol-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.7rem;
          color: var(--neon-accent);
          opacity: 0.6;
          letter-spacing: 2px;
        }
        .protocol-icon {
          width: 50px;
          height: 50px;
          background: rgba(var(--accent-rgb), 0.12);
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--neon-accent);
          font-size: 1.5rem;
        }
        .protocol-info h3 {
          color: #fff;
          font-size: 1.2rem;
          font-weight: 800;
          margin-bottom: 8px;
          text-transform: uppercase;
        }
        .protocol-info p {
          color: var(--dim-gray);
          font-size: 0.9rem;
          line-height: 1.5;
        }
        .protocol-scan-line {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 2px;
          background: linear-gradient(90deg, transparent, var(--neon-accent), transparent);
          opacity: 0;
          transition: opacity 0.3s;
        }
        .protocol-card:hover .protocol-scan-line {
          opacity: 0.5;
          animation: scan 2s linear infinite;
        }
        @keyframes scan {
          0% { top: 0; }
          100% { top: 100%; }
        }

        @media (max-width: 1024px) {
          .container { padding: 0 18px; }
          .hero { padding: 68px 0 56px; }
          .terminal-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            max-width: 560px;
            gap: 16px;
            margin: 48px auto;
          }
          .cta-container { margin-bottom: 80px; }
          .section-header { margin: 64px 0 32px; }
          .events-grid { gap: 28px; }
          .timeline-section {
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
          }
          .timeline-container {
            width: max-content;
            min-width: 100%;
            padding: 40px 24px;
          }
          .timeline-track {
            left: 24px;
            width: calc(100% - 48px);
          }
          .timeline-nodes {
            gap: 180px;
            padding-left: 24px;
            padding-right: 24px;
          }
          .timeline-node { min-width: 220px; }
          .page-footer-shell { padding: 28px 24px; }
          .system-overview { text-align: center; }
          .system-overview-copy { margin: 0 auto; }
          .stat-card {
            padding: 62px 24px 28px;
          }
          .stat-terminal-header {
            left: 24px;
            right: 24px;
            gap: 10px;
            flex-wrap: wrap;
          }
        }

        @media (max-width: 768px) {
          .neon-ticker { font-size: 0.76rem; }
          .hero {
            padding: 56px 0 44px;
          }
          .hero-title {
            letter-spacing: -1px;
            line-height: 1;
          }
          .hero-subtitle {
            font-size: 1rem;
            line-height: 1.6;
          }
          .organization { font-size: 1rem; }
          .section-header {
            margin: 56px 0 28px;
          }
          .section-header h2,
          .instruction-content h2 {
            font-size: clamp(2rem, 9vw, 2.6rem);
          }
          .system-overview {
            padding: 56px 0;
            text-align: center;
          }
          .system-pill { margin-bottom: 20px; }
          .system-title {
            font-size: clamp(2.2rem, 11vw, 3.2rem);
            line-height: 1.04;
            margin-bottom: 18px;
          }
          .system-overview-copy {
            font-size: 0.95rem;
            max-width: 100%;
          }
          .stats-grid {
            grid-template-columns: 1fr;
            gap: 18px;
            margin-top: 32px;
          }
          .stat-card {
            padding: 64px 20px 24px;
          }
          .stat-terminal-header {
            font-size: 0.62rem;
            letter-spacing: 0.08em;
          }
          .stat-value { font-size: clamp(2.8rem, 15vw, 3.7rem); }
          .stat-label {
            font-size: 0.8rem;
            letter-spacing: 0.14em;
          }
          .protocol-grid { grid-template-columns: 1fr; }
          .protocol-card { padding: 24px; }
          .protocol-header {
            flex-wrap: wrap;
            gap: 8px;
          }
          .protocol-info h3 { font-size: 1.05rem; }
          .page-footer {
            padding: 0 16px 32px;
          }
          .page-footer-shell {
            padding: 24px 18px;
          }
          .footer-map-frame { height: 160px; }
          .footer-map-card {
            width: 100%;
          }
          .footer-map-link {
            position: static;
            width: 100%;
            margin: 10px 0 0;
            box-sizing: border-box;
          }
          .selection-grid { grid-template-columns: 1fr; }
          .selection-option {
            align-items: flex-start;
            text-align: left;
          }
          .payment-panel {
            padding: 20px;
            gap: 18px;
            flex-direction: column;
            align-items: stretch;
            text-align: center;
          }
          .payment-qr-trigger { align-self: center; }
          .payment-panel-copy {
            min-width: 0;
            width: 100%;
            text-align: center;
          }
          .payment-fee { font-size: 1.15rem; }
          .payment-total-amount { font-size: 1.6rem; }
          .status-chip { width: 100%; }
          .success-popup-grid { grid-template-columns: 1fr; }
        }

        @media (max-width: 480px) {
          .container { padding: 0 14px; }
          main { margin-top: 46px; }
          .hero { padding: 52px 0 40px; }
          .hero-title { font-size: clamp(2.6rem, 16vw, 4rem); }
          .hero-tagline { font-size: 0.88rem; }
          .hero-subtitle {
            font-size: 0.9rem;
            letter-spacing: 0.12em;
          }
          .organization { font-size: 0.9rem; }
          .terminal-card { min-height: 104px; }
          .terminal-num { font-size: clamp(1.6rem, 10vw, 2rem); }
          .system-pill {
            width: 100%;
            text-align: center;
          }
          .stat-terminal-header {
            position: static;
            margin-bottom: 18px;
            align-items: flex-start;
          }
          .stat-card { padding-top: 24px; }
          .event-card-btn {
            font-size: 0.78rem;
            letter-spacing: 0.08em;
          }
          .event-card-overlay { padding: 18px; }
          .event-card-name { font-size: 1.2rem; }
          .event-card-tagline {
            max-width: 100%;
            font-size: 0.88rem;
          }
          .modal-overlay { padding: 52px 12px 16px; }
          .modal-content {
            padding: 68px 16px 20px;
            max-height: calc(100vh - 68px);
          }
          .form-section {
            padding: 18px;
            margin-bottom: 20px;
          }
          .form-group { margin-bottom: 18px; }
          .form-control {
            padding: 13px;
            font-size: 0.9rem;
          }
          .selection-option {
            gap: 10px;
            padding: 12px;
            font-size: 0.8rem;
          }
          .payment-panel { padding: 16px; }
          .status-result-card { padding: 18px; }
          .status-chip {
            padding: 12px 16px;
            font-size: 0.95rem;
            letter-spacing: 1px;
          }
          .success-popup-card {
            padding: 20px;
            border-radius: 20px;
          }
          .success-popup-close {
            width: 100%;
            justify-self: stretch;
          }
          .page-footer-shell { padding: 22px 16px; }
          .footer-map-card { width: 100%; }
          .footer-map-link {
            font-size: 0.82rem;
            padding: 10px 12px;
          }
          .footer-brand-copy { font-size: 0.92rem; }
          .timeline-container {
            padding: 32px 16px;
          }
          .timeline-track {
            left: 16px;
            width: calc(100% - 32px);
          }
          .timeline-nodes {
            gap: 96px;
            padding-left: 16px;
            padding-right: 16px;
          }
          .timeline-node { min-width: 160px; }
          .timeline-time { font-size: 0.95rem; }
          .timeline-event { font-size: 0.78rem; }
        }
      `}</style>

      {/* Matrix Rain Background */}
      <MatrixRain bright={isBright} opacity={matrixOpacity} />

      {/* Ticker */}
      <div className="neon-ticker-wrapper font-mono">
        <div className="neon-ticker">
          {[...Array(6)].map((_, i) => (
            <span key={i} style={{ paddingRight: '50px' }}>
              ID CARD MANDATORY &bull; DISCIPLINE REQUIRED &bull; JAN 29, 2027
            </span>
          ))}
        </div>
      </div>

      <GlitchIntro />

      <main className="container">
        {/* Header */}
        {/* <header className="status-header font-mono">
          <span>[ ARTIFICIAL INTELLIGENCE &amp; DATA SCIENCE ]</span>
          <button className="theme-toggle-btn" onClick={toggleTheme}>
            TOGGLE_MODE: {isBright ? 'BRIGHT' : 'DARK'}
          </button>
          <span>[ RAMCO INSTITUTE OF TECHNOLOGY ]</span>
        </header> */}

        {/* Hero */}
        <section className="hero">
          <p className="hero-tagline font-mono">{'// A National Level Technical Symposium'}</p>
          <h1 className="hero-title">NEXGEN AI<br />2K27</h1>
          <p className="hero-subtitle">The Intelligent Era</p>
          <div className="organization font-mono">
            <p>Hosted by <strong>Ramco Institute of Technology</strong>, Rajapalayam.</p>
            <p>Department of <strong>Artificial Intelligence and Data Science</strong>.</p>
          </div>
        </section>

        {/* Countdown */}
        <section>
          <div className="terminal-grid font-mono">
            {([
              { num: timeLeft.days, label: 'Days' },
              { num: timeLeft.hours, label: 'Hours' },
              { num: timeLeft.minutes, label: 'Mins' },
              { num: timeLeft.seconds, label: 'Secs' },
            ] as Array<{ num: number; label: string }>).map(({ num, label }) => (
              <div key={label} className="terminal-card">
                <span className="terminal-num">{num.toString().padStart(2, '0')}</span>
                <span className="terminal-label">{label}</span>
              </div>
            ))}
          </div>

          <div className="cta-container font-mono">
            <button className="btn-neon" onClick={handleRegisterClick}>
              REGISTER TEAM &rarr;
            </button>
            <button className="btn-outline" onClick={() => { setShowStatusCheck(true); setShowRegistration(false); }}>
              CHECK REGISTRATION
            </button>
          </div>
        </section>

        {/* General Instructions */}
        <section className="instruction-section font-mono">
          <div className="instruction-content">
            <h2 className="fade-in">System Protocols</h2>
            <div className="protocol-grid">
              <div className="protocol-card">
                <div className="protocol-scan-line"></div>
                <div className="protocol-header">
                  <span>PRO-01</span>
                  <span>STATUS: PRE-PAID</span>
                </div>
                <div className="protocol-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                </div>
                <div className="protocol-info">
                  <h3>Registration Fee</h3>
                  <p>1. Registration fee is ₹400 per participant and covers all selected events.</p>
                  <p>2. On-spot registration costs ₹450 per participant and covers all selected events.</p>
                  <p>3. Reporting Time: 9:00 AM</p>
                  <p>4. Venue: Shri PRR Hall [Third Floor]</p>
                </div>
              </div>

              <div className="protocol-card">
                <div className="protocol-scan-line"></div>
                <div className="protocol-header">
                  <span>PRO-02</span>
                  <span>STATUS: CONSTANT</span>
                </div>
                <div className="protocol-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                </div>
                <div className="protocol-info">
                  <h3>Team Size</h3>
                  <p>2–4 Members (Minimum 2, Maximum 4)</p>
                </div>
              </div>

              <div className="protocol-card">
                <div className="protocol-scan-line"></div>
                <div className="protocol-header">
                  <span>PRO-03</span>
                  <span>STATUS: DUAL-SYNC</span>
                </div>
                <div className="protocol-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                </div>
                <div className="protocol-info">
                  <h3>Event Choice</h3>
                  <p>Participants must select only 1 Technical Event and at least 1 Non-Technical Event.</p>
                  <p>Selecting 2 Technical Events is not allowed.</p>
                </div>
              </div>

              <div className="protocol-card">
                <div className="protocol-scan-line"></div>
                <div className="protocol-header">
                  <span>PRO-04</span>
                  <span>STATUS: PROVIDED</span>
                </div>
                <div className="protocol-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>
                </div>
                <div className="protocol-info">
                  <h3>Sustenance</h3>
                  <p>Lunch and refreshments will be provided for all participants.</p>
                </div>
              </div>

              <div className="protocol-card">
                <div className="protocol-scan-line"></div>
                <div className="protocol-header">
                  <span>PRO-05</span>
                  <span>STATUS: REWARDED</span>
                </div>
                <div className="protocol-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v4a5 5 0 0 1-10 0V4z"/><path d="M17 6h2a2 2 0 0 1 0 4h-2"/><path d="M7 6H5a2 2 0 0 0 0 4h2"/></svg>
                </div>
                <div className="protocol-info">
                  <h3>Cash Prize</h3>
                  <p>Cash prizes are provided only for Technical Events.</p>
                </div>
              </div>

              <div className="protocol-card">
                <div className="protocol-scan-line"></div>
                <div className="protocol-header">
                  <span>PRO-06</span>
                  <span>STATUS: MANDATORY</span>
                </div>
                <div className="protocol-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/></svg>
                </div>
                <div className="protocol-info">
                  <h3>Tech Essentials</h3>
                  <p>Students must bring their own laptops for the event.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* System Overview */}
        <section className="system-overview">
          <div className="system-pill">{'/// SYSTEM_OVERVIEW'}</div>
          <h2 className="system-title">Where AI Meets <span>Innovation</span></h2>
          <p className="font-mono system-overview-copy">
            NEXGEN AI 2K27 isn&apos;t just a symposium; it&apos;s a convergence of the brightest minds in
            AI and Data Science. Organized by RIT, this event pushes the boundaries of digital intelligence.
          </p>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-grid-pattern"></div>
              <div className="stat-terminal-header">
                <span>METRIC_NODE: 0x01</span>
                <span>STATUS: [ ONLINE ]</span>
              </div>
              <div className="stat-corner-bl"></div>
              <div className="stat-corner-br"></div>
              <div className="stat-icon">🏆</div>
              <div className="stat-value">₹8,000</div>
              <div className="stat-label">Exciting Cash Prizes – Per Technical Event</div>
            </div>
            <div className="stat-card">
              <div className="stat-grid-pattern"></div>
              <div className="stat-terminal-header">
                <span>METRIC_NODE: 0x02</span>
                <span>STATUS: [ CALIBRATED ]</span>
              </div>
              <div className="stat-corner-bl"></div>
              <div className="stat-corner-br"></div>
              <div className="stat-icon">🎯</div>
              <div className="stat-value">7</div>
              <div className="stat-label">Total Tracks</div>
            </div>
          </div>
        </section>

        {/* Event Section Toggle */}
        <div className="category-toggle-container">
          <button
            className={`category-btn ${activeCategory === 'technical' ? 'active' : ''}`}
            onClick={() => setActiveCategory('technical')}
          >
            &gt; TECHNICAL_NODES
          </button>
          <button
            className={`category-btn ${activeCategory === 'non-technical' ? 'active' : ''}`}
            onClick={() => setActiveCategory('non-technical')}
          >
            &gt; NON_TECHNICAL_NODES
          </button>
        </div>

        {/* Technical Events */}
        {activeCategory === 'technical' && (
          <div className="fade-in">
            <div className="section-header">
              <h2 className="font-mono">Technical Events</h2>
            </div>
            <div className="events-grid font-mono">
              <div
                className="event-static-card"
                style={{ backgroundImage: 'url(/posters/HackXpress.jpg)' }}
              >
                <div className="event-card-overlay">
                  <h3 className="event-card-name">HACKXPRESS</h3>
                  <p className="event-card-tagline">Showcase cutting edge research in dynamic presentation. Registration fee applies for this event.</p>
                  <Link href="/protocol/paper-presentation" className="event-card-btn">
                    VIEW_PROTOCOL
                  </Link>
                </div>
              </div>
              <div
                className="event-static-card"
                style={{ backgroundImage: 'url(/posters/project-expo.jpg)' }}
              >
                <div className="event-card-overlay">
                  <h3 className="event-card-name">PROJECT EXPO</h3>
                  <p className="event-card-tagline">Unlock your potential; dive into code with your project models. Registration fee applies for this event.</p>
                  <Link href="/protocol/project-expo" className="event-card-btn">
                    VIEW_PROTOCOL
                  </Link>
                </div>
              </div>
              <div
                className="event-static-card"
                style={{ backgroundImage: 'url(/posters/Glitch%20Hunters.jpg)' }}
              >
                <div className="event-card-overlay">
                  <h3 className="event-card-name">GLITCH HUNTERS</h3>
                  <p className="event-card-tagline">Clear paired challenge rounds with speed, logic, and tight team coordination.</p>
                  <Link href="/protocol/duo-leveling" className="event-card-btn">
                    VIEW_PROTOCOL
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Non-Technical Events */}
        {activeCategory === 'non-technical' && (
          <div className="fade-in">
            <div className="section-header">
              <h2 className="font-mono">Non-Technical Events</h2>
            </div>
            <div className="events-grid font-mono">
              <div
                className="event-static-card"
                style={{ backgroundImage: 'url(/posters/Mystique.jpg)' }}
              >
                <div className="event-card-overlay">
                  <h3 className="event-card-name">MYSTIQUE</h3>
                  <p className="event-card-tagline">Unleash your inner detective with creative sparks on campus.</p>
                  <Link href="/protocol/treasure-hunt" className="event-card-btn">
                    VIEW_PROTOCOL
                  </Link>
                </div>
              </div>
              <div
                className="event-static-card"
                style={{ backgroundImage: 'url(/posters/PixelBlend.jpg)' }}
              >
                <div className="event-card-overlay">
                  <h3 className="event-card-name">PIXEL BLEND</h3>
                  <p className="event-card-tagline">Capture the Colour. Create the Collage!</p>
                  <Link href="/protocol/food-frenzy" className="event-card-btn">
                    VIEW_PROTOCOL
                  </Link>
                </div>
              </div>
              <div
                className="event-static-card"
                style={{ backgroundImage: 'url(/posters/Frame%20Flix.jpg)' }}
              >
                <div className="event-card-overlay">
                  <h3 className="event-card-name">FRAME FLIX</h3>
                  <p className="event-card-tagline">Capture. Create. Inspire!</p>
                  <Link href="/protocol/cursed-crown" className="event-card-btn">
                    VIEW_PROTOCOL
                  </Link>
                </div>
              </div>
              <div
                className="event-static-card"
                style={{ backgroundImage: 'url(/posters/Fun%20Frenzy.jpg)' }}
              >
                <div className="event-card-overlay">
                  <h3 className="event-card-name">FUN FRENZY</h3>
                  <p className="event-card-tagline">Clear the IPL quiz, build a legal squad, and battle through online rounds.</p>
                  <Link href="/protocol/auction-arena" className="event-card-btn">
                    VIEW_PROTOCOL
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="page-footer font-mono">
        <div className="page-footer-shell">
          <div className="footer-leadership">
            <div className="footer-leadership-card">
              <div className="footer-leadership-name">Dr.L.Ganesan B.E., M.E., Ph.D.</div>
              <div className="footer-leadership-role">Director</div>
            </div>
            <div className="footer-leadership-card">
              <div className="footer-leadership-name">Dr. S. Rajakarunakaran B.E., M.E., Ph.D.</div>
              <div className="footer-leadership-role">Principal</div>
            </div>
            <div className="footer-leadership-card">
              <div className="footer-leadership-name">Dr. M. Kaliappan B.E., M.E., Ph.D.</div>
              <div className="footer-leadership-role">Prof. &amp; Head Of Department, TPO</div>
            </div>
            <div className="footer-leadership-card">
              <div className="footer-leadership-name">Dr. K. Maharajan B.E., M.E., Ph.D.</div>
              <div className="footer-leadership-role">Organizing Secretary</div>
            </div>
          </div>

          <div className="footer-main-grid">
            <div className="footer-brand-block">
              <div className="footer-brand-mark">
                <Image src="/Collegelogo.png" alt="College logo" width={40} height={42} />
                <div className="footer-brand-copy">
                  Ramco
                  <br />
                  Institute Of Technology
                </div>
              </div>
              <p className="footer-brand-subcopy">
                Department of Artificial Intelligence and Data Science / Rajapalayam
              </p>
              <div className="footer-map-card">
                <a className="footer-map-link" href={campusMapLink} target="_blank" rel="noreferrer">
                  Maps ↗
                </a>
                <iframe
                  className="footer-map-frame"
                  src={campusMapEmbed}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Campus location map"
                />
                <div className="footer-map-meta" />
              </div>
            </div>

            <div className="footer-column">
              <div className="footer-column-title">Faculty Co-ordinators</div>
              <div className="footer-column-list">
                <div className="footer-list-item">
                  Dr. S. Selva Birunda
                  <strong>Contact: +91 82200 82523</strong>
                </div>
                <div className="footer-list-item">
                  Dr. R. Ramana
                  <strong>Contact: +91  75581 31141</strong>
                </div>
                <div className="footer-list-item">
                  Mr. P. Vetrivel
                  <strong>Contact: +91 96002 11610</strong>
                </div>
                <div className="footer-list-item">
                  Mr. R. Muthu Eshwaran
                  <strong>Contact: +91 78453 12367</strong>
                </div>
              </div>
            </div>

            <div className="footer-column">
              <div className="footer-column-title">Student Co-ordinators</div>
              <div className="footer-column-list">
                <div className="footer-list-item">
                  Dhipash Hari Dev. M
                  <strong>Contact: +91 75984 79000</strong>
                </div>
                <div className="footer-list-item">
                  Harish Raj. R
                  <strong>Contact: +91 84381 04719</strong>
                </div>
                <div className="footer-list-item">
                  Unni Krishnan. M
                  <strong>Contact: +91 88075 88095</strong>
                </div>
                <div className="footer-list-item">
                  Yogadharshan. S
                  <strong>Contact: +91 63791 35594</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="page-footer-meta">
            <p className="page-footer-kicker">&copy; 2027 Ramco Institute of Technology. All rights reserved.</p>
            <p className="page-footer-credit">Designed by Department of Artificial Intelligence and Data Science</p>
          </div>
        </div>
      </footer>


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
      <div className="modal-content font-mono">
        <button className="close-btn" onClick={onClose}>&larr;</button>
        <h2 className="modal-title font-mono" style={{ paddingLeft: '50px' }}>&gt; ONLINE_REGISTRATION_STATUS</h2>

        <div className="form-section">
          <div className="form-section-title">NOTICE</div>
          <p className="helper-copy">{'// ONLINE REGISTRATION CLOSED ON JANUARY 29, 2027 AT 11:59 PM IST.'}</p>
          <p className="helper-copy">{`// ON-SPOT REGISTRATION IS NOW ACTIVE AT RS. ${ON_SPOT_REGISTRATION_FEE_PER_MEMBER} PER MEMBER, COVERING ALL SELECTED EVENTS.`}</p>
          <div className="status-result-card">
            <p style={{ color: '#ff4d4d', marginBottom: '15px', fontWeight: 'bold' }}>
              ONLINE REGISTRATION CLOSED
            </p>
            <p style={{ color: 'var(--text-main)', lineHeight: 1.7 }}>
              On-spot registration is available now. Visit the registration desk at the venue to complete your team entry.
            </p>
          </div>
          <div className="status-section centered" style={{ marginTop: '18px' }}>
            <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--dim-gray)', marginBottom: '10px' }}>ON-SPOT_DETAILS:</span>
            <p style={{ color: 'var(--neon-accent)', marginBottom: '6px' }}>[ MODE ] ON-SPOT REGISTRATION</p>
            <p style={{ color: 'var(--secondary-accent)', marginBottom: '6px' }}>[ FEE ] RS. {ON_SPOT_REGISTRATION_FEE_PER_MEMBER} PER MEMBER (COVERS ALL SELECTED EVENTS)</p>
            <p style={{ color: 'var(--text-main)', lineHeight: 1.7 }}>[ NOTE ] BRING YOUR TEAM DETAILS AND COMPLETE PAYMENT DIRECTLY AT THE VENUE.</p>
          </div>
          <button className="btn-neon" onClick={onClose} style={{ marginTop: '20px', width: '100%', padding: '15px' }}>
            CLOSE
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
  accommodation_required: boolean;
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
  accommodation_required: boolean;
  payment_id?: string;
  is_ramco_team: boolean;
  team_member_count: number;
  registration_fee_total: number;
}

const TECHNICAL_EVENT_OPTIONS = ['Paper Presentation', 'Project Expo', 'Duo Leveling'];
const NON_TECHNICAL_EVENT_OPTIONS = ['Treasure Hunt', 'Auction Arena', 'Food Frenzy', 'Cursed Crown'];
const CLOSED_NON_TECHNICAL_EVENT_OPTIONS = ['Food Frenzy'];
const RAMCO_COLLEGE_NAME = 'Ramco Institute of Technology';
const LEAD_MEMBER_COUNT = 1; // Member 1 is always present
const MIN_TEAM_MEMBERS = 2;
const MAX_TEAM_MEMBERS = 4;
const REGISTRATION_FEE_PER_MEMBER = 400;

const INITIAL_REG_FORM_DATA: RegFormData = {
  team_name: '', college_name: '', is_ramco_team: false, accommodation_required: false,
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

  const [status, setStatus] = useState<{ loading: boolean; message: string; type: string }>({ loading: false, message: '', type: '' });
  const [qrZoom, setQrZoom] = useState<boolean>(false);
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
  if (formData.non_technical_event.length < 1) missingRequirements.push('At least 1 Non-Technical Event');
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
      setStatus({ loading: false, message: 'ERR: Member 1 college ID is required.', type: 'error' });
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
    if (formData.non_technical_event.length < 1) {
      setStatus({ loading: false, message: 'ERR: Select at least 1 Non-Technical Event.', type: 'error' });
      return;
    }
    if (formData.non_technical_event.some((event) => CLOSED_NON_TECHNICAL_EVENT_OPTIONS.includes(event))) {
      setStatus({
        loading: false,
        message: 'ERR: Food Frenzy registration is closed. Please choose another event.',
        type: 'error',
      });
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
        accommodation_required: formData.accommodation_required,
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
        accommodation_required: formData.accommodation_required,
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
          <button className="close-btn font-mono" onClick={onClose}>&larr;</button>
          <h2 className="modal-title font-mono" style={{ paddingLeft: '50px' }}>&gt; INITIALIZE_TEAM_REGISTRATION</h2>

          <form onSubmit={submit} className="font-mono">
            <div className="form-section">
              <div className="form-section-title">TEAM_PROFILE</div>
              <p className="helper-copy">{'// TEAM_SIZE_RULE: MINIMUM 2 MEMBERS, MAXIMUM 4 MEMBERS PER TEAM. NODES 01 AND 02 ARE MANDATORY; NODES 03 AND 04 ARE OPTIONAL.'}</p>
              <p className="helper-copy">{'// ID_CARD_RULE: EVERY TEAM MEMBER MUST UPLOAD A PHOTO OF THEIR COLLEGE ID CARD.'}</p>
              <div className="form-grid">
                <div className="form-group">
                  <label>TEAM_NAME_ID *</label>
                  <input type="text" className="form-control" name="team_name" placeholder="Alpha_Team_X" value={formData.team_name} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>COLLEGE_ORIGIN *</label>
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
                  <span className="selection-option-text">FROM_RAMCO_INSTITUTE_OF_TECHNOLOGY (FEE_WAIVER)</span>
                </label>
                <p className="ramco-toggle-help">
                  {'// ENABLE THIS IF YOUR TEAM IS FROM RAMCO INSTITUTE OF TECHNOLOGY TO SKIP PAYMENT DETAILS.'}
                </p>
              </div>
              <div className="ramco-toggle-wrap">
                <label className={`selection-option tech ramco-toggle-label ${formData.accommodation_required ? 'is-selected' : ''}`}>
                  <input
                    type="checkbox"
                    name="accommodation_required"
                    checked={formData.accommodation_required}
                    onChange={handleChange}
                    className="selection-checkbox tech"
                  />
                  <span className="selection-option-text">ACCOMMODATION_REQUIRED_FOR_TEAM</span>
                </label>
                <p className="ramco-toggle-help">
                  {'// ENABLE THIS IF YOUR TEAM REQUIRES ACCOMMODATION SUPPORT FROM THE ORGANIZERS.'}
                </p>
              </div>
            </div>

            <div className="form-section">
              <div className="form-section-title">NODE_01_COMMANDER</div>
              <div className="form-grid">
                <div className="form-group"><label>FULL_NAME *</label><input type="text" className="form-control" name="member_1_name" placeholder="John Doe" value={formData.member_1_name} onChange={handleChange} required /></div>
                <div className="form-group"><label>COLLEGE_ID *</label><input type="text" className="form-control" name="member_1_college_id" placeholder="ID_9901" value={formData.member_1_college_id} onChange={handleChange} required /></div>
                <div className="form-group"><label>EMAIL_ADDRESS *</label><input type="email" className="form-control" name="member_1_email" placeholder="commander@mail.com" value={formData.member_1_email} onChange={handleChange} required /></div>
                <div className="form-group"><label>CONTACT_LINE *</label><input type="tel" className="form-control" name="member_1_phone" placeholder="+91 XXXX..." value={formData.member_1_phone} onChange={handleChange} required /></div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}><label>ID_CARD_UPLOAD *</label><input type="file" className="form-control" name="member_1_id_card" accept="image/jpeg,image/png,image/webp" onChange={handleIdCardFile(0)} required /></div>
              </div>
            </div>

            <div className="form-section">
              <div className="form-section-title">NODE_02_OPERATIVE</div>
              <p className="helper-copy">{'// REQUIRED_MEMBER_RULE: ALL FIELDS BELOW ARE REQUIRED. NODE 03 REQUIRES NODE 02.'}</p>
              <div className="form-grid">
                <div className="form-group"><label>FULL_NAME *</label><input type="text" className="form-control" name="member_2_name" placeholder="Jane Doe" value={formData.member_2_name} onChange={handleChange} required /></div>
                <div className="form-group"><label>COLLEGE_ID *</label><input type="text" className="form-control" name="member_2_college_id" placeholder="ID_9902" value={formData.member_2_college_id} onChange={handleChange} required /></div>
                <div className="form-group"><label>EMAIL_ADDRESS *</label><input type="email" className="form-control" name="member_2_email" placeholder="operative@mail.com" value={formData.member_2_email} onChange={handleChange} required /></div>
                <div className="form-group"><label>CONTACT_LINE *</label><input type="tel" className="form-control" name="member_2_phone" placeholder="+91 XXXX..." value={formData.member_2_phone} onChange={handleChange} required /></div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}><label>ID_CARD_UPLOAD *</label><input type="file" className="form-control" name="member_2_id_card" accept="image/jpeg,image/png,image/webp" onChange={handleIdCardFile(1)} required /></div>
              </div>
            </div>

            <div className="form-section">
              <div className="form-section-title">NODE_03_SUPPORT (OPTIONAL)</div>
              <p className="helper-copy">{'// OPTIONAL_MEMBER_RULE: IF YOU ADD NODE 03, ALL FIELDS BELOW BECOME REQUIRED. NODE 03 CAN BE ADDED ONLY AFTER COMPLETING NODE 02.'}</p>
              <div className="form-grid">
                <div className="form-group"><label>FULL_NAME</label><input type="text" className="form-control" name="member_3_name" placeholder="Support Member" value={formData.member_3_name} onChange={handleChange} /></div>
                <div className="form-group"><label>COLLEGE_ID</label><input type="text" className="form-control" name="member_3_college_id" placeholder="ID_9903" value={formData.member_3_college_id} onChange={handleChange} /></div>
                <div className="form-group"><label>EMAIL_ADDRESS</label><input type="email" className="form-control" name="member_3_email" placeholder="support@mail.com" value={formData.member_3_email} onChange={handleChange} /></div>
                <div className="form-group"><label>CONTACT_LINE</label><input type="tel" className="form-control" name="member_3_phone" placeholder="+91 XXXX..." value={formData.member_3_phone} onChange={handleChange} /></div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}><label>ID_CARD_UPLOAD (required if added)</label><input type="file" className="form-control" name="member_3_id_card" accept="image/jpeg,image/png,image/webp" onChange={handleIdCardFile(2)} required={memberStates[2].started} /></div>
              </div>
            </div>

            <div className="form-section">
              <div className="form-section-title">NODE_04_ANALYST (OPTIONAL)</div>
              <p className="helper-copy">{'// OPTIONAL_MEMBER_RULE: NODE 04 CAN BE ADDED ONLY AFTER COMPLETING NODE 03.'}</p>
              <div className="form-grid">
                <div className="form-group"><label>FULL_NAME</label><input type="text" className="form-control" name="member_4_name" placeholder="Analyst Member" value={formData.member_4_name} onChange={handleChange} /></div>
                <div className="form-group"><label>COLLEGE_ID</label><input type="text" className="form-control" name="member_4_college_id" placeholder="ID_9904" value={formData.member_4_college_id} onChange={handleChange} /></div>
                <div className="form-group"><label>EMAIL_ADDRESS</label><input type="email" className="form-control" name="member_4_email" placeholder="analyst@mail.com" value={formData.member_4_email} onChange={handleChange} /></div>
                <div className="form-group"><label>CONTACT_LINE</label><input type="tel" className="form-control" name="member_4_phone" placeholder="+91 XXXX..." value={formData.member_4_phone} onChange={handleChange} /></div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}><label>ID_CARD_UPLOAD (required if added)</label><input type="file" className="form-control" name="member_4_id_card" accept="image/jpeg,image/png,image/webp" onChange={handleIdCardFile(3)} required={memberStates[3].started} /></div>
              </div>
            </div>

            <div className="form-section">
              <div className="form-section-title">EVENT_PROTOCOLS</div>
              <p className="helper-copy">{'// EVENT_SELECTION_RULE: SELECT ONLY 1 TECHNICAL EVENT. YOU CAN SELECT 1 OR MORE NON-TECHNICAL EVENTS.'}</p>
              <p className="helper-copy">{'// PAYMENT_RULE: REGISTRATION FEE IS RS. 400 PER MEMBER AND COVERS ALL SELECTED EVENTS. CASH PRIZES ARE PROVIDED ONLY FOR TECHNICAL EVENTS.'}</p>

              {/* Technical Events — choose exactly 1 */}
              <label className="selection-group-label tech">TECHNICAL EVENTS (choose 1)</label>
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
                      <span className="selection-option-text">{ev}</span>
                    </label>
                  );
                })}
              </div>

              {/* Non-Technical Events — choose 1 or more */}
              <label className="selection-group-label non-tech">NON-TECHNICAL EVENTS (choose 1 or more)</label>
              <div className="selection-grid">
                {NON_TECHNICAL_EVENT_OPTIONS.map((ev) => {
                  const checked = formData.non_technical_event.includes(ev);
                  const isClosed = CLOSED_NON_TECHNICAL_EVENT_OPTIONS.includes(ev);
                  return (
                    <label
                      key={ev}
                      className={`selection-option non-tech ${checked ? 'is-selected' : ''} ${isClosed ? 'is-disabled' : ''}`}
                      style={isClosed ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
                    >
                      <input
                        type="checkbox"
                        name="non_technical_event"
                        checked={checked}
                        disabled={isClosed}
                        onChange={() =>
                          setFormData((prev) =>
                            isClosed ? prev : { ...prev, non_technical_event: toggleOption(prev.non_technical_event, ev) }
                          )
                        }
                        className="selection-checkbox non-tech"
                      />
                      <span className="selection-option-text">
                        {ev}
                        {isClosed ? ' (Registration Closed)' : ''}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {formData.is_ramco_team ? (
              <div className="form-section">
                <div className="form-section-title">PAYMENT_AUTHORIZATION</div>
                <div className="payment-panel">
                  <div className="payment-panel-copy">
                    <p className="payment-fee">ENTRY_FEE: WAIVED FOR RAMCO INSTITUTE OF TECHNOLOGY</p>
                    <div className="payment-total-box">
                      <span className="payment-total-label">TOTAL_PAYABLE</span>
                      <span className="payment-total-amount">Rs. 0</span>
                      <span className="payment-total-breakdown">Fee waived for {previewTeamMemberCount} member(s)</span>
                    </div>
                    <p className="payment-note">
                      Payment screenshot and transaction ID are not required for Ramco teams.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="form-section">
                <div className="form-section-title">PAYMENT_AUTHORIZATION</div>
                <div className="payment-panel">
                  <div className="payment-qr-trigger" style={{ cursor: 'zoom-in', transition: '0.3s' }} onClick={() => setQrZoom(true)}>
                    <Image
                      src="/payment-qr.jpeg"
                      alt="QR"
                      width={140}
                      height={140}
                      className="payment-qr-image"
                      style={{ border: '2px solid var(--neon-accent)', borderRadius: '12px' }}
                    />
                  </div>
                  <div className="payment-panel-copy">
                    <p className="payment-fee">ENTRY_FEE: Rs. {REGISTRATION_FEE_PER_MEMBER} per member</p>
                    <div className="payment-total-box">
                      <span className="payment-total-label">TOTAL_PAYABLE</span>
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
                      Pay from single account for the entire team. <br />
                      <span>{'// Click image to expand'}</span>
                    </p>
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label>TRANSACTION_HASH_ID *</label>
                    <input type="text" className="form-control" name="payment_id" placeholder="UTR / Ref No." value={formData.payment_id} onChange={handleChange} required={paymentRequired} />
                  </div>
                  <div className="form-group">
                    <label>AUTHENTICATION_PROOF_UPLOAD *</label>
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

            <button type="submit" className="btn-neon" style={{ width: '100%', padding: '20px', fontSize: '1.1rem', borderRadius: '12px' }} disabled={status.loading || !canSubmit}>
              {status.loading ? '_SYNCING_DATA...' : 'TRANSMIT_REGISTRATION_DATA'}
            </button>
            {!canSubmit && !status.loading && (
              <p className="helper-copy" style={{ marginTop: '12px' }}>
                {`// COMPLETE ALL REQUIRED ITEMS TO ENABLE SUBMIT: ${missingRequirements.join(', ').toUpperCase()}`}
              </p>
            )}
          </form>
        </div>
      </div>

      {qrZoom && paymentRequired && (
        <div className="qr-expanded" onClick={() => setQrZoom(false)}>
          <Image src="/payment-qr.jpeg" alt="Zoomed QR" width={400} height={400} />
        </div>
      )}

      {successSummary && (
        <div className="success-popup-overlay" onClick={handleSuccessPopupClose}>
          <div className="success-popup-card font-mono" onClick={(e) => e.stopPropagation()}>
            <button className="success-popup-close" onClick={handleSuccessPopupClose}>
              CLOSE
            </button>
            <div className="success-popup-copy">
              <p className="success-popup-tag">Transmission Complete</p>
              <h3 className="success-popup-title">DATA_TRANSMISSION_SUCCESS: Registration saved!</h3>
              <p className="success-popup-subtitle">
                Your registration has been stored successfully. Close this popup to return to the main page and refresh the base.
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
                <strong>{successSummary.technical_event.join(', ')}</strong>
              </div>
              <div className="success-popup-item">
                <span>Non-Technical</span>
                <strong>{successSummary.non_technical_event.join(', ')}</strong>
              </div>
              <div className="success-popup-item">
                <span>Accommodation</span>
                <strong>{successSummary.accommodation_required ? 'Required' : 'Not Required'}</strong>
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
              CLOSE AND REFRESH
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
      <div className="modal-content font-mono">
        <button className="close-btn" onClick={onClose}>&larr;</button>
        <h2 className="modal-title font-mono" style={{ paddingLeft: '50px' }}>&gt; VERIFY_REGISTRY_STATUS</h2>

        <div className="form-section">
          {!submitted ? (
            <form onSubmit={checkStatus}>
              <div className="form-section-title">SECURITY_CHALLENGE</div>
              <p className="helper-copy">{'// ENTER THE EXACT SAME TEAM NAME USED DURING REGISTRATION TO CHECK VERIFICATION STATUS.'}</p>
              <div className="form-group">
                <label>TEAM_NAME *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Alpha_Team_X"
                  value={teamName}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setTeamName(e.target.value)}
                  required
                />
              </div>
              {!submitted && <p style={{ color: '#ff4d4d', marginBottom: '15px', fontWeight: 'bold', fontSize: '0.9rem' }}></p>}
              <button type="submit" className="btn-neon" style={{ width: '100%', padding: '15px' }}>
                INITIATE_STATUS_QUERY
              </button>
            </form>
          ) : result === undefined ? (
            <p style={{ color: 'var(--neon-accent)' }}>_QUERYING_CORE_NODES...</p>
          ) : result === null ? (
            <div>
              <p style={{ color: '#ff4d4d', marginBottom: '15px', fontWeight: 'bold' }}>!! NO RECORD FOUND FOR: {submitted}</p>
              <button className="btn-outline" onClick={() => setSubmitted('')} style={{ marginTop: '20px', width: '100%', padding: '12px' }}>
                BACK_TO_QUERY
              </button>
            </div>
          ) : (
            <div>
              <div className="form-section-title">RECORD_RETRIEVED</div>
              <div className="status-result-card">
                <p style={{ marginBottom: '12px' }}><span style={{ color: 'var(--neon-accent)', fontWeight: 800 }}>[ TEAM_ID ]</span> {result.team_name}</p>
                <p style={{ marginBottom: '12px' }}><span style={{ color: 'var(--neon-accent)', fontWeight: 800 }}>[ COLLEGE ]</span> {result.college_name}</p>
                <p style={{ marginBottom: '12px' }}><span style={{ color: 'var(--neon-accent)', fontWeight: 800 }}>[ REGISTRATION_MODE ]</span> {isOnSpotRegistration ? 'ON-SPOT' : 'ONLINE'}</p>
                <p style={{ marginBottom: '12px' }}><span style={{ color: 'var(--neon-accent)', fontWeight: 800 }}>[ ACCOMMODATION ]</span> {result.accommodation_required ? 'Required' : 'Not Required'}</p>
                <p style={{ marginTop: '20px', marginBottom: '8px' }}>
                  <span style={{ color: 'var(--neon-accent)', fontWeight: 800 }}>[ TEAM_SIZE ]</span> {registeredMembers.length} MEMBERS REGISTERED
                </p>
                <div className="status-section">
                  {registeredMembers.map((member) => (
                    <p key={member.label} style={{ marginBottom: '8px' }}>
                      <span style={{ color: 'var(--dim-gray)', fontSize: '0.8rem' }}>{member.label}:</span> {member.name}
                      <br />
                      <span style={{ color: 'var(--dim-gray)', fontSize: '0.72rem' }}>EMAIL:</span> {member.email}
                    </p>
                  ))}
                </div>
                <div className="status-section centered">
                  <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--dim-gray)', marginBottom: '10px' }}>EVENTS:</span>
                  <p style={{ color: 'var(--neon-accent)', marginBottom: '6px' }}>[T] {(result.technical_event ?? []).join(', ')}</p>
                  <p style={{ color: 'var(--secondary-accent)' }}>[N] {(result.non_technical_event ?? []).join(', ')}</p>
                </div>
                <div className="status-section centered">
                  <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--dim-gray)', marginBottom: '10px' }}>PAYMENT_STATUS:</span>
                  <div className={`status-chip ${paymentStatus?.tone ?? 'pending'}`}>
                    {paymentStatus?.label ?? 'PENDING'}
                  </div>
                </div>
                <div className="status-section centered">
                  <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--dim-gray)', marginBottom: '10px' }}>FEE_SUMMARY:</span>
                  <p style={{ color: 'var(--neon-accent)', marginBottom: '6px' }}>
                    [ PER_MEMBER ] {typeof resultFeePerMember === 'number' ? `RS. ${resultFeePerMember}` : `RS. ${isOnSpotRegistration ? ON_SPOT_REGISTRATION_FEE_PER_MEMBER : 0}`}
                  </p>
                  <p style={{ color: 'var(--secondary-accent)' }}>
                    [ TOTAL ] {typeof resultRegistrationFeeTotal === 'number' ? `RS. ${resultRegistrationFeeTotal}` : 'PENDING'}
                  </p>
                </div>
              </div>
              <button className="btn-outline" onClick={() => setSubmitted('')} style={{ marginTop: '20px', width: '100%', padding: '12px' }}>
                BACK_TO_QUERY
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

