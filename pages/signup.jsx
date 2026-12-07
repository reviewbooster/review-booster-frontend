/**
 * pages/signup.jsx
 * Signup -- Welcome + Account Details. Creates the account and logs
 * the owner in immediately (no approval wait, no email verification step),
 * then hands off to /onboarding for the rest of the setup wizard.
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import SEO from '../components/SEO';

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', color: '', bar: '' };
  if (pw.length < 8) return { score: 0, label: 'Too short \u2014 min. 8 characters', color: 'text-red-500', bar: 'bg-red-400' };
  var points = 1; // meets the 8-character minimum
  if (pw.length >= 12) points++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) points++;
  if (/\d/.test(pw)) points++;
  if (/[^A-Za-z0-9]/.test(pw)) points++;
  if (points <= 1) return { score: 1, label: 'Weak', color: 'text-red-500', bar: 'bg-red-400' };
  if (points === 2) return { score: 2, label: 'Fair', color: 'text-amber-500', bar: 'bg-amber-400' };
  if (points === 3) return { score: 3, label: 'Good', color: 'text-blue-500', bar: 'bg-blue-400' };
  return { score: 4, label: 'Strong', color: 'text-green-600', bar: 'bg-green-500' };
}

export default function SignupPage() {
  const { isAuthenticated, isLoading, login } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState(1); // 1 = Welcome, 2 = Account Details

  const [ownerName,       setOwnerName]       = useState('');
  const [email,           setEmail]           = useState('');
  const [phone,           setPhone]           = useState('');
  const [password,        setPassword]        = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword,    setShowPassword]    = useState(false);
  const [showConfirmPw,   setShowConfirmPw]   = useState(false);
  const [error,           setError]           = useState('');
  const [loading,         setLoading]         = useState(false);

  // Engine B -- an incoming ?ref=CODE gets validated so we can show who
  // referred them and what discount applies, before they submit.
  const [refCode,     setRefCode]     = useState(null);
  const [referrerInfo, setReferrerInfo] = useState(null);

  useEffect(function() {
    if (!router.isReady) return;
    var q = router.query.ref;
    if (!q || typeof q !== 'string') return;
    setRefCode(q);
    api.get('/business-referrals/validate/' + encodeURIComponent(q))
      .then(function(res) { setReferrerInfo(res.data.data); })
      .catch(function() { /* invalid/expired code -- just proceed without the banner */ });
  }, [router.isReady, router.query.ref]);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [isLoading, isAuthenticated, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        // Business name/type are collected on the next screen (/onboarding);
        // the backend still requires *something* here, so we send a
        // placeholder the owner will immediately overwrite there.
        business_name:    ownerName.trim() + "'s Business",
        business_type:    'other',
        business_type_other: 'General',
        owner_name:       ownerName,
        email,
        phone,
        password,
        confirm_password: confirmPassword,
      };
      if (refCode) payload.ref = refCode;
      const res = await api.post('/auth/signup', payload);
      login(res.data);
      router.replace('/onboarding');
    } catch (err) {
      setError(err.response?.data?.error || 'Sign up failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (isLoading || isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-sidebar flex items-start sm:items-center justify-center p-4 py-8 relative overflow-hidden">
      <SEO title="Sign Up" description="Create your free GroX account and start collecting Google reviews today." path="/signup" />

      {/* Full-page background */}
      <img
        src="/login-background.jpg"
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-black/55" />

      <div className="relative w-full max-w-sm">

        {step === 1 ? (
          <>
            {/* Welcome screen */}
            <div className="bg-[#14102b]/80 backdrop-blur-xl border border-white/15 rounded-2xl p-8 shadow-2xl shadow-black/50 text-center">
              <div className="inline-flex items-center gap-2.5 mb-3">
                <img src="/icon-192.png" alt="GroX" className="w-10 h-10 rounded-xl shadow-lg shadow-purple-500/30" />
                <span className="text-white font-bold text-2xl tracking-tight text-left">
                  Gro<span className="text-brand-500">X</span>
                  <span className="block text-white/40 text-[11px] font-normal tracking-normal">More Reviews. More Customers.</span>
                </span>
              </div>

              {referrerInfo && (
                <div className="my-5 p-3.5 rounded-lg bg-brand-500/10 border border-brand-500/20 text-sm flex items-start gap-2 text-left">
                  <span className="mt-0.5 shrink-0">{'\uD83C\uDF81'}</span>
                  <span className="text-white/70">
                    {'Referred by '}<span className="font-semibold text-white">{referrerInfo.referrer_name}</span>
                    {referrerInfo.referred_discount_pct > 0
                      ? ' \u2014 you\u2019ll get ' + referrerInfo.referred_discount_pct + '% off your first plan.'
                      : '.'}
                  </span>
                </div>
              )}

              <h1 className="text-white text-xl font-bold mt-5 mb-2">Get more reviews.<br />Grow your business.</h1>
              <p className="text-white/40 text-sm leading-relaxed mb-6">
                {'GroX helps you collect real customer feedback, boost your Google ratings, and turn happy customers into loyal fans.'}
              </p>

              <button
                type="button"
                onClick={function() { setStep(2); }}
                className="w-full py-3 rounded-xl bg-gradient-to-b from-brand-500 to-brand-600 shadow-glow-sm hover:shadow-glow hover:-translate-y-px text-white font-bold text-sm active:scale-[0.98] transition-all duration-200"
              >
                Get Started
              </button>
            </div>

            <p className="text-center text-white/25 text-xs mt-6">
              Already have an account?{' '}
              <a href="/login" className="text-brand-500/70 hover:text-brand-500 font-semibold transition-colors duration-150">Sign in</a>
            </p>
          </>
        ) : (
          <>
            {/* Account Details screen */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-2.5 mb-3">
                <img src="/icon-192.png" alt="GroX" className="w-9 h-9 rounded-xl shadow-lg shadow-purple-500/30" />
                <span className="text-white font-bold text-2xl tracking-tight">
                  Gro<span className="text-brand-500">X</span>
                </span>
              </div>
              <p className="text-white/40 text-sm">Create your account</p>
            </div>

            <div className="bg-[#14102b]/80 backdrop-blur-xl border border-white/15 rounded-2xl p-8 shadow-2xl shadow-black/50">
              <button
                type="button"
                onClick={function() { setStep(1); }}
                className="text-white/30 hover:text-white/60 text-sm mb-4 -ml-1 transition-colors"
              >
                {'\u2190'}
              </button>

              {error && (
                <div className="mb-5 p-3.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-start gap-2">
                  <span className="mt-0.5 shrink-0">{'\u26A0'}</span>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-white/70 mb-1.5">Your Name</label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Rahul Sharma"
                    className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-4 focus:ring-brand-500/20 focus:border-brand-500/60 transition-all duration-200"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-white/70 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-4 focus:ring-brand-500/20 focus:border-brand-500/60 transition-all duration-200"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-white/70 mb-1.5">Phone Number</label>
                  <div className="flex gap-2">
                    <span className="flex items-center px-3.5 py-3 rounded-xl border border-white/10 bg-white/5 text-white/60 text-sm font-medium shrink-0">+91</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      pattern="[6-9][0-9]{9}"
                      maxLength={10}
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="98765 43210"
                      className="flex-1 min-w-0 px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-4 focus:ring-brand-500/20 focus:border-brand-500/60 transition-all duration-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-white/70 mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 8 characters"
                      className="w-full px-4 py-3 pr-11 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-4 focus:ring-brand-500/20 focus:border-brand-500/60 transition-all duration-200"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(function(v) { return !v; })}
                      aria-label="Toggle password visibility"
                      className="absolute inset-y-0 right-0 flex items-center px-3.5 text-white/30 hover:text-white/70 transition-colors duration-150">
                      {showPassword ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {password.length > 0 && (function() {
                    var s = getPasswordStrength(password);
                    return (
                      <div className="mt-1.5">
                        <div className="flex gap-1 mb-1">
                          {[1, 2, 3, 4].map(function(i) {
                            return <div key={i} className={'h-1 flex-1 rounded-full transition-colors ' + (i <= s.score ? s.bar : 'bg-white/10')} />;
                          })}
                        </div>
                        <p className={'text-[11px] font-medium ' + s.color}>{s.label}</p>
                      </div>
                    );
                  })()}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-white/70 mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat your password"
                      className="w-full px-4 py-3 pr-11 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/25 text-sm focus:outline-none focus:ring-4 focus:ring-brand-500/20 focus:border-brand-500/60 transition-all duration-200"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw(function(v) { return !v; })}
                      aria-label="Toggle confirm password visibility"
                      className="absolute inset-y-0 right-0 flex items-center px-3.5 text-white/30 hover:text-white/70 transition-colors duration-150">
                      {showConfirmPw ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-gradient-to-b from-brand-500 to-brand-600 shadow-glow-sm hover:shadow-glow hover:-translate-y-px text-white font-bold text-sm active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2">
                  {loading ? (
                    <>
                      <span className="spinner w-4 h-4" />
                      Creating account...
                    </>
                  ) : 'Create Account'}
                </button>
              </form>
            </div>
          </>
        )}

        <p className="text-center mt-6">
          <span className="text-white/20 text-xs">Powered by </span>
          <span className="text-white/35 text-xs font-semibold">Adcend</span>
        </p>

      </div>
    </div>
  );
}
