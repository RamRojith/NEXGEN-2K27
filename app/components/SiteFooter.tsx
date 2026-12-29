import Image from 'next/image';
import Link from 'next/link';

const LEADERSHIP: Array<[string, string]> = [
  ['Dr.L.Ganesan B.E., M.E., Ph.D.', 'Director'],
  ['Dr. S. Rajakarunakaran B.E., M.E., Ph.D.', 'Principal'],
  ['Dr. M. Kaliappan B.E., M.E., Ph.D.', 'Prof. & Head Of Department, TPO'],
  ['Dr. K. Maharajan B.E., M.E., Ph.D.', 'Organizing Secretary'],
];

const COORDINATORS: Array<{ title: string; people: Array<[string, string]> }> = [
  {
    title: 'Faculty co-ordinators',
    people: [
      ['Dr. S. Selva Birunda', '+91 82200 82523'],
      ['Dr. R. Ramana', '+91 75581 31141'],
      ['Mr. P. Vetrivel', '+91 96002 11610'],
      ['Mr. R. Muthu Eshwaran', '+91 78453 12367'],
    ],
  },
  {
    title: 'Student co-ordinators',
    people: [
      ['Dhipash Hari Dev. M', '+91 75984 79000'],
      ['Harish Raj. R', '+91 84381 04719'],
      ['Unni Krishnan. M', '+91 88075 88095'],
      ['Yogadharshan. S', '+91 63791 35594'],
    ],
  },
];

const CAMPUS_MAP_QUERY = 'Ramco Institute of Technology AI&DS FGJ7+VP Rajapalayam, Tamil Nadu, India';
const CAMPUS_MAP_EMBED = `https://www.google.com/maps?q=${encodeURIComponent(CAMPUS_MAP_QUERY)}&z=16&output=embed`;
const CAMPUS_MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CAMPUS_MAP_QUERY)}`;

export default function SiteFooter() {
  return (
    <footer className="nx-footer" id="contact">
      <div className="nx-footer-shell">
        <div className="nx-leadership">
          {LEADERSHIP.map(([name, role]) => (
            <div key={name}>
              <div className="nx-leadership-name">{name}</div>
              <div className="nx-leadership-role">{role}</div>
            </div>
          ))}
        </div>

        <div className="nx-footer-grid">
          <div className="nx-footer-brand-block">
            <div className="nx-footer-brand">
              <Image src="/Collegelogo.png" alt="College logo" width={40} height={48} />
              <div className="nx-footer-brand-copy">Ramco Institute<br />of Technology</div>
            </div>
            <p className="nx-footer-sub">Department of Artificial Intelligence and Data Science, Rajapalayam</p>
            <div className="nx-map">
              <a className="nx-map-link" href={CAMPUS_MAP_LINK} target="_blank" rel="noreferrer">
                Open in Maps
              </a>
              <iframe
                src={CAMPUS_MAP_EMBED}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Campus location map"
              />
            </div>
          </div>

          {COORDINATORS.map((group) => (
            <div key={group.title}>
              <h2 className="nx-footer-title">{group.title}</h2>
              <div className="nx-footer-list">
                {group.people.map(([name, phone]) => (
                  <div key={name} className="nx-footer-person">
                    {name}
                    <a href={`tel:${phone.replace(/\s+/g, '')}`}>{phone}</a>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="nx-footer-meta">
          <p>&copy; 2027 Ramco Institute of Technology. All rights reserved.</p>
          <div className="nx-footer-meta-actions">
            <p>Designed by Department of Artificial Intelligence and Data Science</p>
            <Link href="/admin" className="nx-footer-admin">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
