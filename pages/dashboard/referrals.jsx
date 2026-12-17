/**
 * pages/dashboard/referrals.jsx
 * "Redeem a Referral" â€” the only place referral attribution actually
 * happens. Staff type the code a walk-in customer shows them, confirm who
 * referred them, and record the new customer. Also surfaces which
 * customers have earned a reward, and lets the owner edit the program's
 * offer/reward text.
 */
import { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import withAuth from '../../components/withAuth';
import api from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import StaffPicker from '../../components/StaffPicker';

const AVATAR_COLORS = ['#702CEB', '#8B4AEF', '#A78BFA', '#6D28D9', '#B79CF7'];
function avatarBg(idx) { return AVATAR_COLORS[idx % AVATAR_COLORS.length]; }

// Example placeholders shown in Settings, tailored to the business's own
// type so a gym owner sees gym examples, a dental clinic sees dental
// examples, etc. Falls back to a generic pair for 'other' or unknown types.
const TYPE_EXAMPLES = {
  salon:       { offer: 'Get 10% off your first visit',       reward: '1 free haircut' },
  barbershop:  { offer: 'Get 10% off your first visit',       reward: '1 free haircut' },
  gym:         { offer: 'Get a free trial session',           reward: '1 free month membership' },
  dental:      { offer: 'Get a free dental consultation',     reward: '1 free teeth cleaning' },
  clinic:      { offer: 'Get a free first consultation',      reward: '1 free check-up' },
  restaurant:  { offer: 'Get a free dessert with your order', reward: '1 free meal' },
  retail:      { offer: 'Get 10% off your first purchase',    reward: 'A free gift' },
  auto:        { offer: 'Get a free vehicle inspection',      reward: '1 free service' },
  real_estate: { offer: 'Get a free property consultation',   reward: 'A referral bonus' },
  education:   { offer: 'Get a free trial class',             reward: '1 free class' },
  pet_care:    { offer: 'Get 10% off your first visit',       reward: '1 free grooming session' },
  other:       { offer: 'Get a special welcome offer',        reward: 'A reward of your choice' },
};
function examplesFor(businessType) {
  return TYPE_EXAMPLES[businessType] || TYPE_EXAMPLES.other;
}

function RedeemCard() {
  const { user } = useAuth();
  const [code,        setCode]        = useState('');
  const [lookupState, setLookupState] = useState('idle'); // idle | loading | found | notfound
  const [lookup,      setLookup]      = useState(null);
  const [name,        setName]        = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone,       setPhone]       = useState('');
  const [email,       setEmail]       = useState('');
  const [submitting,  setSubmitting]  = useState(false);
  const [error,       setError]       = useState('');
  const [result,      setResult]      = useState(null);
  const [redeemedBy,  setRedeemedBy]  = useState(null);

  var handleLookup = async function (e) {
    if (e) e.preventDefault();
    var clean = code.trim().toUpperCase();
    if (!clean) return;
    setLookupState('loading');
    setError('');
    setResult(null);
    try {
      var res = await api.get('/referrals/lookup/' + clean);
      setLookup(res.data.data);
      setLookupState('found');
    } catch (err) {
      setLookupState('notfound');
      setError(err.response?.data?.error || 'No customer has this code.');
    }
  };

  var resetAll = function () {
    setCode(''); setLookupState('idle'); setLookup(null);
    setName(''); setPhone(''); setEmail(''); setError(''); setResult(null); setRedeemedBy(null);
  };

  var handleRedeem = async function (e) {
    e.preventDefault();
    setError('');
    if (!name.trim()) { setError('Please enter the new customer\u2019s name.'); return; }
    setSubmitting(true);
    try {
      var payload = {
        code: lookup.code,
        name: name.trim(),
        phone: phone.trim() ? countryCode + phone.trim().replace(/^0+/, '') : null,
        email: email.trim() || null,
        redeemed_by: redeemedBy,
      };
      // Only sent when this owner has an active branch selected (multi-location
      // businesses) -- single-location businesses have no picker and the
      // backend auto-resolves their one location on its own.
      if (user?.active_location_id) payload.location_id = user.active_location_id;
      var res = await api.post('/referrals/redeem', payload);
      setResult(res.data.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  var inputBase = 'rounded-xl px-4 py-3 text-sm outline-none border border-transparent focus:bg-white focus:border-purple-400 focus:ring-4 focus:ring-purple-200/60 transition-all duration-200 placeholder-purple-300';
  var inputStyle = { backgroundColor: RB.lav, color: RB.text };
  var primaryBtnStyle = { backgroundColor: RB.primary, boxShadow: '0 8px 18px -8px rgba(112,44,235,0.6)' };

  if (result) {
    return (
      <div className="p-5 mb-4 text-center" style={CARD_STYLE}>
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl" style={{ backgroundColor: '#EFE6FF' }}>
          <RbIcon name="gift" size={26} />
        </div>
        <p className="text-base font-extrabold mb-1" style={{ color: RB.text }}>{name} added as a new customer!</p>
        <p className="text-xs mb-4" style={{ color: RB.muted }}>
          {lookup.referrer_name + ' now has ' + result.redeemed_count + ' verified referral' + (result.redeemed_count === 1 ? '' : 's') + '.'}
        </p>
        {result.reward_just_earned && (
          <div className="rounded-xl p-3 mb-4" style={{ backgroundColor: '#F1E9FF' }}>
            <p className="text-xs font-semibold" style={{ color: RB.primary }}>
              {'\uD83C\uDF81 ' + lookup.referrer_name + ' just earned a reward! Check the list below.'}
            </p>
          </div>
        )}
        <button
          onClick={resetAll}
          className="px-5 py-2.5 rounded-xl text-white text-sm font-semibold transition-all duration-200 hover:-translate-y-px active:scale-[0.97]"
          style={primaryBtnStyle}
        >
          Redeem Another
        </button>
      </div>
    );
  }

  return (
    <div id="tour-referral-redeem" className="p-5 mb-4" style={CARD_STYLE}>
      <div className="flex items-center gap-3.5 mb-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: '#EFE6FF' }}>
          <RbIcon name="tag" size={24} />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-extrabold leading-tight" style={{ color: RB.text }}>Redeem a Referral</h2>
          <p className="text-xs mt-0.5" style={{ color: RB.muted }}>Enter the code the customer shows you at checkout.</p>
        </div>
      </div>

      {lookupState !== 'found' && (
        <form onSubmit={handleLookup} className="flex gap-2 mb-2">
          <input
            value={code}
            onChange={function (e) { setCode(e.target.value.toUpperCase()); }}
            placeholder="e.g. 7K4P2X"
            maxLength={20}
            className={inputBase + ' flex-1 min-w-0 font-mono tracking-widest text-center uppercase'}
            style={inputStyle}
          />
          <button
            type="submit"
            disabled={lookupState === 'loading' || !code.trim()}
            className="shrink-0 px-5 py-3 rounded-xl text-white text-sm font-semibold transition-all duration-200 hover:-translate-y-px active:scale-[0.97] disabled:opacity-50"
            style={primaryBtnStyle}
          >
            {lookupState === 'loading' ? '\u2026' : 'Look Up'}
          </button>
        </form>
      )}

      {lookupState === 'notfound' && error && (
        <div className="bg-red-50 text-red-500 text-xs rounded-lg px-3 py-2 mt-2">{error}</div>
      )}

      {lookupState === 'found' && lookup && (
        <>
          <div className="flex items-center gap-3 rounded-xl px-4 py-3 mb-4" style={{ backgroundColor: RB.lav }}>
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0"
              style={{ backgroundColor: RB.primary }}
            >
              {lookup.referrer_name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs" style={{ color: RB.muted }}>Referred by</p>
              <p className="text-sm font-semibold truncate" style={{ color: RB.text }}>{lookup.referrer_name}</p>
            </div>
            <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-white shrink-0" style={{ color: RB.primary }}>
              {lookup.redeemed_count + ' so far'}
            </span>
          </div>

          <form onSubmit={handleRedeem}>
            {error && (
              <div className="bg-red-50 text-red-500 text-xs rounded-lg px-3 py-2 mb-3">{error}</div>
            )}
            <div className="mb-3">
              <input
                type="text"
                placeholder="New customer's name"
                value={name}
                onChange={function (e) { setName(e.target.value); }}
                className={inputBase + ' w-full'}
                style={inputStyle}
              />
            </div>
            <div className="mb-3 flex gap-2">
              <select
                value={countryCode}
                onChange={function (e) { setCountryCode(e.target.value); }}
                className="rounded-xl px-2 text-sm outline-none border border-transparent focus:ring-4 focus:ring-purple-200/60 shrink-0"
                style={inputStyle}
              >
                <option value="+91">{'\uD83C\uDDEE\uD83C\uDDF3 +91'}</option>
                <option value="+1">{'\uD83C\uDDFA\uD83C\uDDF8 +1'}</option>
                <option value="+44">{'\uD83C\uDDEC\uD83C\uDDE7 +44'}</option>
                <option value="+971">{'\uD83C\uDDE6\uD83C\uDDEA +971'}</option>
                <option value="+65">{'\uD83C\uDDF8\uD83C\uDDEC +65'}</option>
              </select>
              <input
                type="tel"
                placeholder="Phone (optional)"
                value={phone}
                onChange={function (e) { setPhone(e.target.value); }}
                className={inputBase + ' flex-1 min-w-0'}
                style={inputStyle}
              />
            </div>
            <div className="mb-4">
              <input
                type="email"
                placeholder="Email (optional)"
                value={email}
                onChange={function (e) { setEmail(e.target.value); }}
                className={inputBase + ' w-full'}
                style={inputStyle}
              />
            </div>
            <StaffPicker value={redeemedBy} onChange={setRedeemedBy} label="Who redeemed this? (optional)" />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={resetAll}
                className="px-4 py-3 rounded-xl text-sm font-semibold transition-colors hover:bg-purple-100"
                style={{ backgroundColor: RB.lav, color: RB.primary }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-3 rounded-xl text-white text-sm font-semibold transition-all duration-200 hover:-translate-y-px active:scale-[0.97] disabled:opacity-50"
                style={primaryBtnStyle}
              >
                {submitting ? 'Confirming\u2026' : 'Confirm Redemption'}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}

function RewardsCard({ isOwner, stats }) {
  const [rewards,     setRewards]     = useState([]);
  const [rewardText,  setRewardText]  = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [claimingId,  setClaimingId]  = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/referrals/rewards');
      setRewards(data.data ?? []);
      setRewardText(data.reward_text ?? null);
    } catch {
      setRewards([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  var handleMarkGiven = async function (customerId) {
    setClaimingId(customerId);
    try {
      await api.post('/referrals/rewards/' + customerId + '/claim');
      await load();
    } catch {
      // ignore, list will just stay as-is
    } finally {
      setClaimingId(null);
    }
  };

  var s = stats || {};
  var givenCount = Number(s.rewards_given) || 0;
  var pendingCount = Number(s.rewards_pending) || 0;

  return (
    <div className="p-5 mb-4" style={CARD_STYLE}>
      <div className="flex items-center gap-2.5 mb-1">
        <RbIcon name="gift" size={22} />
        <h2 className="text-base font-extrabold" style={{ color: RB.text }}>Rewards Earned</h2>
      </div>
      <p className="text-xs mb-4" style={{ color: RB.muted }}>
        {rewardText ? 'Customers who\u2019ve earned: ' + rewardText : 'Customers who\u2019ve hit your referral reward threshold.'}
      </p>

      <div className="grid grid-cols-2 gap-2.5 mb-4">
        <div className="flex items-center gap-3 rounded-2xl px-3.5 py-3" style={{ backgroundColor: RB.lav }}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: 'linear-gradient(135deg,#8B4AEF,#702CEB)' }}>
            <RbIcon name="star" size={18} color="#FFFFFF" fill="#FFFFFF" />
          </div>
          <div className="min-w-0">
            <p className="text-xl font-extrabold leading-none tabular-nums" style={{ color: RB.text }}>{givenCount + pendingCount}</p>
            <p className="text-[11px] mt-1" style={{ color: RB.muted }}>Total Rewards</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl px-3.5 py-3" style={{ backgroundColor: RB.lav }}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white" style={{ border: '1px solid ' + RB.border }}>
            <RbIcon name="clock" size={18} color={RB.muted} />
          </div>
          <div className="min-w-0">
            <p className="text-xl font-extrabold leading-none tabular-nums" style={{ color: RB.text }}>{pendingCount}</p>
            <p className="text-[11px] mt-1" style={{ color: RB.muted }}>Pending Rewards</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1].map(function (i) {
            return <div key={i} className="skeleton h-12 rounded-xl" />;
          })}
        </div>
      ) : rewards.length === 0 ? (
        <p className="text-xs text-center py-4" style={{ color: RB.muted }}>No rewards pending right now.</p>
      ) : (
        <div className="space-y-2">
          {rewards.map(function (r, i) {
            return (
              <div key={r.customer_id} className="flex items-center gap-3 rounded-xl px-3 py-2.5" style={{ backgroundColor: RB.lav }}>
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0"
                  style={{ backgroundColor: avatarBg(i) }}
                >
                  {r.customer_name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: RB.text }}>{r.customer_name}</p>
                  <p className="text-[11px]" style={{ color: RB.muted }}>{r.redeemed_count + ' verified referrals'}</p>
                </div>
                {r.unclaimed_rewards > 1 && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0" style={{ backgroundColor: '#E6D9FD', color: RB.primary }}>
                    {'x' + r.unclaimed_rewards}
                  </span>
                )}
                {isOwner && (
                  <button
                    onClick={function () { handleMarkGiven(r.customer_id); }}
                    disabled={claimingId === r.customer_id}
                    className="text-[11px] font-semibold px-3 py-1.5 rounded-lg bg-white transition-colors hover:bg-purple-50 disabled:opacity-50 shrink-0"
                    style={{ color: RB.primary, border: '1px solid ' + RB.border }}
                  >
                    {claimingId === r.customer_id ? '\u2026' : 'Mark as Given'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SettingsModal({ open, onClose, businessType }) {
  const [settings,   setSettings]   = useState(null);
  const [loading,     setLoading]   = useState(true);
  const [saving,      setSaving]    = useState(false);
  const [saved,       setSaved]     = useState(false);
  const examples = examplesFor(businessType);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api.get('/referrals/settings')
      .then(function (res) {
        setSettings(res.data.data);
      })
      .catch(function () {})
      .finally(function () { setLoading(false); });
  }, [open]);

  var handleSave = async function (e) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const { data } = await api.patch('/referrals/settings', settings);
      setSettings(data.data);
      setSaved(true);
      setTimeout(function () { setSaved(false); }, 1500);
    } catch {
      // no-op; field-level errors aren't critical enough to block the form
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-sm max-h-[85vh] overflow-y-auto"
        onClick={function (e) { e.stopPropagation(); }}
      >
        <div className="px-5 pt-5 pb-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <p className="text-sm font-bold text-gray-900">Referral Program Settings</p>
            <p className="text-xs text-gray-400 mt-0.5">What friends see, and what earns a reward</p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors text-lg leading-none shrink-0"
          >
            {'\u00D7'}
          </button>
        </div>

        {loading || !settings ? (
          <div className="p-5 space-y-3">
            {[0, 1, 2].map(function (i) {
              return <div key={i} className="h-10 bg-gray-100 rounded-xl animate-pulse" />;
            })}
          </div>
        ) : (
          <form onSubmit={handleSave} className="px-5 py-4 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Offer for the new customer</label>
              <textarea
                value={settings.offer_text || ''}
                onChange={function (e) { setSettings({ ...settings, offer_text: e.target.value }); }}
                placeholder={'e.g. ' + examples.offer}
                rows={2}
                className="w-full bg-gray-100 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder-gray-400 outline-none focus:ring-2 focus:ring-purple-200 resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Address</label>
              <input
                type="text"
                value={settings.address || ''}
                onChange={function (e) { setSettings({ ...settings, address: e.target.value }); }}
                placeholder="e.g. 12 MG Road, Nashik"
                className="w-full bg-gray-100 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder-gray-400 outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Instagram</label>
                <input
                  type="text"
                  value={settings.instagram || ''}
                  onChange={function (e) { setSettings({ ...settings, instagram: e.target.value }); }}
                  placeholder="@yourbusiness"
                  className="w-full bg-gray-100 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder-gray-400 outline-none focus:ring-2 focus:ring-purple-200"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Facebook</label>
                <input
                  type="text"
                  value={settings.facebook || ''}
                  onChange={function (e) { setSettings({ ...settings, facebook: e.target.value }); }}
                  placeholder="@yourbusiness"
                  className="w-full bg-gray-100 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder-gray-400 outline-none focus:ring-2 focus:ring-purple-200"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Other (website, YouTube, phone, etc.)</label>
              <textarea
                value={settings.other_contact || ''}
                onChange={function (e) { setSettings({ ...settings, other_contact: e.target.value }); }}
                placeholder={'One per line, e.g.\nYouTube: @yourbusiness\n+91 98765 43210'}
                rows={2}
                className="w-full bg-gray-100 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder-gray-400 outline-none focus:ring-2 focus:ring-purple-200 resize-none"
              />
            </div>
            <div className="flex gap-3">
              <div className="w-28 shrink-0">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Referrals needed</label>
                <input
                  type="number"
                  min={1}
                  value={settings.reward_threshold ?? 3}
                  onChange={function (e) { setSettings({ ...settings, reward_threshold: e.target.value }); }}
                  className="w-full bg-gray-100 rounded-xl px-4 py-3 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-purple-200"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Reward for the referrer</label>
                <input
                  type="text"
                  value={settings.reward_text || ''}
                  onChange={function (e) { setSettings({ ...settings, reward_text: e.target.value }); }}
                  placeholder={'e.g. ' + examples.reward}
                  className="w-full bg-gray-100 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder-gray-400 outline-none focus:ring-2 focus:ring-purple-200"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-xl text-white text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: '#7C3AED' }}
            >
              {saving ? 'Saving\u2026' : saved ? '\u2713 Saved' : 'Save Settings'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/* --- Referral page look (colors, icons, illustrations) ---------------------- */
const RB = {
  primary:   '#702CEB',
  secondary: '#8B4AEF',
  lav:       '#F5F0FF',
  text:      '#17133B',
  muted:     '#777394',
  border:    '#EAE2FA',
};

const CARD_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid ' + RB.border,
  borderRadius: '20px',
  boxShadow: '0 1px 2px rgba(112,44,235,0.04), 0 10px 28px -14px rgba(112,44,235,0.22)',
};

const ICONS = {
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  user: (
    <>
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </>
  ),
  gift: (
    <>
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13" />
      <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
      <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
    </>
  ),
  tag: (
    <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
  ),
  trophy: (
    <>
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </>
  ),
  star: (
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  ),
  gear: (
    <>
      <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
};

function RbIcon({ name, size, color, fill }) {
  var s = size || 20;
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={fill || 'none'} stroke={color || RB.primary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

function GiftIllustration() {
  return (
    <svg width="84" height="84" viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="rbGiftBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#B79CF7" />
          <stop offset="1" stopColor="#8B4AEF" />
        </linearGradient>
        <linearGradient id="rbGiftLid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#CDBBFA" />
          <stop offset="1" stopColor="#A47CF4" />
        </linearGradient>
      </defs>
      <ellipse cx="48" cy="86" rx="28" ry="5" fill="#702CEB" opacity="0.12" />
      <rect x="18" y="40" width="60" height="42" rx="6" fill="url(#rbGiftBody)" />
      <rect x="12" y="30" width="72" height="16" rx="5" fill="url(#rbGiftLid)" />
      <rect x="43" y="30" width="10" height="52" fill="#F5F0FF" opacity="0.9" />
      <path d="M48 30 C40 12 22 14 28 26 C31 32 44 31 48 30Z" fill="#702CEB" opacity="0.9" />
      <path d="M48 30 C56 12 74 14 68 26 C65 32 52 31 48 30Z" fill="#8B4AEF" />
      <circle cx="48" cy="30" r="5" fill="#5B21B6" />
      <path d="M82 10 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#8B4AEF" opacity="0.7" />
    </svg>
  );
}

function PeopleIllustration() {
  return (
    <svg width="96" height="64" viewBox="0 0 96 64" fill="none" aria-hidden="true">
      <ellipse cx="48" cy="40" rx="44" ry="22" fill="#F1E9FF" />
      <circle cx="26" cy="30" r="7" fill="#D9C8FB" />
      <path d="M14 52 a12 12 0 0 1 24 0z" fill="#D9C8FB" />
      <circle cx="70" cy="30" r="7" fill="#D9C8FB" />
      <path d="M58 52 a12 12 0 0 1 24 0z" fill="#D9C8FB" />
      <circle cx="48" cy="24" r="9" fill="#B79CF7" />
      <path d="M32 56 a16 16 0 0 1 32 0z" fill="#B79CF7" />
    </svg>
  );
}

function StatCard({ iconName, label, value }) {
  return (
    <div className="p-3.5" style={CARD_STYLE}>
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: '#EFE6FF' }}>
        <RbIcon name={iconName} size={18} />
      </div>
      <p className="text-2xl font-extrabold leading-none tabular-nums" style={{ color: RB.text }}>{value}</p>
      <p className="text-[11px] mt-1.5 leading-tight" style={{ color: RB.muted }}>{label}</p>
    </div>
  );
}

function StatsRow({ stats }) {
  var s = stats || {};

  return (
    <div className="grid grid-cols-3 gap-2.5 mb-4">
      <StatCard iconName="users" label="Total Referrals" value={s.total_redeemed ?? 0} />
      <StatCard iconName="user" label="Active Referrers" value={s.active_referrers ?? 0} />
      <StatCard iconName="gift" label="Rewards Given" value={s.rewards_given ?? 0} />
    </div>
  );
}

function ReferrersCard() {
  const [referrers, setReferrers] = useState([]);
  const [loading,    setLoading]  = useState(true);

  useEffect(() => {
    api.get('/referrals/referrers')
      .then(function (res) { setReferrers(res.data.data ?? []); })
      .catch(function () { setReferrers([]); })
      .finally(function () { setLoading(false); });
  }, []);

  return (
    <div id="tour-referral-top" className="p-5 mb-4" style={CARD_STYLE}>
      <div className="flex items-center gap-2.5 mb-1">
        <RbIcon name="trophy" size={22} />
        <h2 className="text-base font-extrabold" style={{ color: RB.text }}>Top Referrers</h2>
      </div>
      <p className="text-xs pb-3 mb-3" style={{ color: RB.muted, borderBottom: '1px solid ' + RB.border }}>
        Everyone who has referred at least one customer, ranked by points.
      </p>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map(function (i) {
            return <div key={i} className="skeleton h-12 rounded-xl" />;
          })}
        </div>
      ) : referrers.length === 0 ? (
        <div className="flex items-center justify-center gap-4 py-3">
          <PeopleIllustration />
          <div className="min-w-0">
            <p className="text-sm font-bold" style={{ color: RB.text }}>No top referrers yet</p>
            <p className="text-xs mt-0.5" style={{ color: RB.muted }}>Start inviting customers to see the leaderboard.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {referrers.map(function (r, i) {
            return (
              <div key={r.customer_id} className="flex items-center gap-3 rounded-xl px-3 py-2.5" style={{ backgroundColor: RB.lav }}>
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0"
                  style={{ backgroundColor: avatarBg(i) }}
                >
                  {r.customer_name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: RB.text }}>{r.customer_name}</p>
                  {r.rewards_claimed > 0 && (
                    <p className="text-[11px]" style={{ color: RB.muted }}>{r.rewards_claimed + ' reward' + (r.rewards_claimed === 1 ? '' : 's') + ' given'}</p>
                  )}
                </div>
                <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-white shrink-0" style={{ color: RB.primary }}>
                  {r.points + ' point' + (r.points === 1 ? '' : 's')}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ReferralsPage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [businessType, setBusinessType] = useState(null);
  const [stats, setStats] = useState(null);

  useEffect(function() {
    setTimeout(function() {
      if (window.__rbStartDeepDive) window.__rbStartDeepDive('referrals');
    }, 50);
  }, []);

  useEffect(() => {
    api.get('/business/my-settings')
      .then(function (res) { setBusinessType(res.data.data?.type ?? null); })
      .catch(function () {});
  }, []);

  useEffect(() => {
    api.get('/referrals/stats').then(function (res) { setStats(res.data.data); }).catch(function () {});
  }, []);

  return (
    <DashboardLayout>
      <div className="flex items-start justify-between gap-3 mb-5">
        <div className="min-w-0 pt-1">
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: RB.text }}>Referrals</h1>
          <p className="text-sm mt-1.5 max-w-[14rem]" style={{ color: RB.muted }}>
            Invite customers, grow your business and earn rewards.
          </p>
        </div>
        <div className="flex shrink-0 items-start gap-2">
          {isOwner && (
            <button
              onClick={function () { setSettingsOpen(true); }}
              title="Referral Program Settings"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-white shadow-sm transition-colors hover:bg-purple-50 shrink-0"
              style={{ color: RB.primary, border: '1px solid ' + RB.border }}
            >
              <RbIcon name="gear" size={17} />
            </button>
          )}
          <GiftIllustration />
        </div>
      </div>

      <StatsRow stats={stats} />
      <RedeemCard />
      <ReferrersCard />
      <RewardsCard isOwner={isOwner} stats={stats} />

      <SettingsModal open={settingsOpen} onClose={function () { setSettingsOpen(false); }} businessType={businessType} />
    </DashboardLayout>
  );
}

export default withAuth(ReferralsPage);
