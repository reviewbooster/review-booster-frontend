/**
 * components/SidebarUpgradeCard.jsx
 *
 * "Upgrade to Pro" card shown at the bottom of the dark sidebar for owners
 * who are not already on the top plan. Links to the existing Billing page.
 */
import Link from 'next/link';

export default function SidebarUpgradeCard({ planInfo, role }) {
  if (role !== 'owner') return null;
  var plan = planInfo && planInfo.effective_plan;
  if (!plan || plan === 'pro' || plan === 'agency') return null;

  return (
    <div className="mx-3 mb-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4 text-center backdrop-blur-sm">
      <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent-400 to-accent-600 text-white shadow-glow-orange">
        <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
          <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
          <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
          <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
        </svg>
      </div>
      <p className="text-sm font-bold text-white">Upgrade to Pro</p>
      <p className="mt-0.5 text-[11px] leading-snug text-white/60">Unlock unlimited features and replies.</p>
      <Link
        href="/dashboard/settings/billing"
        className="btn-accent mt-3 w-full !py-2 !text-xs"
      >
        Upgrade Now
      </Link>
    </div>
  );
}