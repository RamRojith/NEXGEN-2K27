'use client';

import React, { useRef, useState, ChangeEvent, FormEvent as ReactFormEvent } from 'react';
import { useMutation, useAction, useConvex } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

interface FormData {
  team_name: string;
  college_name: string;
  is_ramco_team: boolean;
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
  transaction_hash_id: string;
  payment_proof: File | null;
}

const INITIAL: FormData = {
  team_name: '', college_name: '', is_ramco_team: false,
  member_1_name: '', member_1_college_id: '', member_1_email: '', member_1_phone: '',
  member_2_name: '', member_2_college_id: '', member_2_email: '', member_2_phone: '',
  member_3_name: '', member_3_college_id: '', member_3_email: '', member_3_phone: '',
  member_4_name: '', member_4_college_id: '', member_4_email: '', member_4_phone: '',
  technical_event: [], non_technical_event: [],
  optional_events: [], transaction_hash_id: '', payment_proof: null,
};

const TECHNICAL_EVENT_OPTIONS = ['Paper Presentation', 'Project Expo', 'Duo Leveling', 'Pixel Craft 2050'];
const NON_TECHNICAL_GROUP_A_OPTIONS = ['Treasure Hunt', 'Auction Arena'];
const NON_TECHNICAL_GROUP_B_OPTIONS = ['Food Frenzy', 'Cursed Crown'];
const CLOSED_NON_TECHNICAL_GROUP_B_OPTIONS = ['Food Frenzy'];
const RAMCO_COLLEGE_NAME = 'Ramco Institute of Technology';
const LEAD_MEMBER_COUNT = 1; // Member 1 is always present
const MIN_TEAM_MEMBERS = 2;
const MAX_TEAM_MEMBERS = 4;
const REGISTRATION_FEE_PER_MEMBER = 400;

const toggleLimitedSelection = (current: string[], value: string, limit: number) => {
  if (current.includes(value)) return current.filter((item) => item !== value);
  if (current.length >= limit) return current;
  return [...current, value];
};

const toggleSingleOptionFromGroup = (current: string[], group: string[], value: string) =>
  current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current.filter((item) => !group.includes(item)), value];

const getFriendlyRegistrationError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  const duplicateMessage = 'A team with this name is already registered. Please use a different team name.';
  return message.includes(duplicateMessage) ? duplicateMessage : message;
};

