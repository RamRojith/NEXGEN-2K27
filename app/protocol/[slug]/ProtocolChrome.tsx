'use client';

import type { ReactNode } from 'react';

import MatrixRain from '@/app/components/NeuralNetworkBackground';

import styles from './page.module.css';

type ProtocolChromeProps = {
  children: ReactNode;
};

export default function ProtocolChrome({ children }: ProtocolChromeProps) {
  return (
    <>
      <style jsx global>{`
        html {
          background-color: #020817;
        }

        body {
          background-color: #020817;
          color: #ffffff;
          overflow-x: hidden;
          font-family: "Inter", sans-serif;
        }
      `}</style>

      <MatrixRain bright={false} opacity={0.85} />

      <div className={styles.tickerWrapper}>
        <div className={styles.tickerTrack}>
          {[...Array(6)].map((_, index) => (
            <span key={index} className={styles.tickerItem}>
              ID CARD MANDATORY &bull; DISCIPLINE REQUIRED &bull; JAN 29, 2027
            </span>
          ))}
        </div>
      </div>

      {children}
    </>
  );
}
