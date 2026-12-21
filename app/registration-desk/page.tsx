'use client';
'use client';

import Image from 'next/image';
import { type ChangeEvent, type FormEvent, useEffect, useMemo, useState } from 'react';
import { useConvex, useMutation } from 'convex/react';
import { ConvexError } from 'convex/values';
import { api } from '@/convex/_generated/api';
import { getEventDisplayName } from '@/lib/event-protocols';
import { sha256 } from '@/lib/sha256';

type DeskForm = {
  team_name: string;
  college_name: string;
  is_ramco_team: boolean;
  accommodation_required: boolean;
  payment_id: string;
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
};

const SESSION_KEY = 'nexgen_registration_desk_session';
const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please log in again.';

type DeskSession = { token: string; email: string };

function readDeskSession(): DeskSession | null {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SESSION_KEY) || '') as Partial<DeskSession>;
    return typeof parsed.token === 'string' && typeof parsed.email === 'string' ? { token: parsed.token, email: parsed.email } : null;
  } catch {
    return null;
  }
}

function getDeskErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ConvexError && typeof error.data === 'string') return error.data;
  return error instanceof Error ? error.message : fallback;
}
const DESK_EMAIL = 'registration@nexgenai.com';
const RAMCO_COLLEGE_NAME = 'Ramco Institute of Technology';
const ON_SPOT_FEE_PER_MEMBER = 450;
const TECH_EVENTS = ['Paper Presentation', 'Project Expo', 'Duo Leveling'];
const NONTECH_EVENTS = ['Treasure Hunt', 'Food Frenzy', 'Cursed Crown', 'Auction Arena'];

const INITIAL_FORM: DeskForm = {
  team_name: '',
  college_name: '',
  is_ramco_team: false,
  accommodation_required: false,
  payment_id: '',
  member_1_name: '',
  member_1_college_id: '',
  member_1_email: '',
  member_1_phone: '',
  member_2_name: '',
  member_2_college_id: '',
  member_2_email: '',
  member_2_phone: '',
  member_3_name: '',
  member_3_college_id: '',
  member_3_email: '',
  member_3_phone: '',
  member_4_name: '',
  member_4_college_id: '',
  member_4_email: '',
  member_4_phone: '',
  technical_event: [],
  non_technical_event: [],
  optional_events: [],
};

const toggleOption = (current: string[], value: string) =>
  current.includes(value) ? current.filter((item) => item !== value) : [...current, value];

const memberBlockComplete = (values: string[]) => values.every((value) => value.trim().length > 0);

function DeskStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;700&display=swap');
      .desk-shell { min-height: 100vh; color: #f8fafc; font-family: 'Inter', sans-serif; background:
        radial-gradient(circle at top right, rgba(6,38,124,0.22), transparent 28%),
        radial-gradient(circle at bottom left, rgba(0,229,255,0.14), transparent 26%),
        linear-gradient(180deg, #040913 0%, #09142c 100%); }
      .desk-shell * { box-sizing: border-box; }
      .desk-mono { font-family: 'JetBrains Mono', monospace; }
      .desk-container { width: min(1780px, calc(100vw - 24px)); max-width: none; margin: 0 auto; padding: 14px 12px 20px; }
      .desk-card, .desk-topbar {
        border: 1px solid rgba(116,231,255,0.22);
        background: rgba(10,18,44,0.84);
        border-radius: 24px;
        box-shadow: 0 20px 60px rgba(0,0,0,0.28);
      }
      .desk-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 18px 20px;
        margin-bottom: 16px;
      }
      .desk-layout { display: grid; grid-template-columns: minmax(0, 1.75fr) minmax(420px, 1fr); gap: 16px; min-height: calc(100vh - 108px); }
      .desk-card { padding: 20px; }
      .desk-form-card, .desk-sidebar-stack { min-height: 0; }
      .desk-scroll { height: 100%; overflow: auto; }
      .desk-kicker { color: #00e5ff; font-size: 11px; letter-spacing: .16em; text-transform: uppercase; font-weight: 700; }
      .desk-title { font-size: clamp(1.9rem, 3vw, 2.8rem); font-weight: 900; line-height: 1.02; margin: 10px 0; }
      .desk-copy { color: #94a3b8; line-height: 1.7; }
      .desk-section { margin-top: 14px; padding: 16px; border: 1px solid rgba(255,255,255,0.06); border-radius: 18px; background: rgba(255,255,255,0.03); }
      .desk-section-title { margin: 0 0 10px; color: #00e5ff; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; }
      .desk-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .desk-duo-grid { display: grid; grid-template-columns: 1.1fr .9fr; gap: 14px; align-items: start; }
      .desk-member-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      .desk-member-card { padding: 14px; border-radius: 16px; border: 1px solid rgba(255,255,255,0.05); background: rgba(4,11,31,0.36); }
      .desk-member-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
      .desk-member-badge { display: inline-flex; align-items: center; padding: 5px 10px; border-radius: 999px; border: 1px solid rgba(116,231,255,0.2); color: #74e7ff; font-size: 11px; }
      .desk-field label { display: block; color: #74e7ff; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; margin-bottom: 8px; }
      .desk-input {
        width: 100%;
        padding: 12px 13px;
        border-radius: 14px;
        border: 1px solid rgba(255,255,255,0.08);
        background: rgba(15,24,52,0.96) !important;
        color: #f8fafc !important;
        -webkit-text-fill-color: #f8fafc !important;
        caret-color: #00e5ff;
        color-scheme: dark;
        appearance: none;
        -webkit-appearance: none;
        outline: none;
        transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
      }
      .desk-input::placeholder { color: rgba(148,163,184,0.72); }
      .desk-input:hover { background: rgba(18,29,62,0.98) !important; }
      .desk-input:focus {
        border-color: #00e5ff;
        background: rgba(18,29,62,0.98) !important;
        box-shadow: 0 0 0 3px rgba(0,229,255,0.08);
      }
      .desk-input[readonly] {
        color: #dbeafe !important;
        -webkit-text-fill-color: #dbeafe !important;
        background: rgba(22,35,68,0.96) !important;
        border-color: rgba(116,231,255,0.16);
      }
      .desk-input:-webkit-autofill,
      .desk-input:-webkit-autofill:hover,
      .desk-input:-webkit-autofill:focus,
      .desk-input:-webkit-autofill:active {
        -webkit-text-fill-color: #f8fafc !important;
        caret-color: #00e5ff;
        -webkit-box-shadow: 0 0 0 1000px rgba(15,24,52,0.96) inset !important;
        box-shadow: 0 0 0 1000px rgba(15,24,52,0.96) inset !important;
        background-clip: content-box !important;
        transition: background-color 9999s ease-out 0s;
      }
      .desk-input:-moz-autofill {
        box-shadow: 0 0 0 1000px rgba(15,24,52,0.96) inset !important;
        -moz-text-fill-color: #f8fafc;
        caret-color: #00e5ff;
      }
      .desk-chip-row, .desk-action-row { display: flex; gap: 10px; flex-wrap: wrap; }
      .desk-chip, .desk-button {
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,0.08);
        background: rgba(255,255,255,0.03);
        color: #cbd5e1;
        padding: 9px 13px;
        font-weight: 700;
        cursor: pointer;
      }
      .desk-chip[data-active='true'] {
        color: #00e5ff;
        border-color: #00e5ff;
        background: rgba(0,229,255,0.08);
      }
      .desk-button {
        color: #f8fafc;
        background: linear-gradient(135deg, rgba(0,229,255,0.18), rgba(6,38,124,0.24));
      }
      .desk-button:disabled { opacity: .65; cursor: not-allowed; }
      .desk-status { margin-top: 14px; padding: 13px 15px; border-radius: 14px; border: 1px solid rgba(255,255,255,0.08); }
      .desk-status.err { color: #ff4d6d; border-color: rgba(255,77,109,0.24); background: rgba(255,77,109,0.08); }
      .desk-status.ok { color: #00e5ff; border-color: rgba(0,229,255,0.24); background: rgba(0,229,255,0.08); }
      .desk-metric { font-size: 32px; font-weight: 900; letter-spacing: -.05em; margin-top: 10px; }
      .desk-small { margin-top: 8px; color: #94a3b8; font-size: 12px; line-height: 1.65; }
      .desk-payment {
        display: grid;
        grid-template-columns: 132px minmax(0, 1fr);
        gap: 14px;
        align-items: center;
      }
      .desk-qr-shell {
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 10px;
        border-radius: 18px;
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(116,231,255,0.14);
        cursor: zoom-in;
        transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease;
      }
      .desk-qr-shell:hover { transform: translateY(-1px); border-color: rgba(0,229,255,0.28); box-shadow: 0 10px 24px rgba(0,0,0,0.22); }
      .desk-qr {
        width: 130px;
        height: 130px;
        border-radius: 14px;
        border: 2px solid rgba(116,231,255,0.35);
      }
      .desk-qr-overlay {
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: rgba(2, 6, 23, 0.9);
        backdrop-filter: blur(10px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
      }
      .desk-qr-modal {
        width: min(92vw, 520px);
        border-radius: 24px;
        border: 1px solid rgba(116,231,255,0.22);
        background: rgba(10,18,44,0.98);
        box-shadow: 0 24px 70px rgba(0,0,0,0.36);
        padding: 22px;
      }
      .desk-qr-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        margin-bottom: 16px;
      }
      .desk-qr-image-large {
        width: min(100%, 360px);
        height: auto;
        display: block;
        margin: 0 auto;
        border-radius: 20px;
        border: 2px solid rgba(116,231,255,0.35);
      }
      .desk-sidebar-stack { display: grid; gap: 14px; grid-auto-rows: min-content; }
      .desk-sidebar-top { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
      .desk-sticky { position: sticky; top: 14px; }
      .desk-login-shell {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .desk-login-card { width: 100%; max-width: 540px; }
      @media (max-width: 1380px) { .desk-layout { grid-template-columns: minmax(0, 1.45fr) minmax(360px, .95fr); } }
      @media (max-width: 1180px) { .desk-layout, .desk-duo-grid, .desk-sidebar-top { grid-template-columns: 1fr; min-height: auto; } .desk-scroll { height: auto; overflow: visible; } .desk-sticky { position: static; } }
      @media (max-width: 980px) { .desk-grid, .desk-payment, .desk-member-grid { grid-template-columns: 1fr; } .desk-container { width: min(100%, calc(100vw - 20px)); } }
    `}</style>
  );
}

function DeskField({
  label,
  name,
  value,
  onChange,
  required = false,
  type = 'text',
  placeholder,
  readOnly = false,
}: {
  label: string;
  name: keyof DeskForm;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
  type?: string;
  placeholder?: string;
  readOnly?: boolean;
}) {
  return (
    <div className="desk-field">
      <label className="desk-mono">{label}{required ? ' *' : ''}</label>
      <input
        className="desk-input"
        name={name}
        value={value}
        onChange={onChange}
        type={type}
        placeholder={placeholder}
        readOnly={readOnly}
      />
    </div>
  );
}

export default function RegistrationDeskPage() {
  const convex = useConvex();
  const ensureDesk = useMutation(api.registrations.ensureRegistrationDeskAccount);
  const submitOnSpot = useMutation(api.registrations.submitOnSpotRegistration);
  const [ready, setReady] = useState(false);
  const [bootError, setBootError] = useState('');
  const [session, setSession] = useState<DeskSession | null>(null);
  const sessionEmail = session?.email ?? '';
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [form, setForm] = useState<DeskForm>(INITIAL_FORM);
  const [qrPopupOpen, setQrPopupOpen] = useState(false);
  const [status, setStatus] = useState<{ type: '' | 'err' | 'ok'; message: string; loading: boolean }>({
    type: '',
    message: '',
    loading: false,
  });
  const [lastSaved, setLastSaved] = useState<{ team: string; college: string; members: number; total: number; paymentId?: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        await ensureDesk({});
        // Keep a saved login only if the server still accepts its session token.
        const saved = readDeskSession();
        const valid = saved ? await convex.query(api.registrations.validateStaffSession, { token: saved.token, role: 'desk' }) : null;
        if (!valid) window.localStorage.removeItem(SESSION_KEY);
        if (!cancelled) {
          setSession(valid && saved ? saved : null);
          setReady(true);
        }
      } catch (error) {
        if (!cancelled) {
          setBootError(error instanceof Error ? error.message : 'Failed to prepare registration desk account.');
          setReady(true);
        }
      }
    })();
    return () => { cancelled = true; };
  }, [convex, ensureDesk]);

  const preview = useMemo(() => {
    const member2 = memberBlockComplete([form.member_2_name, form.member_2_college_id, form.member_2_email, form.member_2_phone]);
    const member3 = memberBlockComplete([form.member_3_name, form.member_3_college_id, form.member_3_email, form.member_3_phone]);
    const member4 = memberBlockComplete([form.member_4_name, form.member_4_college_id, form.member_4_email, form.member_4_phone]);
    const members = 1 + (member2 ? 1 : 0) + (member3 ? 1 : 0) + (member4 ? 1 : 0);
    return { member2, member3, member4, members, total: form.is_ramco_team ? 0 : members * ON_SPOT_FEE_PER_MEMBER };
  }, [form]);

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = event.target;
    if (type === 'checkbox') {
      setForm((prev) => ({
        ...prev,
        [name]: checked,
        ...(name === 'is_ramco_team' && checked ? { college_name: RAMCO_COLLEGE_NAME, payment_id: '' } : {}),
      }));
      return;
    }
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const account = await convex.mutation(api.registrations.registrationDeskLogin, {
        email: DESK_EMAIL,
        password_hash: await sha256(password),
      });
      if (!account) {
        setLoginError('Invalid registration desk password.');
        return;
      }
      const nextSession = { token: account.token, email: account.email };
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
      setSession(nextSession);
      setPassword('');
    } catch {
      setLoginError('Login failed. Please try again.');
    } finally {
      setLoggingIn(false);
    }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus({ type: '', message: '', loading: false });

    const member2Fields = [form.member_2_name, form.member_2_college_id, form.member_2_email, form.member_2_phone].map((value) => value.trim());
    const member3Fields = [form.member_3_name, form.member_3_college_id, form.member_3_email, form.member_3_phone].map((value) => value.trim());
    const member4Fields = [form.member_4_name, form.member_4_college_id, form.member_4_email, form.member_4_phone].map((value) => value.trim());

    if (!form.team_name.trim()) return setStatus({ type: 'err', message: 'Team name is required.', loading: false });
    if (!form.is_ramco_team && !form.college_name.trim()) return setStatus({ type: 'err', message: 'College name is required.', loading: false });
    if (![form.member_1_name, form.member_1_college_id, form.member_1_email, form.member_1_phone].every((value) => value.trim()))
      return setStatus({ type: 'err', message: 'Member 1 must include name, college ID, email, and phone.', loading: false });
    if (!preview.member2) return setStatus({ type: 'err', message: 'Team size must be between 2 and 4 members. Member 2 must include name, college ID, email, and phone.', loading: false });
    if (member3Fields.filter(Boolean).length > 0 && !preview.member3) return setStatus({ type: 'err', message: 'Member 3 details are incomplete.', loading: false });
    if (member4Fields.filter(Boolean).length > 0 && !preview.member4) return setStatus({ type: 'err', message: 'Member 4 details are incomplete.', loading: false });
    if (preview.member3 && !preview.member2) return setStatus({ type: 'err', message: 'Add Member 2 before Member 3.', loading: false });
    if (preview.member4 && !preview.member3) return setStatus({ type: 'err', message: 'Add Member 3 before Member 4.', loading: false });
    if (!form.is_ramco_team && !form.payment_id.trim()) return setStatus({ type: 'err', message: 'Transaction ID is required after scan-and-pay.', loading: false });
    if (form.technical_event.length !== 1)
      return setStatus({ type: 'err', message: 'Select exactly 1 Technical Event.', loading: false });
    if (form.non_technical_event.length < 1)
      return setStatus({ type: 'err', message: 'Select at least 1 Non-Technical Event.', loading: false });

    setStatus({ type: '', message: 'Saving on-spot registration...', loading: true });
    try {
      const college = form.is_ramco_team ? RAMCO_COLLEGE_NAME : form.college_name.trim();
      const paymentId = form.is_ramco_team ? undefined : form.payment_id.trim();
      await submitOnSpot({
        token: session?.token ?? '',
        team_name: form.team_name.trim(),
        college_name: college,
        accommodation_required: form.accommodation_required,
        is_ramco_team: form.is_ramco_team,
        transaction_hash_id: paymentId,
        member_1_name: form.member_1_name.trim(),
        member_1_college_id: form.member_1_college_id.trim(),
        member_1_email: form.member_1_email.trim(),
        member_1_phone: form.member_1_phone.trim(),
        member_2_name: preview.member2 ? member2Fields[0] : undefined,
        member_2_college_id: preview.member2 ? member2Fields[1] : undefined,
        member_2_email: preview.member2 ? member2Fields[2] : undefined,
        member_2_phone: preview.member2 ? member2Fields[3] : undefined,
        member_3_name: preview.member3 ? member3Fields[0] : undefined,
        member_3_college_id: preview.member3 ? member3Fields[1] : undefined,
        member_3_email: preview.member3 ? member3Fields[2] : undefined,
        member_3_phone: preview.member3 ? member3Fields[3] : undefined,
        member_4_name: preview.member4 ? member4Fields[0] : undefined,
        member_4_college_id: preview.member4 ? member4Fields[1] : undefined,
        member_4_email: preview.member4 ? member4Fields[2] : undefined,
        member_4_phone: preview.member4 ? member4Fields[3] : undefined,
        technical_event: form.technical_event,
        non_technical_event: form.non_technical_event,
        optional_events: form.optional_events,
      });

      setLastSaved({
        team: form.team_name.trim(),
        college,
        members: preview.members,
        total: preview.total,
        paymentId,
      });
      setForm(INITIAL_FORM);
      setStatus({ type: 'ok', message: 'On-spot team saved successfully with payment details.', loading: false });
    } catch (error) {
      const message = getDeskErrorMessage(error, 'Failed to save team.');
      if (message === SESSION_EXPIRED_MESSAGE) {
        window.localStorage.removeItem(SESSION_KEY);
        setSession(null);
        setLoginError(message);
      }
      setStatus({ type: 'err', message, loading: false });
    }
  };

  if (!ready) {
    return (
      <div className="desk-shell">
        <DeskStyles />
        <div className="desk-login-shell">
          <div className="desk-card desk-login-card">
            <div className="desk-kicker desk-mono">REGISTRATION DESK</div>
            <h1 className="desk-title">Preparing desk console.</h1>
            <p className="desk-copy">Connecting to Convex and validating the desk account.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!sessionEmail) {
    return (
      <div className="desk-shell">
        <DeskStyles />
        <div className="desk-login-shell">
          <form className="desk-card desk-login-card" onSubmit={login}>
            <div className="desk-kicker desk-mono">REGISTRATION DESK</div>
            <h1 className="desk-title">Log in to register walk-in teams.</h1>
            <p className="desk-copy">This page uses the registration desk account stored in the database.</p>
            <div className="desk-section">
              <DeskField label="Desk Email" name="team_name" value={DESK_EMAIL} onChange={() => undefined} readOnly />
              <div style={{ height: 12 }} />
              <div className="desk-field">
                <label className="desk-mono">Password</label>
                <input
                  className="desk-input"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                />
              </div>
            </div>
            {(loginError || bootError) && <div className="desk-status err">{loginError || bootError}</div>}
            <div className="desk-action-row" style={{ marginTop: 18 }}>
              <button className="desk-button desk-mono" type="submit" disabled={loggingIn}>
                {loggingIn ? 'AUTHENTICATING...' : 'ENTER DESK CONSOLE'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="desk-shell">
      <DeskStyles />
      <div className="desk-container">
        <div className="desk-topbar">
          <div>
            <div className="desk-kicker desk-mono">REGISTRATION DESK</div>
            <div style={{ fontWeight: 800, fontSize: 22, marginTop: 6 }}>On-Spot Registration Console</div>
          </div>
          <div className="desk-action-row">
            <span className="desk-chip desk-mono" data-active="true">{sessionEmail}</span>
            <button
              className="desk-button desk-mono"
              type="button"
              onClick={() => {
                if (session) void convex.mutation(api.registrations.logoutSession, { token: session.token }).catch(() => undefined);
                window.localStorage.removeItem(SESSION_KEY);
                setSession(null);
              }}
            >
              LOG OUT
            </button>
          </div>
        </div>

        <div className="desk-layout">
          <form className="desk-card desk-form-card desk-scroll" onSubmit={save}>
            <div className="desk-kicker desk-mono">WALK-IN ENTRY</div>
            <h1 className="desk-title">Register a team from the desk.</h1>
            <p className="desk-copy">Teams created here are stored with <span className="desk-mono">on_spot = true</span> in Convex.</p>

            <div className="desk-section">
              <h3 className="desk-section-title desk-mono">Team Profile</h3>
              <div className="desk-grid">
                <DeskField label="Team Name" name="team_name" value={form.team_name} onChange={handleInput} required placeholder="Alpha_Team_X" />
                <DeskField
                  label="College"
                  name="college_name"
                  value={form.is_ramco_team ? RAMCO_COLLEGE_NAME : form.college_name}
                  onChange={handleInput}
                  required
                  placeholder="Institute Name"
                  readOnly={form.is_ramco_team}
                />
              </div>
              <div className="desk-action-row" style={{ marginTop: 14 }}>
                <button className="desk-chip desk-mono" type="button" data-active={form.is_ramco_team !== true} onClick={() => setForm((prev) => ({ ...prev, is_ramco_team: false, college_name: prev.college_name === RAMCO_COLLEGE_NAME ? '' : prev.college_name }))}>EXTERNAL TEAM</button>
                <button className="desk-chip desk-mono" type="button" data-active={form.is_ramco_team === true} onClick={() => setForm((prev) => ({ ...prev, is_ramco_team: true, college_name: RAMCO_COLLEGE_NAME, payment_id: '' }))}>RAMCO TEAM</button>
                <button className="desk-chip desk-mono" type="button" data-active={form.accommodation_required} onClick={() => setForm((prev) => ({ ...prev, accommodation_required: !prev.accommodation_required }))}>{form.accommodation_required ? 'ACCOMMODATION REQUIRED' : 'NO ACCOMMODATION'}</button>
              </div>
            </div>

            <div className="desk-section">
              <h3 className="desk-section-title desk-mono">Team Members</h3>
              <div className="desk-member-grid">
                {[1, 2, 3, 4].map((index) => (
                  <div key={index} className="desk-member-card">
                    <div className="desk-member-card-head">
                      <strong className="desk-mono" style={{ fontSize: 13 }}>Member {index}</strong>
                      <span className="desk-member-badge desk-mono">{index <= 2 ? 'Required' : 'Optional'}</span>
                    </div>
                    <div className="desk-grid">
                      <DeskField label="Name" name={`member_${index}_name` as keyof DeskForm} value={form[`member_${index}_name` as keyof DeskForm] as string} onChange={handleInput} required={index <= 2} placeholder="Participant Name" />
                      <DeskField label="College ID" name={`member_${index}_college_id` as keyof DeskForm} value={form[`member_${index}_college_id` as keyof DeskForm] as string} onChange={handleInput} required={index <= 2} placeholder="College ID" />
                      <DeskField label="Email" name={`member_${index}_email` as keyof DeskForm} value={form[`member_${index}_email` as keyof DeskForm] as string} onChange={handleInput} type="email" required={index <= 2} placeholder="student@mail.com" />
                      <DeskField label="Phone" name={`member_${index}_phone` as keyof DeskForm} value={form[`member_${index}_phone` as keyof DeskForm] as string} onChange={handleInput} required={index <= 2} placeholder="+91 XXXXX XXXXX" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {status.message && <div className={`desk-status ${status.type}`}>{status.loading ? 'Saving on-spot registration...' : status.message}</div>}

            <div className="desk-action-row" style={{ marginTop: 18 }}>
              <button className="desk-button desk-mono" type="submit" disabled={status.loading}>
                {status.loading ? 'REGISTERING TEAM...' : 'SAVE ON-SPOT TEAM'}
              </button>
            </div>
          </form>

          <div className="desk-sidebar-stack desk-scroll desk-sticky">
            <div className="desk-sidebar-top">
              <div className="desk-card">
                <div className="desk-kicker desk-mono">Fee Preview</div>
                <div className="desk-metric">Rs. {preview.total}</div>
                <p className="desk-small">
                  {form.is_ramco_team
                    ? 'Ramco teams remain fee waived at the desk.'
                    : `On-spot fee is Rs. ${ON_SPOT_FEE_PER_MEMBER} per member and covers all selected events.`}
                </p>
              </div>

              <div className="desk-card">
                <div className="desk-kicker desk-mono">Registration Mode</div>
                <div className="desk-metric">{preview.members}</div>
                <p className="desk-small">members in current team preview. This page saves every entry as on-spot registration.</p>
              </div>
            </div>

            <div className="desk-card">
              <div className="desk-kicker desk-mono">Event Selection</div>
              <p className="desk-copy">Select only 1 Technical Event. You can select 1 or more Non-Technical Events.</p>
              <div className="desk-section" style={{ marginTop: 16 }}>
                <h3 className="desk-section-title desk-mono">Technical Events</h3>
                <div className="desk-chip-row">
                  {TECH_EVENTS.map((event) => (
                    <button key={event} className="desk-chip desk-mono" type="button" data-active={form.technical_event.includes(event)} onClick={() => setForm((prev) => ({ ...prev, technical_event: prev.technical_event.includes(event) ? [] : [event] }))}>{getEventDisplayName(event)}</button>
                  ))}
                </div>
              </div>
              <div className="desk-section">
                <h3 className="desk-section-title desk-mono">Non-Technical Events</h3>
                <div className="desk-chip-row">
                  {NONTECH_EVENTS.map((event) => (
                    <button key={event} className="desk-chip desk-mono" type="button" data-active={form.non_technical_event.includes(event)} onClick={() => setForm((prev) => ({ ...prev, non_technical_event: toggleOption(prev.non_technical_event, event) }))}>{getEventDisplayName(event)}</button>
                  ))}
                </div>
              </div>
            </div>

            <div className="desk-card">
              <div className="desk-kicker desk-mono">Scan And Pay</div>
              {form.is_ramco_team ? (
                <div className="desk-section" style={{ marginTop: 16 }}>
                  <h3 className="desk-section-title desk-mono">Payment Waived</h3>
                  <p className="desk-copy">Ramco teams do not need payment. Their registration remains fee waived at the desk.</p>
                </div>
              ) : (
                <>
                  <div className="desk-section" style={{ marginTop: 16 }}>
                    <div className="desk-payment">
                      <div
                        className="desk-qr-shell"
                        onClick={() => setQrPopupOpen(true)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setQrPopupOpen(true);
                          }
                        }}
                      >
                        <Image src="/payment-qr.jpeg" alt="Payment QR" width={130} height={130} className="desk-qr" />
                      </div>
                      <div>
                        <h3 className="desk-section-title desk-mono" style={{ marginBottom: 8 }}>UPI Payment</h3>
                        <p className="desk-copy">Use this QR for the full team payment. Click the image to open it larger for scanning.</p>
                        <p className="desk-small">Current payable: Rs. {preview.total} for {preview.members} member(s).</p>
                      </div>
                    </div>
                  </div>
                  <div className="desk-section">
                    <DeskField label="Transaction ID / UTR" name="payment_id" value={form.payment_id} onChange={handleInput} required placeholder="Enter transaction reference number" />
                  </div>
                </>
              )}
            </div>

            {lastSaved && (
              <div className="desk-card">
                <div className="desk-kicker desk-mono">Last Saved</div>
                <div style={{ fontWeight: 800, fontSize: 20, marginTop: 12 }}>{lastSaved.team}</div>
                <p className="desk-small">
                  {lastSaved.college}<br />
                  {lastSaved.members} member(s) | Rs. {lastSaved.total}
                  {lastSaved.paymentId ? <><br />Transaction ID: {lastSaved.paymentId}</> : ''}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {qrPopupOpen && (
        <div className="desk-qr-overlay" onClick={() => setQrPopupOpen(false)}>
          <div className="desk-qr-modal" onClick={(event) => event.stopPropagation()}>
            <div className="desk-qr-head">
              <div>
                <div className="desk-kicker desk-mono">SCAN AND PAY</div>
                <div style={{ fontSize: 24, fontWeight: 800, marginTop: 8 }}>UPI QR Code</div>
                <p className="desk-small" style={{ marginTop: 8 }}>
                  Scan this code to pay Rs. {preview.total} for {preview.members} member(s).
                </p>
              </div>
              <button className="desk-button desk-mono" type="button" onClick={() => setQrPopupOpen(false)}>
                CLOSE
              </button>
            </div>
            <Image src="/payment-qr.jpeg" alt="Zoomed payment QR" width={360} height={360} className="desk-qr-image-large" />
          </div>
        </div>
      )}
    </div>
  );
}
