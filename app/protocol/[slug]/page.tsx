import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import type { EventCoordinator, EventProtocol, ProtocolRule } from '@/lib/event-protocols';
import { JUDGE_DECISION_NOTE, eventProtocols, getEventProtocol } from '@/lib/event-protocols';

import BrochurePreview from './BrochurePreview';
import ProtocolChrome from './ProtocolChrome';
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
      title: 'Protocol Not Found | NEXGEN AI 2K27',
    };
  }

  return {
    title: `${protocol.title} Protocol | NEXGEN AI 2K27`,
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
  // Events whose rules are all plain sentences keep the original three-column layout.
  const usesPlainRuleLayout =
    !protocol.ruleSections && protocol.rules.every((rule) => typeof rule === 'string');
  const ruleGroups = splitIntoBalancedGroups(ruleSections[0]?.rules ?? [], 3);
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
      ? {
          key: 'student-incharge',
          title: 'Student Co-ordinators',
          coordinators: studentIncharges,
          variant: 'lead' as const,
        }
      : null,
    studentCoordinators.length > 0
      ? {
          key: 'student-coordinators',
          title: 'Student Co-ordinators',
          coordinators: studentCoordinators,
          variant: 'default' as const,
        }
      : null,
    facultyIncharges.length > 0
      ? {
          key: 'faculty-incharge',
          title: 'Faculty Co-ordinators',
          coordinators: facultyIncharges,
          variant: 'faculty' as const,
        }
      : null,
    ...otherCoordinatorGroups.map((group) => ({
      key: group.role,
      title: getCoordinatorLabel(group.role),
      coordinators: group.coordinators,
      variant: 'default' as const,
    })),
  ].filter((group): group is NonNullable<typeof group> => group !== null);
  const brochureImage = resolveBrochureImage(protocol);

  return (
    <ProtocolChrome>
      <main className={styles.page}>
        <div className={styles.container}>
          <div className={styles.navRow}>
            <Link href="/" className={styles.backLink}>
              Back to Home
            </Link>
          </div>

          <section className={styles.hero}>
            <p className={styles.heroTagline}>{`// ${protocol.category} Event Protocol`}</p>
            <h1 className={styles.heroTitle}>{protocol.title}</h1>
            <p className={styles.heroSubtitle}>{protocol.tagline}</p>
            <div className={styles.organization}>
              <p>
                Hosted by <strong>Ramco Institute of Technology</strong>, Rajapalayam.
              </p>
              <p>
                Department of <strong>Artificial Intelligence and Data Science</strong>.
              </p>
            </div>
          </section>

          <section className={styles.terminalGrid}>
            <SnapshotCard label="Event Overview" value={protocol.format} />
            <SnapshotCard label="Team Size" value={protocol.teamSize} />
          </section>

          <section className={styles.brochureSection}>
            <div className={styles.brochureCard}>
              <div className={styles.brochureCopy}>
                <p className={styles.brochureKicker}>Event Brochure</p>
                <h2 className={styles.brochureTitle}>{protocol.title}</h2>
                <p className={styles.brochureSubtitle}>
                  The event brochure below is loaded directly from the image path configured in
                  `event-protocols.ts`.
                </p>
              </div>

              <BrochurePreview brochureImage={brochureImage} title={protocol.title} />
            </div>
          </section>

          <section className={styles.instructionSection}>
            <div className={styles.instructionContent}>
              <h2 className={styles.sectionTitle}>System Protocols</h2>

              <div className={styles.cards}>
                <ProtocolSurfaceCard
                  code="PRO-01"
                  status="RULESET"
                  icon={<RulesIcon />}
                  section="Rules"
                  title="Rules of the Event"
                  subtitle="Read the event instructions carefully before participating."
                >
                  {usesPlainRuleLayout ? (
                    <div className={styles.ruleColumns}>
                      {ruleGroups.map((rules, groupIndex) => {
                        const startIndex = ruleGroups
                          .slice(0, groupIndex)
                          .reduce((count, currentGroup) => count + currentGroup.length, 0);

                        return (
                          <div key={`rule-column-${groupIndex}`} className={styles.ruleColumn}>
                            <ol className={styles.ruleList}>
                              {rules.map((rule, index) => (
                                <li key={`PRO-01-${startIndex + index}`} className={styles.ruleItem}>
                                  <span className={styles.ruleIndex}>
                                    {String(startIndex + index + 1).padStart(2, "0")}
                                  </span>
                                  <RuleContent rule={rule} />
                                </li>
                              ))}
                            </ol>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className={styles.ruleSections}>
                      {ruleSections.map((section, sectionIndex) => (
                        <div key={`rule-section-${sectionIndex}`} className={styles.ruleSection}>
                          {section.title ? <h3 className={styles.ruleSectionTitle}>{section.title}</h3> : null}
                          <ol className={styles.ruleGrid}>
                            {section.rules.map((rule, index) => (
                              <li key={`rule-${sectionIndex}-${index}`} className={styles.ruleItem}>
                                <span className={styles.ruleIndex}>{String(index + 1).padStart(2, "0")}</span>
                                <RuleContent rule={rule} />
                              </li>
                            ))}
                          </ol>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className={styles.ruleNote}>
                    <span className={styles.ruleNoteLabel}>{JUDGE_DECISION_NOTE.label}:</span>{' '}
                    <span className={styles.ruleNoteValue}>{JUDGE_DECISION_NOTE.value}</span>
                  </p>
                </ProtocolSurfaceCard>

                <ProtocolSurfaceCard
                  code="PRO-02"
                  status="SYNCED"
                  icon={<CoordinatorIcon />}
                  section="Co-ordinators"
                  title="Co-ordinator Details"
                  subtitle="Primary event contacts arranged by Student Co-ordinators and Faculty Co-ordinators."
                >
                  {coordinatorEntries.length > 0 ? (
                    <div className={styles.coordinatorColumns}>
                      {orderedCoordinatorGroups.map((group) => (
                        <div key={group.key} className={styles.coordinatorGroup}>
                          <div className={styles.coordinatorGroupHeader}>
                            <h3 className={styles.coordinatorGroupTitle}>{group.title}</h3>
                            <span className={styles.groupCount}>
                              {String(group.coordinators.length).padStart(2, '0')}
                            </span>
                          </div>
                          <div className={styles.groupStack}>
                            {group.coordinators.map((coordinator, index) => (
                              <CoordinatorCard
                                key={`${group.key}-${coordinator.name}-${index}`}
                                coordinator={coordinator}
                                variant={group.variant}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className={styles.aboutText}>Coordinator details will be updated soon.</p>
                  )}
                </ProtocolSurfaceCard>
              </div>
            </div>
          </section>
        </div>
      </main>
    </ProtocolChrome>
  );
}

function SnapshotCard({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.terminalCard}>
      <div className={styles.terminalLabel}>{label}</div>
      <div className={styles.terminalValue}>{value}</div>
    </div>
  );
}

function ProtocolSurfaceCard({
  code,
  status,
  icon,
  section,
  title,
  subtitle,
  children,
}: {
  code: string;
  status: string;
  icon: ReactNode;
  section: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <article className={styles.card}>
      <div className={styles.cardScanLine} />
      <div className={styles.cardTopBar}>
        <span>{code}</span>
        <span>{`STATUS: ${status}`}</span>
      </div>

      <div className={styles.cardLead}>
        <div className={styles.cardIcon}>{icon}</div>
        <div className={styles.cardHeader}>
          <p className={styles.cardSection}>{section}</p>
          <h2 className={styles.cardTitle}>{title}</h2>
          <p className={styles.cardSubtitle}>{subtitle}</p>
        </div>
      </div>

      <div className={styles.cardBody}>{children}</div>
    </article>
  );
}

function CoordinatorCard({
  coordinator,
  variant = 'default',
}: {
  coordinator: EventCoordinator;
  variant?: 'default' | 'lead' | 'faculty';
}) {
  const cardClassName =
    variant === 'lead'
      ? `${styles.coordinatorCard} ${styles.coordinatorCardLead}`
      : variant === 'faculty'
        ? `${styles.coordinatorCard} ${styles.coordinatorCardFaculty}`
        : styles.coordinatorCard;

  return (
    <div className={cardClassName}>
      <p className={styles.coordinatorRole}>{getCoordinatorLabel(coordinator.role)}</p>
      <p className={styles.coordinatorName}>{coordinator.name}</p>
      {coordinator.contact ? (
        <a href={`tel:${coordinator.contact}`} className={styles.coordinatorContact}>
          {coordinator.contact}
        </a>
      ) : (
        <p className={styles.coordinatorMeta}></p>
      )}
    </div>
  );
}

function RulesIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <polyline points="9 11 12 14 22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  );
}

function CoordinatorIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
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

function splitIntoBalancedGroups<T>(items: T[], preferredGroupCount: number) {
  const groupCount = Math.max(1, Math.min(preferredGroupCount, items.length));
  const baseSize = Math.floor(items.length / groupCount);
  const extraItems = items.length % groupCount;
  const groups: T[][] = [];
  let startIndex = 0;

  for (let groupIndex = 0; groupIndex < groupCount; groupIndex += 1) {
    const currentSize = baseSize + (groupIndex < extraItems ? 1 : 0);
    groups.push(items.slice(startIndex, startIndex + currentSize));
    startIndex += currentSize;
  }

  return groups;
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
