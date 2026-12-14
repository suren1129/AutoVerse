import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AuthLoadingState, AuthModal } from '@/components/auth';
import { useAuth } from '@/hooks/useAuth';
import { fetchUserProfile, updateUserProfile } from '@/services/profileService';
import {
  fetchUserPreferences,
  upsertUserPreferences,
} from '@/services/preferenceService';
import { GUIDED_FUEL_OPTIONS, GUIDED_USAGE_OPTIONS } from '@/data/advisorPrompts';
import { ROUTES } from '@/constants/navigation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { isValidEmail } from '@/utils/authRedirect';
import { cn } from '@/utils/cn';

export function ProfilePage() {
  useDocumentTitle('User Profile', {
    description: 'Manage your AutoVerse account, preferences, and saved vehicle comparisons.',
    noindex: true,
    canonicalPath: '/profile',
  });

  const {
    user,
    isAuthenticated,
    isEmailVerified,
    isConfigured,
    authLoading,
    passwordRecoveryMode,
    inviteSetupMode,
    signOut,
    updatePassword,
    requestEmailChange,
    sendReauthenticationCode,
    resendVerificationEmail,
  } = useAuth();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    preferredVehicleType: 'any',
    city: '',
  });
  const [profileStatus, setProfileStatus] = useState({ type: '', message: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [prefsForm, setPrefsForm] = useState({
    preferredVehicleType: 'any',
    preferredFuelTypes: [],
    budgetMin: '',
    budgetMax: '',
    preferredUsage: '',
    marketingOptIn: false,
    communicationTopics: [],
  });
  const [prefsStatus, setPrefsStatus] = useState({ type: '', message: '' });
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [reauthCode, setReauthCode] = useState('');
  const [reauthSending, setReauthSending] = useState(false);
  const [reauthNotice, setReauthNotice] = useState('');
  const [pwStatus, setPwStatus] = useState({ type: '', message: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const [newEmailInput, setNewEmailInput] = useState('');
  const [emailChangeStatus, setEmailChangeStatus] = useState({
    type: '',
    message: '',
  });
  const [savingEmail, setSavingEmail] = useState(false);
  const [verifySent, setVerifySent] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !user?.id || !isConfigured) {
      setProfileForm({
        fullName: '',
        phone: '',
        preferredVehicleType: 'any',
        city: '',
      });
      setPrefsForm({
        preferredVehicleType: 'any',
        preferredFuelTypes: [],
        budgetMin: '',
        budgetMax: '',
        preferredUsage: '',
        marketingOptIn: false,
        communicationTopics: [],
      });
      return undefined;
    }

    let active = true;
    setProfileLoading(true);

    Promise.all([
      fetchUserProfile(user),
      fetchUserPreferences(user.id),
    ])
      .then(([profileRes, prefsRes]) => {
        if (!active) return;

        if (profileRes.profile) {
          setProfileForm({
            fullName: profileRes.profile.full_name || '',
            phone: profileRes.profile.phone || '',
            preferredVehicleType:
              profileRes.profile.preferred_vehicle_type || 'any',
            city: profileRes.profile.city || '',
          });
        }

        if (prefsRes.preferences) {
          setPrefsForm({
            preferredVehicleType:
              prefsRes.preferences.preferred_vehicle_type || 'any',
            preferredFuelTypes:
              prefsRes.preferences.preferred_fuel_types || [],
            budgetMin:
              prefsRes.preferences.budget_min !== null &&
              prefsRes.preferences.budget_min !== undefined
                ? String(prefsRes.preferences.budget_min)
                : '',
            budgetMax:
              prefsRes.preferences.budget_max !== null &&
              prefsRes.preferences.budget_max !== undefined
                ? String(prefsRes.preferences.budget_max)
                : '',
            preferredUsage: prefsRes.preferences.preferred_usage || '',
            marketingOptIn: Boolean(prefsRes.preferences.marketing_opt_in),
            communicationTopics:
              prefsRes.preferences.communication_topics || [],
          });
        }

        setProfileLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setProfileLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, user, isConfigured]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    setProfileStatus({ type: '', message: '' });

    if (profileForm.phone && !/^[+\d\s()-]{7,18}$/.test(profileForm.phone.trim())) {
      setProfileStatus({
        type: 'error',
        message: 'Please enter a valid phone number.',
      });
      return;
    }

    setSavingProfile(true);
    const res = await updateUserProfile(user.id, profileForm);
    setSavingProfile(false);

    if (res.error) {
      setProfileStatus({ type: 'error', message: res.error });
    } else {
      setProfileStatus({
        type: 'success',
        message: 'Profile details updated.',
      });
    }
  };

  const toggleFuelPref = (fuel) => {
    setPrefsForm((prev) => {
      const exists = prev.preferredFuelTypes.includes(fuel);
      return {
        ...prev,
        preferredFuelTypes: exists
          ? prev.preferredFuelTypes.filter((f) => f !== fuel)
          : [...prev.preferredFuelTypes, fuel],
      };
    });
  };

  const toggleTopicPref = (topic) => {
    setPrefsForm((prev) => {
      const exists = prev.communicationTopics.includes(topic);
      return {
        ...prev,
        communicationTopics: exists
          ? prev.communicationTopics.filter((t) => t !== topic)
          : [...prev.communicationTopics, topic],
      };
    });
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    setPrefsStatus({ type: '', message: '' });

    setSavingPrefs(true);
    const res = await upsertUserPreferences(user.id, prefsForm);
    setSavingPrefs(false);

    if (res.error) {
      setPrefsStatus({ type: 'error', message: res.error });
    } else {
      setPrefsStatus({
        type: 'success',
        message: 'Automotive preferences saved.',
      });
    }
  };

  const handleSendReauthCode = async () => {
    if (reauthSending) return;
    setReauthSending(true);
    setReauthNotice('');
    setPwStatus({ type: '', message: '' });
    const res = await sendReauthenticationCode();
    setReauthSending(false);

    if (!res.ok) {
      setPwStatus({ type: 'error', message: res.error });
      return;
    }

    setReauthNotice(
      `Security verification code sent to ${user?.email}. Enter the 6-digit code below.`
    );
  };

  const handlePasswordResetUpdate = async (e) => {
    e.preventDefault();
    if (savingPassword) return;
    setPwStatus({ type: '', message: '' });

    if (newPassword.length < 8) {
      setPwStatus({
        type: 'error',
        message: 'New password must be at least 8 characters long.',
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwStatus({
        type: 'error',
        message: 'Passwords do not match.',
      });
      return;
    }

    setSavingPassword(true);
    const res = await updatePassword(newPassword, reauthCode);
    setSavingPassword(false);

    if (!res.ok) {
      setPwStatus({ type: 'error', message: res.error });
    } else {
      setNewPassword('');
      setConfirmNewPassword('');
      setReauthCode('');
      setReauthNotice('');
      setPwStatus({
        type: 'success',
        message: 'Password updated successfully.',
      });
    }
  };

  const handleEmailChangeSubmit = async (e) => {
    e.preventDefault();
    if (savingEmail) return;
    setEmailChangeStatus({ type: '', message: '' });

    const cleanNewEmail = newEmailInput.trim();
    if (!cleanNewEmail || !isValidEmail(cleanNewEmail)) {
      setEmailChangeStatus({
        type: 'error',
        message: 'Please enter a valid new email address.',
      });
      return;
    }
    if (cleanNewEmail.toLowerCase() === String(user?.email || '').toLowerCase()) {
      setEmailChangeStatus({
        type: 'error',
        message: 'New email address must differ from your current account email.',
      });
      return;
    }

    setSavingEmail(true);
    const res = await requestEmailChange(cleanNewEmail);
    setSavingEmail(false);

    if (!res.ok) {
      setEmailChangeStatus({ type: 'error', message: res.error });
    } else {
      setNewEmailInput('');
      setEmailChangeStatus({
        type: 'success',
        message: `Email change verification sent to ${cleanNewEmail}. Confirm via the email link to complete the update.`,
      });
    }
  };

  const handleResendVerification = async () => {
    if (!user?.email) return;
    const res = await resendVerificationEmail(user.email);
    if (res.ok) setVerifySent(true);
  };

  return (
    <div className="bg-[var(--av-bg-void)] pb-24">
      <section className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] av-ambient-backdrop">
        <Container className="py-10 sm:py-12">
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex items-center gap-2 text-xs text-[var(--av-text-muted)]"
          >
            <Link to={ROUTES.HOME} className="hover:text-[var(--av-text-primary)]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-[var(--av-text-primary)] font-medium">Profile</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div>
              <Badge tone="electric" className="mb-3.5">
                Driver Account &amp; Preferences
              </Badge>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[var(--av-text-primary)]">
                AutoVerse Profile
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-[var(--av-text-secondary)]">
                Manage your personal details, city, preferred vehicle category, and
                saved automotive preferences.
              </p>
            </div>

            {isAuthenticated && (
              <Button onClick={signOut} variant="secondary" size="sm">
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </Button>
            )}
          </div>
        </Container>
      </section>

      <Container className="pt-10">
        {authLoading || profileLoading ? (
          <AuthLoadingState label="Loading account session..." />
        ) : !isAuthenticated ? (
          <div className="max-w-xl mx-auto av-surface-panel p-8 text-center">
            <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-[var(--av-radius-sm)] bg-[var(--av-bg-elevated)] border border-[var(--av-border-default)] text-[var(--av-accent-blue-bright)]">
              <User className="h-5 w-5" aria-hidden="true" />
            </div>

            <h2 className="font-display text-2xl font-semibold text-[var(--av-text-primary)]">
              Sign in to sync your garage
            </h2>
            <p className="mt-2 text-sm text-[var(--av-text-secondary)] leading-relaxed">
              Save your wishlist, manage named comparisons across devices, and store
              your automotive preferences. Public browsing, calculators, and guest
              comparisons remain available without signing in.
            </p>

            {!isConfigured && (
              <div className="mt-5 rounded-[var(--av-radius-sm)] border border-[rgba(245,158,11,0.35)] bg-[#19140c] p-3.5 text-left text-xs text-[#fde68a]">
                <p className="font-medium">Supabase Not Configured Locally</p>
                <p className="mt-1 opacity-85">
                  Populate <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in <code>.env.local</code> to activate Supabase Authentication and profile persistence.
                </p>
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button
                onClick={() => {
                  setAuthModalMode('login');
                  setAuthModalOpen(true);
                }}
                variant="primary"
              >
                Sign In
              </Button>
              <Button
                onClick={() => {
                  setAuthModalMode('register');
                  setAuthModalOpen(true);
                }}
                variant="secondary"
              >
                Create Account
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
            {/* Account Summary & Profile Form */}
            <div className="lg:col-span-6 space-y-6">
              <div className="av-surface-panel p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[var(--av-border-subtle)]">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
                      Account Email
                    </p>
                    <p className="mt-1 font-mono text-sm text-[var(--av-text-primary)]">
                      {user?.email}
                    </p>
                  </div>

                  {isEmailVerified ? (
                    <Badge tone="success">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      <span>Email Verified</span>
                    </Badge>
                  ) : (
                    <Badge tone="neutral">Verification Pending</Badge>
                  )}
                </div>

                {!isEmailVerified && (
                  <div className="mb-5 rounded-[var(--av-radius-sm)] border border-[rgba(245,158,11,0.35)] bg-[#19140c] p-3.5 text-xs text-[#fde68a] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {verifySent
                          ? 'Verification email re-sent. Check your inbox.'
                          : 'Your email address is not verified yet.'}
                      </span>
                    </div>
                    {!verifySent && (
                      <button
                        type="button"
                        onClick={handleResendVerification}
                        className="inline-flex items-center gap-1 font-mono text-[11px] underline shrink-0 cursor-pointer"
                      >
                        <Mail className="h-3 w-3" aria-hidden="true" />
                        <span>Resend</span>
                      </button>
                    )}
                  </div>
                )}

                {(passwordRecoveryMode || inviteSetupMode) && (
                  <div className="mb-5 rounded-[var(--av-radius-sm)] border border-[var(--av-border-accent)] bg-[var(--av-accent-blue-soft)]/30 p-3.5 text-xs text-[var(--av-accent-ice)]">
                    {inviteSetupMode
                      ? 'Welcome! Set a password below in Account Security to finish activating your invited account.'
                      : 'Recovery session active—update your password below in Account Security.'}
                  </div>
                )}

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <h2 className="font-display text-lg font-semibold text-[var(--av-text-primary)]">
                    Personal Details
                  </h2>

                  <div>
                    <label htmlFor="profile-fullname" className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="profile-fullname"
                      type="text"
                      maxLength={80}
                      value={profileForm.fullName}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, fullName: e.target.value }))
                      }
                      placeholder="Your name"
                      className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-[var(--av-text-primary)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="profile-phone" className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5">
                        Phone Number
                      </label>
                      <input
                        id="profile-phone"
                        type="tel"
                        value={profileForm.phone}
                        onChange={(e) =>
                          setProfileForm((p) => ({ ...p, phone: e.target.value }))
                        }
                        placeholder="+91 98XXXXXXXX"
                        className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-[var(--av-text-primary)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="profile-city" className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5">
                        City (India)
                      </label>
                      <input
                        id="profile-city"
                        type="text"
                        maxLength={60}
                        value={profileForm.city}
                        onChange={(e) =>
                          setProfileForm((p) => ({ ...p, city: e.target.value }))
                        }
                        placeholder="e.g., Bengaluru"
                        className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-[var(--av-text-primary)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="profile-vehicle-type" className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5">
                      Primary Interest
                    </label>
                    <select
                      id="profile-vehicle-type"
                      value={profileForm.preferredVehicleType}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          preferredVehicleType: e.target.value,
                        }))
                      }
                      className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-[var(--av-text-primary)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
                    >
                      <option value="any">Cars &amp; Motorcycles</option>
                      <option value="car">Cars Only</option>
                      <option value="bike">Motorcycles Only</option>
                    </select>
                  </div>

                  {profileStatus.message && (
                    <div
                      role="status"
                      className={cn(
                        'flex items-center gap-2 rounded-[var(--av-radius-xs)] px-3 py-2 text-xs border',
                        profileStatus.type === 'error'
                          ? 'border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] text-[#fecaca]'
                          : 'border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] text-[#6ee7b7]'
                      )}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{profileStatus.message}</span>
                    </div>
                  )}

                  <Button type="submit" disabled={savingProfile} variant="primary">
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
                  </Button>
                </form>
              </div>
            </div>

            {/* Automotive Preferences for AI Advisor */}
            <div className="lg:col-span-6">
              <form onSubmit={handleSavePrefs} className="av-surface-panel p-6 space-y-5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-accent-ice)] mb-1">
                    AI Advisor Personalization
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[var(--av-text-primary)]">
                    Automotive Preferences
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="pref-vehicle-type" className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5">
                      Preferred Category
                    </label>
                    <select
                      id="pref-vehicle-type"
                      value={prefsForm.preferredVehicleType}
                      onChange={(e) =>
                        setPrefsForm((p) => ({
                          ...p,
                          preferredVehicleType: e.target.value,
                        }))
                      }
                      className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-[var(--av-text-primary)] border border-[var(--av-border-default)]"
                    >
                      <option value="any">No preference</option>
                      <option value="car">Car</option>
                      <option value="bike">Motorcycle</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="pref-usage" className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5">
                      Typical Usage
                    </label>
                    <select
                      id="pref-usage"
                      value={prefsForm.preferredUsage}
                      onChange={(e) =>
                        setPrefsForm((p) => ({ ...p, preferredUsage: e.target.value }))
                      }
                      className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-[var(--av-text-primary)] border border-[var(--av-border-default)]"
                    >
                      {GUIDED_USAGE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="pref-budget-min" className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5">
                      Minimum Budget (₹)
                    </label>
                    <input
                      id="pref-budget-min"
                      type="number"
                      min={0}
                      step={50000}
                      value={prefsForm.budgetMin}
                      onChange={(e) =>
                        setPrefsForm((p) => ({ ...p, budgetMin: e.target.value }))
                      }
                      placeholder="e.g. 800000"
                      className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 font-mono text-sm text-[var(--av-text-primary)] border border-[var(--av-border-default)]"
                    />
                  </div>

                  <div>
                    <label htmlFor="pref-budget-max" className="block text-xs font-medium text-[var(--av-text-primary)] mb-1.5">
                      Maximum Budget (₹)
                    </label>
                    <input
                      id="pref-budget-max"
                      type="number"
                      min={0}
                      step={50000}
                      value={prefsForm.budgetMax}
                      onChange={(e) =>
                        setPrefsForm((p) => ({ ...p, budgetMax: e.target.value }))
                      }
                      placeholder="e.g. 2000000"
                      className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 font-mono text-sm text-[var(--av-text-primary)] border border-[var(--av-border-default)]"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[var(--av-text-primary)] mb-2">
                    Preferred Fuel / Powertrains
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {GUIDED_FUEL_OPTIONS.filter((f) => f.value !== 'any').map((fuel) => {
                      const active = prefsForm.preferredFuelTypes.includes(fuel.value);
                      return (
                        <button
                          key={fuel.value}
                          type="button"
                          onClick={() => toggleFuelPref(fuel.value)}
                          aria-pressed={active}
                          className={cn(
                            'px-3 py-1.5 rounded-[var(--av-radius-xs)] border text-xs transition-colors cursor-pointer',
                            active
                              ? 'bg-[var(--av-accent-violet-soft)] border-[rgba(139,92,246,0.5)] text-[#ddd6fe]'
                              : 'bg-[var(--av-bg-primary)] border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white'
                          )}
                        >
                          {fuel.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Marketing Email Consent & Topics */}
                <div className="pt-3 border-t border-[var(--av-border-subtle)] space-y-3">
                  <label className="flex items-start gap-2.5 text-xs text-[var(--av-text-primary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prefsForm.marketingOptIn}
                      onChange={(e) =>
                        setPrefsForm((p) => ({
                          ...p,
                          marketingOptIn: e.target.checked,
                        }))
                      }
                      className="mt-0.5"
                    />
                    <span>
                      Receive AutoVerse vehicle launch alerts &amp; platform updates by email
                      <span className="block text-[11px] text-[var(--av-text-muted)] mt-0.5">
                        Optional. You can opt out here anytime or via the unsubscribe link in any campaign email.
                      </span>
                    </span>
                  </label>

                  {prefsForm.marketingOptIn && (
                    <div className="flex flex-wrap gap-2 pl-6">
                      {[
                        { id: 'new_vehicles', label: 'New Vehicle Launches' },
                        { id: 'new_features', label: 'New Features & Tools' },
                        { id: 'platform_updates', label: 'Catalog Updates' },
                      ].map((t) => {
                        const active = prefsForm.communicationTopics.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => toggleTopicPref(t.id)}
                            aria-pressed={active}
                            className={cn(
                              'px-2.5 py-1 rounded-[var(--av-radius-xs)] border text-[11px] cursor-pointer',
                              active
                                ? 'bg-[var(--av-accent-blue-soft)] border-[var(--av-border-accent)] text-[var(--av-accent-ice)]'
                                : 'bg-[var(--av-bg-primary)] border-[var(--av-border-subtle)] text-[var(--av-text-secondary)]'
                            )}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {prefsStatus.message && (
                  <div
                    role="status"
                    className={cn(
                      'flex items-center gap-2 rounded-[var(--av-radius-xs)] px-3 py-2 text-xs border',
                      prefsStatus.type === 'error'
                        ? 'border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] text-[#fecaca]'
                        : 'border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] text-[#6ee7b7]'
                    )}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{prefsStatus.message}</span>
                  </div>
                )}

                <Button type="submit" disabled={savingPrefs} variant="secondary">
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>{savingPrefs ? 'Saving...' : 'Save Preferences'}</span>
                </Button>
              </form>

              {/* Account Security: Change Email & Password + Reauthentication */}
              <div className="mt-6 av-surface-panel p-6 space-y-6">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-accent-ice)] mb-1">
                    Credentials &amp; Verification
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[var(--av-text-primary)]">
                    Account Security
                  </h2>
                </div>

                {/* Change Email Address */}
                <form
                  onSubmit={handleEmailChangeSubmit}
                  className="space-y-3 pb-6 border-b border-[var(--av-border-subtle)]"
                  noValidate
                >
                  <label
                    htmlFor="profile-new-email"
                    className="block text-xs font-medium text-[var(--av-text-primary)]"
                  >
                    Change Account Email
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      id="profile-new-email"
                      type="email"
                      autoComplete="email"
                      value={newEmailInput}
                      onChange={(e) => setNewEmailInput(e.target.value)}
                      placeholder="new-email@example.com"
                      className="h-10 flex-1 rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-[var(--av-text-primary)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
                    />
                    <Button
                      type="submit"
                      disabled={savingEmail}
                      variant="secondary"
                      size="sm"
                      className="h-10 shrink-0"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{savingEmail ? 'Sending...' : 'Update Email'}</span>
                    </Button>
                  </div>

                  {emailChangeStatus.message && (
                    <div
                      role={emailChangeStatus.type === 'error' ? 'alert' : 'status'}
                      className={cn(
                        'flex items-start gap-2 rounded-[var(--av-radius-xs)] px-3 py-2 text-xs border',
                        emailChangeStatus.type === 'error'
                          ? 'border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] text-[#fecaca]'
                          : 'border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] text-[#6ee7b7]'
                      )}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{emailChangeStatus.message}</span>
                    </div>
                  )}
                </form>

                {/* Change Password & Reauthentication */}
                <form onSubmit={handlePasswordResetUpdate} className="space-y-3.5" noValidate>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--av-text-primary)]">
                      Update Password
                    </span>
                    <button
                      type="button"
                      onClick={handleSendReauthCode}
                      disabled={reauthSending}
                      className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--av-accent-ice)] hover:underline cursor-pointer disabled:opacity-60"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {reauthSending ? 'Sending Code...' : 'Send Reauth Security Code'}
                      </span>
                    </button>
                  </div>

                  {reauthNotice && (
                    <div
                      role="status"
                      className="flex items-start gap-2 rounded-[var(--av-radius-xs)] border border-[var(--av-border-accent)] bg-[var(--av-accent-blue-soft)]/35 px-3 py-2 text-xs text-[var(--av-accent-ice)]"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{reauthNotice}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="profile-new-password"
                        className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--av-text-muted)] mb-1"
                      >
                        New Password
                      </label>
                      <input
                        id="profile-new-password"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min 8 characters"
                        className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-[var(--av-text-primary)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="profile-confirm-password"
                        className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--av-text-muted)] mb-1"
                      >
                        Confirm Password
                      </label>
                      <input
                        id="profile-confirm-password"
                        type="password"
                        autoComplete="new-password"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="Repeat password"
                        className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-[var(--av-text-primary)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-reauth-code"
                      className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--av-text-muted)] mb-1"
                    >
                      Security Code (Optional unless Reauthentication required)
                    </label>
                    <input
                      id="profile-reauth-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      value={reauthCode}
                      onChange={(e) =>
                        setReauthCode(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="6-digit code from Reauthentication email"
                      className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 font-mono text-sm text-[var(--av-text-primary)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
                    />
                  </div>

                  {pwStatus.message && (
                    <div
                      role={pwStatus.type === 'error' ? 'alert' : 'status'}
                      className={cn(
                        'flex items-start gap-2 rounded-[var(--av-radius-xs)] px-3 py-2 text-xs border',
                        pwStatus.type === 'error'
                          ? 'border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] text-[#fecaca]'
                          : 'border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] text-[#6ee7b7]'
                      )}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{pwStatus.message}</span>
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={savingPassword}
                    variant="secondary"
                    size="sm"
                  >
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
                  </Button>
                </form>
              </div>
            </div>
          </div>
        )}
      </Container>

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}

export default ProfilePage;
