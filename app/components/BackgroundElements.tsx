'use client';

import React from 'react';
import { motion } from 'framer-motion';

const BackgroundElements: React.FC = () => {
  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden -z-10 pointer-events-none bg-[var(--bg-color)]">
      {/* Grid overlay */}
      <div
        className="absolute inset-0 z-0 opacity-[0.05]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%230f172a' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}
      />

      {/* Animated glowing orbs */}
      <motion.div
        animate={{
          x: [0, 100, 0, -100, 0],
          y: [0, -100, 100, -50, 0],
          scale: [1, 1.2, 1, 0.8, 1],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="absolute top-[20%] left-[20%] w-[40vw] h-[40vw] rounded-full mix-blend-multiply filter blur-[100px] opacity-[0.15]"
        style={{ background: 'var(--primary-accent)' }}
      />

      <motion.div
        animate={{
          x: [0, -150, 0, 150, 0],
          y: [0, 150, -100, 50, 0],
          scale: [1, 1.5, 0.8, 1.2, 1],
        }}
        transition={{
          duration: 25,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="absolute top-[40%] right-[10%] w-[35vw] h-[35vw] rounded-full mix-blend-multiply filter blur-[120px] opacity-[0.1]"
        style={{ background: 'var(--secondary-accent)' }}
      />

      <motion.div
        animate={{
          x: [0, 100, -100, 50, 0],
          y: [0, 50, 150, -50, 0],
          scale: [1, 0.9, 1.3, 0.9, 1],
        }}
        transition={{
          duration: 30,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="absolute -bottom-[10%] left-[30%] w-[45vw] h-[45vw] rounded-full mix-blend-multiply filter blur-[130px] opacity-[0.1]"
        style={{ background: 'var(--tertiary-accent)' }}
      />
    </div>
  );
};

export default BackgroundElements;
