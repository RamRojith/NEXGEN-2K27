'use client';

import React from 'react';
import { motion, Variants } from 'framer-motion';

interface DetailItem {
  icon: string;
  title: string;
  subtitle: string;
}

const Hero: React.FC = () => {
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.3,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { y: 30, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring', stiffness: 100, damping: 10 },
    },
  };

  const details: DetailItem[] = [
    { icon: '🚀', title: 'April 9, 2026', subtitle: 'Event Date' },
    { icon: '👥', title: 'Team Size: 2-4', subtitle: 'Collaborate' },
    { icon: '🎟️', title: '₹400/Head', subtitle: 'Registration' },
  ];

  return (
    <section className="relative min-h-screen flex items-center justify-center text-center px-4 pt-20 pb-10 overflow-hidden">
      <motion.div
        className="glass-card max-w-4xl w-full p-8 md:p-14 relative z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        style={{ border: '1px solid rgba(139, 92, 246, 0.3)', boxShadow: '0 0 40px rgba(139, 92, 246, 0.15)' }}
      >
        <motion.div
          variants={itemVariants}
          className="inline-block mb-4 px-4 py-1 rounded-full border border-[var(--secondary-accent)] bg-blue-50 shadow-sm"
        >
          <span className="text-[var(--secondary-accent)] font-semibold text-sm tracking-widest uppercase">
            The Intelligent Era
          </span>
        </motion.div>

        <motion.h1
          variants={itemVariants}
          className="text-gradient font-black tracking-tight"
          style={{ fontSize: 'clamp(4rem, 8vw, 7rem)', lineHeight: '1.1', marginBottom: '1rem', textShadow: '0 10px 30px rgba(79, 70, 229, 0.15)' }}
        >
          NEXGEN AI<br />2K27
        </motion.h1>

        <motion.p
          variants={itemVariants}
          className="text-xl md:text-2xl text-[var(--text-muted)] font-light max-w-2xl mx-auto mb-10"
        >
          National Level Technical Symposium by the Department of Artificial Intelligence and Data Science.
        </motion.p>

        <motion.div
          variants={itemVariants}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12"
        >
          {details.map((detail, idx) => (
            <div
              key={idx}
              className="bg-white/80 backdrop-blur-md rounded-2xl p-6 border border-[rgba(0,0,0,0.05)] shadow-sm hover:border-[var(--secondary-accent)] hover:shadow-md transition-all duration-300 group"
            >
              <span className="text-3xl block mb-2 group-hover:scale-110 transition-transform duration-300">
                {detail.icon}
              </span>
              <strong className="block text-lg text-[var(--text-color)] mb-1">{detail.title}</strong>
              <span className="text-sm text-[var(--text-muted)] uppercase tracking-wider font-semibold">
                {detail.subtitle}
              </span>
            </div>
          ))}
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="flex flex-col sm:flex-row items-center justify-center gap-6"
        >
          <button
            className="btn-primary w-full sm:w-auto text-lg px-10 py-4"
            onClick={() => {
              const el = document.getElementById('registration-section');
              if (el) {
                const y = el.getBoundingClientRect().top + window.scrollY - 100;
                window.scrollTo({ top: y, behavior: 'smooth' });
              }
            }}
          >
            Register Now
          </button>
          <button
            className="btn-secondary w-full sm:w-auto text-lg px-10 py-4"
            onClick={() => {
              const el = document.getElementById('events-section');
              if (el) {
                const y = el.getBoundingClientRect().top + window.scrollY - 100;
                window.scrollTo({ top: y, behavior: 'smooth' });
              }
            }}
          >
            Explore Events
          </button>
        </motion.div>
      </motion.div>
    </section>
  );
};

export default Hero;