const RegistrationForm: React.FC = () => {
  const [formData, setFormData] = useState<FormData>(INITIAL);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [submittedData, setSubmittedData] = useState<FormData | null>(null);
  const submitInFlightRef = useRef(false);

  const convex = useConvex();
  const router = useRouter();
  const generateUploadUrl = useMutation(api.registrations.generateUploadUrl);
  const submitRegistration = useMutation(api.registrations.submitRegistration);
  const sendConfirmationEmail = useAction(api.registrations.sendConfirmationEmail);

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
            transaction_hash_id: '',
            payment_proof: null,
          };
        }
        return next;
      }
      return { ...prev, [name]: value };
    });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setFormData((prev) => ({ ...prev, payment_proof: e.target.files![0] }));
    }
  };

  const selectedNonTechGroupA = formData.non_technical_event.filter((event) =>
    NON_TECHNICAL_GROUP_A_OPTIONS.includes(event)
  );
  const selectedNonTechGroupB = formData.non_technical_event.filter((event) =>
    NON_TECHNICAL_GROUP_B_OPTIONS.includes(event)
  );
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
  const effectiveFeePerMember = formData.is_ramco_team ? 0 : REGISTRATION_FEE_PER_MEMBER;
  const previewTotalPayable = previewTeamMemberCount * effectiveFeePerMember;

  const handleSuccessModalClose = () => {
    setShowModal(false);
    setSubmittedData(null);
    router.refresh();
  };

  const handleSubmit = async (e: ReactFormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitInFlightRef.current) return;
    submitInFlightRef.current = true;
    setError('');
    setLoading(true);

    try {
      // Validate all required fields
      if (!formData.team_name.trim()) {
        throw new Error('Team name is required.');
      }
      if (!formData.is_ramco_team && !formData.college_name.trim()) {
        throw new Error('College name is required.');
      }
      const normalizedCollegeName = formData.is_ramco_team
        ? RAMCO_COLLEGE_NAME
        : formData.college_name.trim();
      if (!formData.member_1_name.trim()) {
        throw new Error('Member 1 name is required.');
      }
      if (!formData.member_1_college_id.trim()) {
        throw new Error('Member 1 college ID is required.');
      }
      if (!formData.member_1_email.trim()) {
        throw new Error('Member 1 email is required.');
      }
      if (!formData.member_1_phone.trim()) {
        throw new Error('Member 1 contact number is required.');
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
        throw new Error('Member 2 details are incomplete.');
      }
      if (filledMember3Fields > 0 && !member3Provided) {
        throw new Error('Member 3 details are incomplete.');
      }
      if (filledMember4Fields > 0 && !member4Provided) {
        throw new Error('Member 4 details are incomplete.');
      }
      if (member3Provided && !member2Provided) {
        throw new Error('Add Member 2 before adding Member 3.');
      }
      if (member4Provided && !member3Provided) {
        throw new Error('Add Member 3 before adding Member 4.');
      }
      const teamMemberCount = LEAD_MEMBER_COUNT + (member2Provided ? 1 : 0) + (member3Provided ? 1 : 0) + (member4Provided ? 1 : 0);
      if (teamMemberCount < MIN_TEAM_MEMBERS || teamMemberCount > MAX_TEAM_MEMBERS) {
        throw new Error('Team size must be between 2 and 4 members.');
      }
      if (formData.technical_event.length < 1 || formData.technical_event.length > 2) {
        throw new Error('Please select at least one and at most two technical events.');
      }
      if (
        formData.non_technical_event.length > 0 &&
        (
          selectedNonTechGroupA.length > 1 ||
          selectedNonTechGroupB.length > 1 ||
          formData.non_technical_event.length > 2
        )
      ) {
        throw new Error('Non-technical events are optional. You can choose at most 1 event from Core A and at most 1 event from Core B.');
      }
      if (formData.non_technical_event.some((event) => CLOSED_NON_TECHNICAL_GROUP_B_OPTIONS.includes(event))) {
        throw new Error('Food Frenzy registration is closed. Please choose another event.');
      }
      if (!formData.is_ramco_team) {
        if (!formData.transaction_hash_id.trim()) {
          throw new Error('Transaction ID is required.');
        }
        if (!formData.payment_proof) {
          throw new Error('Please upload a payment proof screenshot.');
        }
      }

      const isTeamNameAvailable = await convex.query(api.registrations.isTeamNameAvailable, {
        team_name: formData.team_name,
      });
      if (!isTeamNameAvailable) {
        throw new Error('A team with this name is already registered. Please use a different team name.');
      }

      let storageId: Id<'_storage'> | undefined;
      if (!formData.is_ramco_team) {
      // Step 1: Get a short-lived upload URL
      let postUrl: string;
      try {
        postUrl = await generateUploadUrl();
      } catch (urlErr) {
        console.error('[DEBUG] generateUploadUrl failed:', urlErr);
        throw new Error(`Could not get upload URL: ${urlErr instanceof Error ? urlErr.message : String(urlErr)}`);
      }

      if (!postUrl) {
        throw new Error('Upload URL is empty — is npx convex dev running?');
      }

      // Step 2: POST the file to the upload URL — returns { storageId }
      let result: Response;
      try {
        result = await fetch(postUrl, {
          method: 'POST',
          headers: { 'Content-Type': formData.payment_proof?.type || 'application/octet-stream' },
          body: formData.payment_proof,
        });
      } catch (fetchErr) {
        console.error('[DEBUG] fetch threw:', fetchErr);
        throw new Error(`Network error during upload: ${fetchErr instanceof Error ? fetchErr.message : String(fetchErr)}`);
      }

      if (!result.ok) {
        const text = await result.text().catch(() => result.statusText);
        console.error('[DEBUG] Upload not OK:', result.status, text);
        throw new Error(`Upload failed (${result.status}): ${text}`);
      }

      const uploadJson = await result.json() as { storageId?: Id<'_storage'> };
      storageId = uploadJson.storageId;
      if (!storageId) {
        throw new Error('No storageId in upload response. Check Convex deployment.');
      }
      }

      // Step 3: Save registration + storageId to DB
      await submitRegistration({
        team_name: formData.team_name,
        college_name: normalizedCollegeName,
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
        transaction_hash_id: formData.is_ramco_team ? undefined : formData.transaction_hash_id.trim(),
      });

      // 3. Send confirmation email (non-blocking failure)
      try {
        await sendConfirmationEmail({
          team_name: formData.team_name,
          member_1_name: formData.member_1_name,
          member_1_email: formData.member_1_email,
          member_2_name: member2Provided ? formData.member_2_name : undefined,
          member_2_email: member2Provided ? formData.member_2_email : undefined,
          member_3_name: member3Provided ? formData.member_3_name : undefined,
          member_3_email: member3Provided ? formData.member_3_email : undefined,
          member_4_name: member4Provided ? formData.member_4_name : undefined,
          member_4_email: member4Provided ? formData.member_4_email : undefined,
          college_name: normalizedCollegeName,
          technical_event: formData.technical_event,
          non_technical_event: formData.non_technical_event,
          optional_events: formData.optional_events,
        });
      } catch {
        // email failure shouldn't block success
      }

      setShowModal(true);
      setSubmittedData({ ...formData, college_name: normalizedCollegeName });
      setFormData(INITIAL);
      const proofInput = document.getElementById('proof-input') as HTMLInputElement | null;
      if (proofInput) proofInput.value = '';
    } catch (err: unknown) {
      const msg = getFriendlyRegistrationError(err) || 'Registration failed. Please try again.';
      console.error('[DEBUG] Submit error:', err);
      setError(msg);
    } finally {
      submitInFlightRef.current = false;
      setLoading(false);
    }
  };

  return (
    <>
      <motion.section
        id="registration-section"
        className="section-container"
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ duration: 0.8 }}
      >
        <div className="max-w-4xl mx-auto">
          <h2 className="section-title text-gradient inline-block left-1/2 -translate-x-1/2 relative">
            Secure Your Spot
          </h2>

          <div
            className="glass-card p-8 md:p-12 relative overflow-hidden ring-1 ring-white/10"
            style={{ boxShadow: '0 20px 50px -12px rgba(0,0,0,0.5)' }}
          >
            <div className="absolute -top-40 -right-40 w-80 h-80 bg-[var(--primary-accent)] rounded-full mix-blend-multiply filter blur-[100px] opacity-20 pointer-events-none" />
            <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-[var(--secondary-accent)] rounded-full mix-blend-multiply filter blur-[100px] opacity-20 pointer-events-none" />

            <form onSubmit={handleSubmit} className="relative z-10 w-full space-y-8 text-left">

              {/* Team Info */}
              <div className="bg-white/80 p-6 rounded-2xl border border-[rgba(0,0,0,0.05)] shadow-sm">
                <h3 className="text-xl font-bold text-[var(--text-color)] mb-6 flex items-center border-b border-[rgba(0,0,0,0.05)] pb-4">
                  <span className="text-[var(--primary-accent)] mr-3">1.</span> Team Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label>Team Name <span className="text-red-500">*</span></label>
                    <input type="text" name="team_name" placeholder="E.g., CryptoKnights" value={formData.team_name} onChange={handleChange} required />
                  </div>
                  <div>
                    <label>College Name <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      name="college_name"
                      placeholder="E.g., Anna University"
                      value={formData.is_ramco_team ? RAMCO_COLLEGE_NAME : formData.college_name}
                      onChange={handleChange}
                      required
                      readOnly={formData.is_ramco_team}
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="is_ramco_team"
                      checked={formData.is_ramco_team}
                      onChange={handleChange}
                      className="accent-[var(--primary-accent)] w-4 h-4 shrink-0"
                    />
                    <span className="text-sm font-medium text-[var(--text-color)]">
                      From Ramco Institute of Technology (payment not required)
                    </span>
                  </label>
                </div>
              </div>

              {/* Members */}
              <div className="bg-white/80 p-6 rounded-2xl border border-[rgba(0,0,0,0.05)] shadow-sm">
                <p className="text-sm text-[var(--text-muted)] mb-6 border-b border-[rgba(0,0,0,0.05)] pb-4">
                  Team size must be minimum 2 and maximum 4 members.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-lg font-bold text-[var(--text-color)] mb-6 flex items-center border-b border-[rgba(0,0,0,0.05)] pb-4">
                    <span className="text-[var(--secondary-accent)] mr-3">1A.</span> Lead Member
                  </h4>
                  <div className="space-y-4">
                    <div>
                      <label>Full Name <span className="text-red-500">*</span></label>
                      <input type="text" name="member_1_name" placeholder="John Doe" value={formData.member_1_name} onChange={handleChange} required />
                    </div>
                    <div>
                      <label>College ID Number <span className="text-red-500">*</span></label>
                      <input type="text" name="member_1_college_id" placeholder="ID123456" value={formData.member_1_college_id} onChange={handleChange} required />
                    </div>
                    <div>
                      <label>Email Address <span className="text-red-500">*</span></label>
                      <input type="email" name="member_1_email" placeholder="john@example.com" value={formData.member_1_email} onChange={handleChange} required />
                    </div>
                    <div>
                      <label>Contact Number <span className="text-red-500">*</span></label>
                      <input type="tel" name="member_1_phone" placeholder="+91 XXXX..." value={formData.member_1_phone} onChange={handleChange} required />
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-lg font-bold text-[var(--text-color)] mb-6 flex items-center border-b border-[rgba(0,0,0,0.05)] pb-4">
                    <span className="text-[var(--secondary-accent)] mr-3">1B.</span> Member 2 (Optional)
                  </h4>
                  <p className="text-xs text-[var(--text-muted)] mb-4">If you add Member 2, all fields below are required.</p>
                  <div className="space-y-4">
                    <div>
                      <label>Full Name</label>
                      <input type="text" name="member_2_name" placeholder="Jane Smith" value={formData.member_2_name} onChange={handleChange} />
                    </div>
                    <div>
                      <label>College ID Number</label>
                      <input type="text" name="member_2_college_id" placeholder="ID654321" value={formData.member_2_college_id} onChange={handleChange} />
                    </div>
                    <div>
                      <label>Email Address</label>
                      <input type="email" name="member_2_email" placeholder="jane@example.com" value={formData.member_2_email} onChange={handleChange} />
                    </div>
                    <div>
                      <label>Contact Number</label>
                      <input type="tel" name="member_2_phone" placeholder="+91 XXXX..." value={formData.member_2_phone} onChange={handleChange} />
                    </div>
                  </div>
                </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                  <div>
                    <h4 className="text-lg font-bold text-[var(--text-color)] mb-6 flex items-center border-b border-[rgba(0,0,0,0.05)] pb-4">
                      <span className="text-[var(--secondary-accent)] mr-3">1C.</span> Member 3 (Optional)
                    </h4>
                    <p className="text-xs text-[var(--text-muted)] mb-4">If you add Member 3, all fields below are required. Member 3 can be added only after Member 2 is complete.</p>
                    <div className="space-y-4">
                      <div>
                        <label>Full Name</label>
                        <input type="text" name="member_3_name" placeholder="Member 3 Name" value={formData.member_3_name} onChange={handleChange} />
                      </div>
                      <div>
                        <label>College ID Number</label>
                        <input type="text" name="member_3_college_id" placeholder="ID000003" value={formData.member_3_college_id} onChange={handleChange} />
                      </div>
                      <div>
                        <label>Email Address</label>
                        <input type="email" name="member_3_email" placeholder="member3@example.com" value={formData.member_3_email} onChange={handleChange} />
                      </div>
                      <div>
                        <label>Contact Number</label>
                        <input type="tel" name="member_3_phone" placeholder="+91 XXXX..." value={formData.member_3_phone} onChange={handleChange} />
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-bold text-[var(--text-color)] mb-6 flex items-center border-b border-[rgba(0,0,0,0.05)] pb-4">
                      <span className="text-[var(--secondary-accent)] mr-3">1D.</span> Member 4 (Optional)
                    </h4>
                    <p className="text-xs text-[var(--text-muted)] mb-4">Member 4 can be added only after Member 3 is complete.</p>
                    <div className="space-y-4">
                      <div>
                        <label>Full Name</label>
                        <input type="text" name="member_4_name" placeholder="Member 4 Name" value={formData.member_4_name} onChange={handleChange} />
                      </div>
                      <div>
                        <label>College ID Number</label>
                        <input type="text" name="member_4_college_id" placeholder="ID000004" value={formData.member_4_college_id} onChange={handleChange} />
                      </div>
                      <div>
                        <label>Email Address</label>
                        <input type="email" name="member_4_email" placeholder="member4@example.com" value={formData.member_4_email} onChange={handleChange} />
                      </div>
                      <div>
                        <label>Contact Number</label>
                        <input type="tel" name="member_4_phone" placeholder="+91 XXXX..." value={formData.member_4_phone} onChange={handleChange} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Event Selection */}
              <div className="bg-white/80 p-6 rounded-2xl border border-[rgba(0,0,0,0.05)] shadow-sm">
                <h3 className="text-xl font-bold text-[var(--text-color)] mb-2 flex items-center">
                  <span className="text-[var(--primary-accent)] mr-3">2.</span> Event Selection
                </h3>
                <p className="text-[var(--text-muted)] text-sm mb-6 border-b border-[rgba(0,0,0,0.05)] pb-4">
                  Select 1 or 2 technical events. Non-technical events are optional; you can choose up to 1 from Core A and up to 1 from Core B. Click a selected event again to clear it.
                </p>

                {/* Technical Events */}
                <div className="mb-6">
                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--primary-accent)] mb-3">
                    Technical Events <span className="text-red-500">*</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {TECHNICAL_EVENT_OPTIONS.map((evt) => {
                      const checked = formData.technical_event.includes(evt);
                      return (
                        <label key={evt} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${checked ? 'border-[var(--primary-accent)] bg-[rgba(79,70,229,0.08)]' : 'border-gray-200 hover:border-[var(--primary-accent)]/50'}`}>
                          <input
                            type="checkbox"
                            name="technical_event_choice"
                            checked={checked}
                            onChange={() => setFormData((prev) => ({
                              ...prev,
                              technical_event: toggleLimitedSelection(prev.technical_event, evt, 2),
                            }))}
                            className="accent-[var(--primary-accent)] w-4 h-4 shrink-0"
                          />
                          <span className={`text-sm font-medium ${checked ? 'text-[var(--primary-accent)]' : 'text-[var(--text-color)]'}`}>{evt}</span>
                        </label>
                      );
                    })}
                  </div>
                  {(formData.technical_event.length < 1 || formData.technical_event.length > 2) && (
                    <p className="text-red-400 text-xs mt-2">Select at least one and at most two technical events.</p>
                  )}
                </div>

                {/* Non-Technical Events */}
                <div className="mb-6">
                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--secondary-accent)] mb-3">
                    Non-Technical Events: Group A <span className="text-[var(--text-muted)]">(Optional, choose up to 1)</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {NON_TECHNICAL_GROUP_A_OPTIONS.map((evt) => {
                      const checked = selectedNonTechGroupA.includes(evt);
                      return (
                        <label key={evt} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${checked ? 'border-[var(--secondary-accent)] bg-[rgba(2,132,199,0.08)]' : 'border-gray-200 hover:border-[var(--secondary-accent)]/50'}`}>
                          <input
                            type="checkbox"
                            name="non_technical_group_a"
                            checked={checked}
                            onChange={() => setFormData((prev) => ({
                              ...prev,
                              non_technical_event: toggleSingleOptionFromGroup(
                                prev.non_technical_event,
                                NON_TECHNICAL_GROUP_A_OPTIONS,
                                evt
                              ),
                            }))}
                            className="accent-[var(--secondary-accent)] w-4 h-4 shrink-0"
                          />
                          <span className={`text-sm font-medium ${checked ? 'text-[var(--secondary-accent)]' : 'text-[var(--text-color)]'}`}>{evt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="mb-6">
                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--secondary-accent)] mb-3">
                    Non-Technical Events: Group B <span className="text-[var(--text-muted)]">(Optional, choose up to 1)</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {NON_TECHNICAL_GROUP_B_OPTIONS.map((evt) => {
                      const checked = selectedNonTechGroupB.includes(evt);
                      const isClosed = CLOSED_NON_TECHNICAL_GROUP_B_OPTIONS.includes(evt);
                      return (
                        <label key={evt} className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${isClosed ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} ${checked ? 'border-[var(--secondary-accent)] bg-[rgba(2,132,199,0.08)]' : 'border-gray-200 hover:border-[var(--secondary-accent)]/50'}`}>
                          <input
                            type="checkbox"
                            name="non_technical_group_b"
                            checked={checked}
                            disabled={isClosed}
                            onChange={() => setFormData((prev) => {
                              if (isClosed) return prev;
                              return {
                                ...prev,
                                non_technical_event: toggleSingleOptionFromGroup(
                                  prev.non_technical_event,
                                  NON_TECHNICAL_GROUP_B_OPTIONS,
                                  evt
                                ),
                              };
                            })}
                            className="accent-[var(--secondary-accent)] w-4 h-4 shrink-0"
                          />
                          <span className={`text-sm font-medium ${checked ? 'text-[var(--secondary-accent)]' : 'text-[var(--text-color)]'}`}>
                            {evt}
                            {isClosed ? ' (Registration Closed)' : ''}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Payment */}
              {formData.is_ramco_team ? (
                <div className="bg-white/80 p-6 rounded-2xl border border-[rgba(0,0,0,0.05)] shadow-sm">
                  <h3 className="text-xl font-bold text-[var(--text-color)] mb-6 flex items-center border-b border-[rgba(0,0,0,0.05)] pb-4">
                    <span className="text-[var(--primary-accent)] mr-3">3.</span> Payment Details
                  </h3>
                  <div className="p-6 rounded-xl border border-[rgba(16,185,129,0.25)] bg-[rgba(16,185,129,0.08)]">
                    <span className="text-lg font-semibold text-[var(--text-color)] block">Fee Waived for Ramco Institute of Technology</span>
                    <p className="text-sm text-[var(--text-muted)] mt-2">
                      Current payable amount is Rs. 0 for {previewTeamMemberCount} member(s). Payment proof and transaction ID are not required.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-white/80 p-6 rounded-2xl border border-[rgba(0,0,0,0.05)] shadow-sm">
                  <h3 className="text-xl font-bold text-[var(--text-color)] mb-6 flex items-center border-b border-[rgba(0,0,0,0.05)] pb-4">
                    <span className="text-[var(--primary-accent)] mr-3">3.</span> Payment Details
                  </h3>
                  <div className="bg-gradient-to-r from-[rgba(79,70,229,0.1)] to-[rgba(2,132,199,0.1)] p-6 rounded-xl mb-6 border border-[rgba(79,70,229,0.2)]">
                    <div className="flex justify-between items-start md:items-center mb-4 flex-col md:flex-row gap-4">
                      <div>
                        <span className="text-lg font-medium text-[var(--text-color)] block mb-1">Total Amount Due</span>
                        <span className="text-3xl font-black text-[var(--primary-accent)]">
                          Rs. {previewTotalPayable}<span className="text-sm font-normal text-[var(--text-muted)]">/team</span>
                        </span>
                        <div className="mt-2 text-sm">
                          <span className="text-[var(--text-muted)] block">At Rs. {REGISTRATION_FEE_PER_MEMBER} per participant ({previewTeamMemberCount} members)</span>
                          <span className="text-[var(--text-muted)] block">Team payable range: Rs. 800 to Rs. 1600</span>
                          <span className="text-[var(--secondary-accent)] font-medium">+ Lunch included</span>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded-xl shadow-sm hidden md:block border border-gray-100">
                        <Image src="/payment-qr.jpeg" alt="Payment QR Code" width={120} height={120} className="object-cover rounded-lg mix-blend-multiply" />
                        <p className="text-[10px] text-center mt-2 text-[var(--text-muted)] uppercase tracking-wider font-bold">Scan to Pay</p>
                      </div>
                    </div>
                    <div className="md:hidden bg-white p-4 rounded-xl shadow-sm mb-4 border border-gray-100 flex flex-col items-center">
                      <Image src="/payment-qr.jpeg" alt="Payment QR Code" width={150} height={150} className="object-cover rounded-lg mix-blend-multiply" />
                      <p className="text-xs text-center mt-2 text-[var(--text-muted)] uppercase tracking-wider font-bold">Scan to Pay using any UPI app</p>
                    </div>
                  </div>
                  <div className="mb-4">
                    <label>Transaction / UPI Reference ID <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      name="transaction_hash_id"
                      placeholder="E.g., T2504091234567890"
                      value={formData.transaction_hash_id}
                      onChange={handleChange}
                      required={!formData.is_ramco_team}
                    />
                    <p className="text-xs text-[var(--text-muted)] mt-1">Enter the UPI transaction ID / reference number from your payment app.</p>
                  </div>
                  <div>
                    <label>Step 2: Upload Payment Proof Screenshot <span className="text-red-500">*</span></label>
                    <input
                      id="proof-input"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      required={!formData.is_ramco_team}
                      className="py-3 cursor-pointer text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-[var(--primary-accent)] hover:file:bg-blue-100 file:cursor-pointer transition-all border border-dashed border-gray-300 w-full"
                    />
                  </div>
                </div>
              )}

              {/* Error */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-xl flex items-center bg-[rgba(239,68,68,0.1)] border border-red-500/50 text-red-400"
                >
                  <span className="mr-3 text-2xl">❌</span>
                  {error}
                </motion.div>
              )}

              <button
                type="submit"
                className="btn-primary w-full py-5 text-xl tracking-widest mt-4"
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <span className="inline-block w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-3" />
                    PROCESSING...
                  </span>
                ) : (
                  'SUBMIT REGISTRATION'
                )}
              </button>
            </form>
          </div>
        </div>
      </motion.section>

      {/* Success Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={handleSuccessModalClose} />
            <motion.div
              className="relative bg-[#0f0f1a] border border-[var(--primary-accent)]/30 rounded-2xl p-8 max-w-md w-full shadow-2xl z-10"
              initial={{ scale: 0.85, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0, y: 30 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            >
              <div className="text-center mb-6">
                <div className="text-5xl mb-4">🎉</div>
                <h2 className="text-2xl font-black text-white mb-2">DATA_TRANSMISSION_SUCCESS: Registration saved!</h2>
                <p className="text-[var(--text-muted)] text-sm">
                  Close this popup to refresh the base. A confirmation email has been sent to your registered email address.
                </p>
              </div>

              <div className="bg-white/5 rounded-xl p-4 space-y-3 text-sm mb-6">
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Team</span>
                  <span className="text-white font-semibold">{submittedData?.team_name || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">College</span>
                  <span className="text-white">{submittedData?.college_name || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Technical Events</span>
                  <span className="text-[var(--primary-accent)] font-medium">{submittedData?.technical_event.join(', ') || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Non-Technical Events</span>
                  <span className="text-[var(--secondary-accent)] font-medium">{submittedData?.non_technical_event.join(', ') || '—'}</span>
                </div>
                {submittedData?.transaction_hash_id && (
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Transaction ID</span>
                    <span className="text-white font-mono text-xs">{submittedData.transaction_hash_id}</span>
                  </div>
                )}
              </div>

              <p className="text-center text-xs text-[var(--text-muted)] mb-6">
                {submittedData?.is_ramco_team
                  ? 'Payment is waived for Ramco Institute of Technology teams.'
                  : 'Payment is under review. You will be notified once confirmed.'}
              </p>

              <button
                onClick={handleSuccessModalClose}
                className="btn-primary w-full py-3 text-base tracking-widest"
              >
                CLOSE AND REFRESH
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default RegistrationForm;
