/**
 * pages/onboarding.jsx
 * Post-signup setup wizard -- Business Details -> Google Link -> Starting
 * Point (Google numbers) -> Complete. Link and starting-point numbers are
 * both mandatory -- no skip, since the "Your results" comparison later
 * needs a real baseline.
 * Reached right after signup, and as a forced redirect for anyone whose
 * business still has onboarding_completed: false.
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import SEO from '../components/SEO';

const BUSINESS_TYPES = [
  { value: 'salon',       label: 'Salon / Spa' },
  { value: 'barbershop',  label: 'Barbershop / Hair Studio' },
  { value: 'gym',         label: 'Gym / Fitness' },
  { value: 'dental',      label: 'Dental Clinic' },
  { value: 'clinic',      label: 'Medical Clinic' },
  { value: 'restaurant',  label: 'Restaurant / Cafe' },
  { value: 'retail',      label: 'Retail Store' },
  { value: 'auto',        label: 'Auto Service' },
  { value: 'real_estate', label: 'Real Estate' },
  { value: 'education',   label: 'Education / Coaching' },
  { value: 'pet_care',    label: 'Pet Care / Veterinary' },
  { value: 'other',       label: 'Other' },
];

const STEPS = ['business', 'google', 'starting_point', 'complete'];
const STEP_NUMBERS = { business: 2, google: 3, starting_point: 4 }; // 'Step X of 5' -- 1 is Account Details on /signup

function StepDots({ current }) {
  return (
    <div className="flex items-center justify-center gap-1.5 mb-1">
      {[1, 2, 3, 4, 5].map(function(n) {
        return (
          <span
            key={n}
            className={'h-2 rounded-full transition-all ' +
              (n === current ? 'w-6 bg-brand-500' : n < current ? 'w-2 bg-brand-500/50' : 'w-2 bg-white/15')}
          />
        );
      })}
    </div>
  );
}

export default function OnboardingPage() {
  const { isAuthenticated, isLoading: authLoading, user, updateUser } = useAuth();
  const router = useRouter();

  const [pageLoading, setPageLoading] = useState(true);
  const [step, setStep] = useState('business');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Business Details
  const [name, setName] = useState('');
  const [type, setType] = useState('salon');
  const [typeOther, setTypeOther] = useState('');
  const [logoUrl, setLogoUrl] = useState(null);
  const [logoUploading, setLogoUploading] = useState(false);

  // Google Link
  const [googleUrl, setGoogleUrl] = useState('');
  const [showGoogleHelp, setShowGoogleHelp] = useState(false);
  const [gCount, setGCount] = useState('');
  const [gRating, setGRating] = useState('');

  useEffect(function() {
    if (authLoading) return;
    if (!isAuthenticated) { router.replace('/login'); return; }

    var load = async function() {
      try {
        var res = await api.get('/business/my-settings');
        var b = res.data.data;
        if (b.onboarding_completed) { router.replace('/dashboard'); return; }
        setLogoUrl(b.brand_logo_url || null);
      } catch (e) {
        // If we can't load settings, still let them proceed with the wizard --
        // each step saves independently, so this isn't fatal.
      } finally {
        setPageLoading(false);
      }
    };
    load();
  }, [authLoading, isAuthenticated, router]);

  const handleLogoChange = async (e) => {
    var file = e.target.files[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      var formData = new FormData();
      formData.append('logo', file);
      var res = await api.post('/business/my-logo', formData);
      setLogoUrl(res.data.data.brand_logo_url);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload photo.');
    } finally {
      setLogoUploading(false);
      e.target.value = '';
    }
  };

  const goNext = async (patch) => {
    setError('');
    setSaving(true);
    try {
      if (patch) await api.patch('/business/my-settings', patch);
      var idx = STEPS.indexOf(step);
      setStep(STEPS[idx + 1]);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const goBack = () => {
    setError('');
    var idx = STEPS.indexOf(step);
    if (idx > 0) setStep(STEPS[idx - 1]);
  };

  const handleBusinessNext = (e) => {
    e.preventDefault();
    if (!name.trim()) { setError('Please enter your business name.'); return; }
    if (type === 'other' && !typeOther.trim()) { setError('Please tell us what kind of business you have.'); return; }
    goNext({ name: name.trim(), type, type_other: type === 'other' ? typeOther.trim() : '' });
  };

  const handleGoogleNext = async (e) => {
    e.preventDefault();
    var trimmed = googleUrl.trim();
    if (!trimmed) {
      setError('Please paste your Google review link to continue.');
      return;
    }
    if (!trimmed.startsWith('https://')) {
      setError('This must be a secure link starting with https://');
      return;
    }
    goNext({ google_review_url: trimmed });
  };

  // The owner's current Google numbers, saved as their starting point for
  // the "Your results" comparison later. Its own step now, and mandatory --
  // a 0-review business can still continue without a rating, since Google
  // itself has no rating to show until there's at least one review.
  const handleStartingPointNext = async (e) => {
    e.preventDefault();
    var countText = gCount.trim();
    if (!countText) {
      setError('Please enter your current Google review count to continue.');
      return;
    }
    if (!/^\d+$/.test(countText)) {
      setError('Enter your Google review count as a whole number, e.g. 182.');
      return;
    }
    var countNum = parseInt(countText, 10);
    var ratingNum = Number(gRating);
    if (countNum > 0 && !(ratingNum >= 1 && ratingNum <= 5)) {
      setError('Enter your Google rating between 1 and 5, e.g. 4.3.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await api.put('/business/my-google-numbers', { kind: 'baseline', review_count: countNum, rating: countNum > 0 ? ratingNum : null });
      var idx = STEPS.indexOf(step);
      setStep(STEPS[idx + 1]);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async () => {
    setSaving(true);
    try {
      await api.patch('/business/my-settings', { onboarding_completed: true });
      updateUser({ onboarding_completed: true });
    } catch (e) {
      // Even if this fails, don't trap them here -- worst case the wizard
      // shows once more next time.
    } finally {
      router.replace('/dashboard');
    }
  };

  if (authLoading || pageLoading) return null;

  return (
    <div className="min-h-screen bg-sidebar flex items-start sm:items-center justify-center p-4 py-8 relative overflow-hidden">
      <SEO title="Set Up Your Business" description="Finish setting up your GroX account." path="/onboarding" />

      {/* Full-page background */}
      <img
        src="/login-background.jpg"
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-black/55" />

      <div className="relative w-full max-w-sm">

        {step !== 'complete' && <StepDots current={STEP_NUMBERS[step]} />}

        <div className="bg-[#14102b]/80 backdrop-blur-xl border border-white/15 rounded-2xl p-8 shadow-2xl shadow-black/50">

          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-start gap-2">
              <span className="mt-0.5 shrink-0">{'\u26A0'}</span>
              <span>{error}</span>
            </div>
          )}

          {step === 'business' && (
            <>
              <h1 className="text-white text-xl font-bold mb-1">Tell us about your business</h1>
              <p className="text-white/40 text-sm mb-6">This helps us personalize your setup.</p>

              <form onSubmit={handleBusinessNext} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-white/70 mb-1.5">Business Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Glow Salon, Fitness First..."
                    className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600/50 focus:border-purple-600/50 transition-colors duration-150"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-white/70 mb-1.5">Business Type</label>
                  <select
                    required
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-600/50 focus:border-purple-600/50 transition-colors duration-150"
                  >
                    {BUSINESS_TYPES.map(function(t) {
                      return <option key={t.value} value={t.value} className="bg-gray-900">{t.label}</option>;
                    })}
                  </select>
                  {type === 'other' && (
                    <input
                      type="text"
                      required
                      value={typeOther}
                      onChange={(e) => setTypeOther(e.target.value)}
                      placeholder="Tell us what kind of business, e.g. Photography Studio"
                      maxLength={50}
                      className="w-full mt-2 px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600/50 focus:border-purple-600/50 transition-colors duration-150"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-white/70 mb-1.5">Business Photo</label>
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-full bg-brand-500/10 flex items-center justify-center overflow-hidden shrink-0">
                      {logoUrl ? (
                        <img src={logoUrl} alt="Business logo" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-brand-500">
                          <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M14 8h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <label className="inline-block bg-white/10 hover:bg-white/15 text-white/70 text-xs font-semibold px-3.5 py-2.5 rounded-lg cursor-pointer transition-colors">
                        {logoUploading ? 'Uploading...' : 'Add Photo'}
                        <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleLogoChange} disabled={logoUploading} />
                      </label>
                      <p className="text-white/25 text-[11px] mt-1.5 leading-snug">Show your business to customers</p>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 rounded-xl bg-gradient-to-b from-brand-500 to-brand-600 shadow-glow-sm hover:shadow-glow hover:-translate-y-px text-white font-bold text-sm active:scale-[0.98] transition-all duration-200 disabled:opacity-50 mt-2"
                >
                  {saving ? 'Saving...' : 'Next'}
                </button>
              </form>
            </>
          )}

          {step === 'google' && (
            <>
              <button
                type="button"
                onClick={goBack}
                className="text-white/30 hover:text-white/60 text-sm mb-4 -ml-1 transition-colors"
                aria-label="Back"
              >
                {'\u2190'}
              </button>
              <h1 className="text-white text-xl font-bold mb-1">Connect your Google review link</h1>
              <p className="text-white/40 text-sm mb-6">Copy and paste your Google review link. You can find it in your Google Business Profile.</p>

              <form onSubmit={handleGoogleNext} className="space-y-3">
                <input
                  type="url"
                  required
                  value={googleUrl}
                  onChange={(e) => setGoogleUrl(e.target.value)}
                  placeholder="https://g.page/r/..."
                  className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600/50 focus:border-purple-600/50 transition-colors duration-150"
                />

                <button
                  type="button"
                  onClick={function() { setShowGoogleHelp(!showGoogleHelp); }}
                  className="text-xs font-semibold text-brand-500/80 hover:text-brand-500 inline-flex items-center gap-1"
                >
                  {showGoogleHelp ? '\u2212' : '+'} How to find your link?
                </button>
                {showGoogleHelp && (
                  <div className="bg-white/5 rounded-xl p-3.5 text-xs text-white/50 space-y-1.5">
                    <p>{'1. Go to '}<a href="https://business.google.com" target="_blank" rel="noopener noreferrer" className="text-brand-500/80 underline">business.google.com</a>{' and sign in.'}</p>
                    <p>{'2. Select your business, then look for "Get more reviews" or "Ask for reviews".'}</p>
                    <p>{'3. Copy the link Google shows you, and paste it above.'}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 rounded-xl bg-gradient-to-b from-brand-500 to-brand-600 shadow-glow-sm hover:shadow-glow hover:-translate-y-px text-white font-bold text-sm active:scale-[0.98] transition-all duration-200 disabled:opacity-50 mt-2"
                >
                  {saving ? 'Saving...' : 'Next'}
                </button>
              </form>
            </>
          )}

          {step === 'starting_point' && (
            <>
              <button
                type="button"
                onClick={goBack}
                className="text-white/30 hover:text-white/60 text-sm mb-4 -ml-1 transition-colors"
                aria-label="Back"
              >
                {'\u2190'}
              </button>

              <div className="flex items-start gap-3 mb-5">
                <span className="w-10 h-10 rounded-full bg-purple-600/10 flex items-center justify-center shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="1.8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-7-7.58-7-12a7 7 0 1114 0c0 4.42-7 12-7 12z" />
                    <circle cx="12" cy="9" r="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <div>
                  <h1 className="text-white text-lg font-bold">Set your starting point</h1>
                  <p className="text-white/40 text-sm mt-0.5">Before GroX starts tracking your growth, we need your current Google numbers.</p>
                </div>
              </div>

              <form onSubmit={handleStartingPointNext} className="space-y-4">
                <div className="bg-white/5 rounded-xl p-3.5">
                  <p className="text-white/70 text-xs font-semibold mb-2">Where do I find these?</p>
                  <ol className="space-y-1.5 mb-3">
                    <li className="flex items-start gap-2 text-xs text-white/50">
                      <span className="w-4 h-4 rounded-full bg-brand-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">1</span>
                      Open Google Maps or Google Search.
                    </li>
                    <li className="flex items-start gap-2 text-xs text-white/50">
                      <span className="w-4 h-4 rounded-full bg-brand-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">2</span>
                      Search for your business name.
                    </li>
                    <li className="flex items-start gap-2 text-xs text-white/50">
                      <span className="w-4 h-4 rounded-full bg-brand-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">3</span>
                      <span>On your business profile, you'll see your rating (e.g. 4.3) and total reviews (e.g. 182).</span>
                    </li>
                  </ol>
                  <div className="bg-white rounded-lg p-3 max-w-[220px] mx-auto shadow-sm">
                    <p className="text-[10px] font-bold text-gray-500 mb-1">Google</p>
                    <p className="text-xs font-semibold text-gray-900">Your Business</p>
                    <p className="text-[11px] text-gray-600 mb-2">{'4.3 \u2605\u2605\u2605\u2605\u2606 (182)'}</p>
                    <div className="flex gap-1.5">
                      <span className="text-[9px] px-2 py-1 rounded bg-gray-100 text-gray-500">Call</span>
                      <span className="text-[9px] px-2 py-1 rounded bg-gray-100 text-gray-500">Directions</span>
                      <span className="text-[9px] px-2 py-1 rounded bg-gray-100 text-gray-500">Share</span>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-white/70 text-xs font-semibold mb-2">Enter your current Google numbers below:</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-white/40 mb-1">Total Google reviews</label>
                      <input
                        type="number" inputMode="numeric" min="0" required value={gCount}
                        onChange={(e) => setGCount(e.target.value)}
                        placeholder="e.g. 182"
                        className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600/50 focus:border-purple-600/50 transition-colors duration-150"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-white/40 mb-1">Google rating</label>
                      <input
                        type="number" inputMode="decimal" step="0.1" min="1" max="5" value={gRating}
                        onChange={(e) => setGRating(e.target.value)}
                        placeholder="e.g. 4.3 / 5"
                        className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600/50 focus:border-purple-600/50 transition-colors duration-150"
                      />
                    </div>
                  </div>
                  <p className="text-white/35 text-[11px] flex items-start gap-1.5 mt-2">
                    <span className="shrink-0">{'\u2139'}</span>
                    <span>These numbers are your starting point. We'll use them to show how your reviews and rating grow over time.</span>
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 rounded-xl bg-gradient-to-b from-brand-500 to-brand-600 shadow-glow-sm hover:shadow-glow hover:-translate-y-px text-white font-bold text-sm active:scale-[0.98] transition-all duration-200 disabled:opacity-50 mt-2"
                >
                  {saving ? 'Saving...' : 'Next'}
                </button>
              </form>
            </>
          )}

          {step === 'complete' && (
            <div className="text-center py-2">
              <div className="w-16 h-16 rounded-full bg-gradient-to-b from-brand-500 to-brand-600 shadow-glow flex items-center justify-center mx-auto mb-5">
                <svg width="28" height="28" fill="none" stroke="white" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-white text-xl font-bold mb-2">You're all set!</h1>
              <p className="text-white/40 text-sm leading-relaxed mb-6">
                {'Your business is ready. Start sending review requests and watch your ratings grow.'}
              </p>
              <button
                onClick={handleComplete}
                disabled={saving}
                className="w-full py-3 rounded-xl bg-gradient-to-b from-brand-500 to-brand-600 shadow-glow-sm hover:shadow-glow hover:-translate-y-px text-white font-bold text-sm active:scale-[0.98] transition-all duration-200 disabled:opacity-50"
              >
                {saving ? 'Loading...' : 'Go to Dashboard'}
              </button>
            </div>
          )}

        </div>

        <p className="text-center mt-6">
          <span className="text-white/20 text-xs">Powered by </span>
          <span className="text-white/35 text-xs font-semibold">Adcend</span>
        </p>

      </div>
    </div>
  );
}