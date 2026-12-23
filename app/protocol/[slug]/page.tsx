import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import Image from 'next/image';

import type { EventCoordinator, EventProtocol, ProtocolRule } from '@/lib/event-protocols';
import { JUDGE_DECISION_NOTE, eventProtocols, getEventProtocol } from '@/lib/event-protocols';

import BrochurePreview from './BrochurePreview';
import SiteNav from '@/app/components/SiteNav';
import SiteFooter from '@/app/components/SiteFooter';
import DecodeText from '@/app/components/DecodeText';
import DotGrid from '@/app/components/DotGrid';
import EventTape from '@/app/components/EventTape';
import styles from './page.module.css';

type ProtocolPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

// Old event page addresses forward to the current ones, so shared links keep working.
const OLD_EVENT_SLUGS = new Map<string, string>([
  ['paper-presentation', 'hackxpress'],
  ['duo-leveling', 'glitch-hunters'],
  ['treasure-hunt', 'mystique'],
  ['food-frenzy', 'pixel-blend'],
  ['cursed-crown', 'frame-flix'],
  ['auction-arena', 'fun-frenzy'],
  ['ipl-auction', 'fun-frenzy'],
  ['chess-tournament', 'frame-flix'],
  ['problem-solving', 'glitch-hunters'],
  ['weird-food', 'pixel-blend'],
]);

export async function generateStaticParams() {
  return eventProtocols.map((protocol) => ({ slug: protocol.slug }));
}

export async function generateMetadata({ params }: ProtocolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const normalizedSlug = OLD_EVENT_SLUGS.get(slug) ?? slug;
  const protocol = getEventProtocol(normalizedSlug);

  if (!protocol) {
    return {
      title: 'Event Not Found | NEXGEN AI 2K27',
    };
  }

  return {
    title: `${protocol.title} Rules and Details | NEXGEN AI 2K27`,
    description: protocol.about,
  };
}

