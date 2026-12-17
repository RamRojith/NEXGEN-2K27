'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useEffect } from 'react';

import styles from './page.module.css';

type BrochurePreviewProps = {
  brochureImage: string;
  title: string;
};

export default function BrochurePreview({ brochureImage, title }: BrochurePreviewProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        className={styles.brochureFrameButton}
        onClick={() => setIsOpen(true)}
        aria-label={`Open full brochure for ${title}`}
      >
        <div className={styles.brochureFrame}>
          <Image
            src={brochureImage}
            alt={`${title} brochure`}
            fill
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 1200px) 1100px, (min-width: 768px) 90vw, 100vw"
            className={styles.brochureImage}
          />
        </div>
      </button>

      {isOpen && (
        <div className={styles.brochureModalOverlay} onClick={() => setIsOpen(false)}>
          <button
            type="button"
            className={styles.brochureModalClose}
            onClick={() => setIsOpen(false)}
          >
            Close
          </button>
          <div className={styles.brochureModalImageWrap} onClick={(event) => event.stopPropagation()}>
            <Image
              src={brochureImage}
              alt={`${title} brochure full view`}
              fill
              sizes="100vw"
              className={styles.brochureImage}
            />
          </div>
        </div>
      )}
    </>
  );
}
