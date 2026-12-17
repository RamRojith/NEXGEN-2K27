'use client';

import React from 'react';
import { motion, Variants } from 'framer-motion';

interface Event {
  id: number;
  title: string;
  description: string;
  type: string;
  icon: string;
}

const events: Event[] = [
  { id: 1, title: 'Paper Presentation', description: 'Present innovative ideas in AI and emerging tech.', type: 'Technical', icon: '\u270f\ufe0f' },
  { id: 2, title: 'Project Expo', description: 'Showcase your project journal and working models.', type: 'Technical', icon: '\ud83d\udca1' },
  { id: 3, title: 'Duo Leveling', description: 'Level up through paired challenge rounds that reward logic and coordination.', type: 'Technical', icon: '\ud83c\udfae' },
  { id: 4, title: 'Pixel Craft 2050', description: 'Craft engaging interfaces and user journeys with strong visual storytelling.', type: 'Technical', icon: '\ud83c\udfa8' },
  { id: 5, title: 'Treasure Hunt', description: 'Find cryptic clues hidden across the physical campus.', type: 'Non-Technical', icon: '\ud83d\udd0d' },
  { id: 6, title: 'Food Frenzy ', description: 'Take on the no-expression challenge with unpredictable food combinations.', type: 'Non-Technical', icon: '\ud83c\udf4b' },
  { id: 7, title: 'Cursed Crown ', description: 'Claim the crown through sharp strategy, patience, and disciplined board control.', type: 'Non-Technical', icon: '\u265f\ufe0f' },
  { id: 8, title: 'Auction Arena ', description: 'Clear the IPL quiz, manage your purse, and build the strongest squad for the finals.', type: 'Non-Technical', icon: '\ud83d\udcb0' },
];

const EventsGrid: React.FC = () => {
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const cardVariants: Variants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring', stiffness: 100 },
    },
  };

  return (
    <section id="events-section" className="section-container">
      <motion.div
        initial={{ y: -30, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ duration: 0.6 }}
      >
        <h2 className="section-title text-gradient inline-block relative left-1/2 transform -translate-x-1/2">
          Events Overview
        </h2>
      </motion.div>

      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-100px' }}
      >
        {events.map((event) => {
          const isTech = event.type === 'Technical';
          return (
            <motion.div
              key={event.id}
              variants={cardVariants}
              whileHover={{ y: -10, scale: 1.02 }}
              className="glass-card p-8 relative overflow-hidden group border border-[rgba(0,0,0,0.05)] cursor-pointer bg-white"
            >
              <div
                className="absolute -top-[50px] -right-[50px] w-[150px] h-[150px] rounded-full blur-[60px] opacity-0 group-hover:opacity-40 transition-opacity duration-500"
                style={{ background: isTech ? 'var(--primary-accent)' : 'var(--secondary-accent)' }}
              />

              <span
                style={{
                  position: 'absolute', top: '20px', right: '20px',
                  fontSize: '0.75rem', padding: '6px 14px',
                  borderRadius: '30px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px',
                  background: isTech ? 'rgba(139, 92, 246, 0.1)' : 'rgba(6, 182, 212, 0.1)',
                  color: isTech ? 'var(--primary-accent)' : 'var(--secondary-accent)',
                  border: `1px solid ${isTech ? 'rgba(139, 92, 246, 0.3)' : 'rgba(6, 182, 212, 0.3)'}`,
                }}
              >
                {event.type}
              </span>

              <div className="text-4xl mb-6 relative z-10">{event.icon}</div>
              <h3 className="text-2xl font-bold mb-3 text-[var(--text-color)] relative z-10 leading-tight">{event.title}</h3>
              <p className="text-[var(--text-muted)] leading-relaxed relative z-10">{event.description}</p>

              <div className="mt-6 pt-6 border-t border-[rgba(0,0,0,0.05)] relative z-10 flex items-center text-sm font-semibold text-[var(--text-muted)] group-hover:text-[var(--primary-accent)] transition-colors duration-300">
                Explore Detail <span className="ml-2 transform group-hover:translate-x-2 transition-transform duration-300">&rarr;</span>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </section>
  );
};

export default EventsGrid;