export default async function ProtocolPage({ params }: ProtocolPageProps) {
  const { slug } = await params;

  const currentSlug = OLD_EVENT_SLUGS.get(slug);
  if (currentSlug) {
    redirect(`/protocol/${currentSlug}`);
  }

  const protocol = getEventProtocol(slug);

  if (!protocol) {
    notFound();
  }

  const ruleSections = [
    ...(protocol.rules.length > 0 ? [{ title: '', rules: protocol.rules }] : []),
    ...(protocol.ruleSections ?? []),
  ];
  const coordinatorEntries = [...protocol.studentCoordinators, ...protocol.staffCoordinators].filter(
    (coordinator) => coordinator.name.trim().length > 0
  );
  const studentIncharges = getCoordinatorsByRole(coordinatorEntries, 'Student Incharge');
  const studentCoordinators = getCoordinatorsByRole(coordinatorEntries, 'Student Coordinator');
  const facultyIncharges = getCoordinatorsByRole(coordinatorEntries, 'Faculty Incharge');
  const otherCoordinatorGroups = groupCoordinatorsByRole(
    coordinatorEntries.filter(
      (coordinator) =>
        coordinator.role !== 'Student Incharge' &&
        coordinator.role !== 'Student Coordinator' &&
        coordinator.role !== 'Faculty Incharge'
    )
  );
  const orderedCoordinatorGroups = [
    studentIncharges.length > 0
      ? { key: 'student-incharge', title: 'Student Co-ordinators', coordinators: studentIncharges }
      : null,
    studentCoordinators.length > 0
      ? { key: 'student-coordinators', title: 'Student Co-ordinators', coordinators: studentCoordinators }
      : null,
    facultyIncharges.length > 0
      ? { key: 'faculty-incharge', title: 'Faculty Co-ordinators', coordinators: facultyIncharges }
      : null,
    ...otherCoordinatorGroups.map((group) => ({
      key: group.role,
      title: getCoordinatorLabel(group.role),
      coordinators: group.coordinators,
    })),
  ].filter((group): group is NonNullable<typeof group> => group !== null);
  const brochureImage = resolveBrochureImage(protocol);
  const otherEvents = eventProtocols.filter((event) => event.slug !== protocol.slug);

  return (
    <div className="nx">
      <SiteNav />
      <main className={styles.page}>
        <DotGrid className={styles.heroDots} dotSize={4} gap={22} baseColor="#DCD6F5" activeColor="#4F35D6" proximity={130} fade={0.7} clickShock={false} />
        <div className="nx-container">
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/#events">Events</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{protocol.title}</span>
          </nav>

          <section className={styles.hero}>
            <div className={styles.heroCopy}>
              <div className={styles.chips}>
                <span className="nx-chip">{protocol.category} event</span>
                {protocol.category === 'Technical' && <span className="nx-chip is-amber">₹8,000 prizes</span>}
              </div>
              <h1 className={styles.title}>{protocol.title}</h1>
              <p className={styles.tagline}>{protocol.tagline}</p>
              <p className={styles.about}>{protocol.about}</p>
              <div className={styles.actions}>
                <Link href="/?register=1" className="btn-neon">Register your team</Link>
                <Link href="/#events" className="btn-outline">All events</Link>
              </div>
            </div>
            <div className={`${styles.poster} nx-reveal`}>
              <BrochurePreview brochureImage={brochureImage} title={protocol.title} />
              <p className={styles.posterHint}>Select the poster to view it full size.</p>
            </div>
          </section>

          <dl className={`${styles.facts} nx-reveal`}>
            <div><dt>Event overview</dt><dd>{protocol.format}</dd></div>
            <div><dt>Team size</dt><dd>{protocol.teamSize}</dd></div>
            <div><dt>Venue</dt><dd>{protocol.venue}</dd></div>
            <div><dt>Date</dt><dd>29 January 2027, reporting 9:00 AM</dd></div>
          </dl>

          <section className={styles.section} aria-labelledby="rules-heading">
            <div className={styles.sectionHead}>
              <h2 id="rules-heading" className="nx-heading"><DecodeText text="Rules" /></h2>
              <p className="nx-lead">Read the event instructions carefully before participating.</p>
            </div>
            <div className={styles.ruleSections}>
              {ruleSections.map((section, sectionIndex) => (
                <div key={`rule-section-${sectionIndex}`}>
                  {section.title ? <h3 className={styles.ruleSectionTitle}>{section.title}</h3> : null}
                  <ol className={styles.ruleList}>
                    {section.rules.map((rule, index) => (
                      <li key={`rule-${sectionIndex}-${index}`} className={`${styles.ruleItem} nx-reveal`}>
                        <span className={styles.ruleIndex}>{index + 1}</span>
                        <RuleContent rule={rule} />
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
            <p className={`${styles.ruleNote} nx-reveal`}>
              <strong>{JUDGE_DECISION_NOTE.label}:</strong> {JUDGE_DECISION_NOTE.value}
            </p>
          </section>

          <section className={styles.section} aria-labelledby="coordinators-heading">
            <div className={styles.sectionHead}>
              <h2 id="coordinators-heading" className="nx-heading"><DecodeText text="Co-ordinators" /></h2>
              <p className="nx-lead">The people running {protocol.title} on the day.</p>
            </div>
            {coordinatorEntries.length > 0 ? (
              <div className={styles.coordinatorGroups}>
                {orderedCoordinatorGroups.map((group) => (
                  <div key={group.key}>
                    <h3 className={styles.groupTitle}>{group.title}</h3>
                    <div className={styles.people}>
                      {group.coordinators.map((coordinator, index) => (
                        <div key={`${group.key}-${coordinator.name}-${index}`} className={`${styles.person} nx-reveal`}>
                          <p className={styles.personName}>{coordinator.name}</p>
                          {coordinator.contact ? (
                            <a href={`tel:${coordinator.contact.replace(/\s+/g, '')}`} className={styles.personPhone}>
                              {coordinator.contact}
                            </a>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="nx-lead">Coordinator details will be updated soon.</p>
            )}
          </section>

          <section className={styles.section} aria-labelledby="more-heading">
            <div className={styles.sectionHead}>
              <h2 id="more-heading" className="nx-heading"><DecodeText text="More events" /></h2>
            </div>
            <div className={styles.moreGrid}>
              {otherEvents.map((event) => (
                <Link key={event.slug} href={`/protocol/${event.slug}`} className={`${styles.moreCard} nx-reveal`}>
                  <span className={styles.moreThumb}>
                    <Image src={resolveBrochureImage(event)} alt="" fill sizes="96px" />
                  </span>
                  <span>
                    <strong>{event.title}</strong>
                    <small>{event.category}</small>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>
        <EventTape />
      </main>
      <SiteFooter />
    </div>
  );
}

function RuleContent({ rule }: { rule: ProtocolRule }) {
  if (typeof rule === 'string') {
    return <p className={styles.ruleText}>{rule}</p>;
  }

  return (
    <div className={styles.ruleBody}>
      <p className={styles.ruleTitle}>{rule.title}</p>
      {rule.description ? <p className={styles.ruleText}>{rule.description}</p> : null}
      {rule.details && rule.details.length > 0 ? (
        <ul className={styles.ruleDetails}>
          {rule.details.map((detail) => {
            const separatorIndex = detail.indexOf(':');
            const label = separatorIndex > 0 ? detail.slice(0, separatorIndex) : '';
            const value = separatorIndex > 0 ? detail.slice(separatorIndex + 1).trim() : detail;

            return (
              <li key={detail} className={styles.ruleDetail}>
                {label ? <span className={styles.ruleDetailLabel}>{label}</span> : null}
                <span className={styles.ruleDetailValue}>{value}</span>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/** Display label for a coordinator role, using the "Co-ordinators" wording. */
function getCoordinatorLabel(role: string) {
  if (role === 'Faculty Incharge' || role === 'Faculty Coordinator') return 'Faculty Co-ordinators';
  if (role === 'Student Incharge' || role === 'Student Coordinator') return 'Student Co-ordinators';
  return role;
}

function groupCoordinatorsByRole(coordinators: EventCoordinator[]) {
  const grouped = new Map<string, EventCoordinator[]>();

  for (const coordinator of coordinators) {
    const currentGroup = grouped.get(coordinator.role) ?? [];
    currentGroup.push(coordinator);
    grouped.set(coordinator.role, currentGroup);
  }

  return Array.from(grouped, ([role, groupedCoordinators]) => ({
    role,
    coordinators: groupedCoordinators,
  }));
}

function getCoordinatorsByRole(coordinators: EventCoordinator[], role: string) {
  return coordinators.filter((coordinator) => coordinator.role === role);
}

function resolveBrochureImage(protocol: EventProtocol) {
  return normalizeImageSrc(protocol.image);
}

function normalizeImageSrc(src: string) {
  const value = src.trim();
  if (!value) return '/posters/HackXpress.jpg';
  if (value.startsWith('/')) return value;
  if (/^https?:\/\//i.test(value)) return value;

  const slashNormalized = value.replace(/\\/g, '/');
  const publicPath = '/public/';
  const publicIndex = slashNormalized.toLowerCase().indexOf(publicPath);

  if (publicIndex >= 0) {
    const fromPublic = slashNormalized.slice(publicIndex + '/public'.length);
    return fromPublic.startsWith('/') ? fromPublic : `/${fromPublic}`;
  }

  return `/${slashNormalized.replace(/^\/+/, '')}`;
}
