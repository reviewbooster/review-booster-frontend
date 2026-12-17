import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "../context/AuthContext";
import CommandPalette from "./CommandPalette";
import ChangePasswordModal from "./ChangePasswordModal";
import api from "../lib/api";
import NotificationDropdown from "./NotificationDropdown";
import SidebarUpgradeCard from "./SidebarUpgradeCard";
import { useProductFeatures } from "../context/ProductFeaturesContext";

// Flat top-level nav -- each item is a hub/landing page. matchPrefixes lists
// every child route that should still show this item as "active" once you've
// drilled into a card from the hub (e.g. /dashboard/customers stays under Reviews).
const OWNER_NAV_TOP = [
  {
    href: "/dashboard",
    icon: "◈",
    label: "Home",
    matchPrefixes: ["/dashboard"],
    exact: true,
  },
  {
    href: "/dashboard/reviews-hub",
    icon: "★",
    label: "Reviews",
    badge: true,
    matchPrefixes: [
      "/dashboard/reviews-hub",
      "/dashboard/qr",
      "/dashboard/reviews",
      "/dashboard/feedback",
      "/dashboard/send-request",
    ],
  },
  {
    href: "/dashboard/customers",
    icon: "👥",
    label: "Customers",
    matchPrefixes: ["/dashboard/customers"],
  },
  {
    href: "/dashboard/growth-hub",
    icon: "📈",
    label: "Growth",
    matchPrefixes: [
      "/dashboard/growth-hub",
      "/dashboard/referrals",
      "/dashboard/refer-a-business",
      "/dashboard/win-back",
      "/dashboard/analytics",
    ],
  },
  {
    href: "/dashboard/settings-hub",
    icon: "⚙",
    label: "Settings",
    matchPrefixes: ["/dashboard/settings-hub", "/dashboard/team", "/dashboard/settings"],
  },
];

const ADMIN_NAV = [
  { href: "/dashboard/admin/dashboard",    icon: "📊", label: "Dashboard",    mobileLabel: "Dashboard", activeClass: "bg-purple-50 text-purple-600" },
  { href: "/dashboard/admin",              icon: "🏢", label: "Businesses",   mobileLabel: "Businesses", activeClass: "bg-blue-50 text-blue-600" },
  { href: "/dashboard/requests",           icon: "🔓", label: "Requests",     mobileLabel: "Requests",  activeClass: "bg-amber-50 text-amber-600", count: true },
];

// Grouped -- used for the desktop sidebar, matching the Super Admin doc's
// section headers (Overview / Businesses / Growth / Operations / System).
const ADMIN_NAV_GROUPS = [
  { header: "Overview", items: [
    { href: "/dashboard/admin/dashboard", label: "Dashboard" },
  ]},
  { header: "Businesses", items: [
    { href: "/dashboard/admin", label: "All Businesses" },
    { href: "/dashboard/admin/business-health", label: "Health" },
  ]},
  { header: "Revenue", items: [
    { href: "/dashboard/admin/subscriptions", label: "Subscriptions" },
    { href: "/dashboard/admin/plans", label: "Plans & Pricing" },
    { href: "/dashboard/admin/billing-settings", label: "Billing Settings" },
  ]},
  { header: "Growth", items: [
    { href: "/dashboard/admin/business-referrals", label: "Business Referrals" },
    { href: "/dashboard/admin/success-stories", label: "Success Stories" },
    { href: "/dashboard/admin/analytics", label: "Analytics" },
  ]},
  { header: "Inbox", items: [
    { href: "/dashboard/admin/inbox", label: "Inbox" },
  ]},
  { header: "Security", items: [
    { href: "/dashboard/admin/audit-log", label: "Audit Log" },
  ]},
  { header: "System", items: [
    { href: "/dashboard/admin/qr-templates", label: "QR Templates" },
    { href: "/dashboard/admin/tasks", label: "Tasks" },
  ]},
];

// Which hub contains the current page -- picks the most specific (longest)
// matching href, so e.g. a business detail page still opens "Businesses".
function hubForPath(pathname) {
  var best = null;
  var bestLen = -1;
  ADMIN_NAV_GROUPS.forEach(function(group) {
    group.items.forEach(function(item) {
      var matches = pathname === item.href || pathname.indexOf(item.href + "/") === 0;
      if (matches && item.href.length > bestLen) {
        bestLen = item.href.length;
        best = group.header;
      }
    });
  });
  return best;
}

function HomeIcon({ active }) {
  var sw = active ? "2.5" : "1.8";
  return (
    <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
      <path
        d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function UsersIcon({ active }) {
  var sw = active ? "2.5" : "1.8";
  return (
    <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
      <path
        d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth={sw} />
      <path
        d="M23 21v-2a4 4 0 00-3-3.87"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 3.13a4 4 0 010 7.75"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function QRCodeIcon({ active }) {
  var sw = active ? "2" : "1.6";
  return (
    <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
      <rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth={sw} />
      <rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth={sw} />
      <rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth={sw} />
      <path d="M14 14h2v2h-2zM17 14h2v2h-2zM14 17h2v2h-2zM17 17h2v2h-2z" fill="currentColor" />
    </svg>
  );
}

function StarNavIcon({ active }) {
  var sw = active ? "2" : "1.8";
  return (
    <svg width="22" height="22" fill={active ? "currentColor" : "none"} viewBox="0 0 24 24">
      <path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FlagNavIcon({ active }) {
  var sw = active ? "2.5" : "1.8";
  return (
    <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
      <path
        d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M4 22v-7" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width="20" height="20" fill="none" viewBox="0 0 24 24">
      <path
        d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.73 21a2 2 0 01-3.46 0"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HamburgerIcon() {
  return (
    <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
      <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function GrowthIcon({ active }) {
  var sw = active ? "2.5" : "1.8";
  return (
    <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
      <path
        d="M3 17l6-6 4 4 8-8"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M15 7h6v6" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SettingsGearIcon({ active }) {
  var sw = active ? "2.2" : "1.8";
  return (
    <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth={sw} />
      <path
        d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Used only in the account dropdown, next to "Switch to Owner Dashboard"
// (Phase 2 -- spec section 3 dashboard-switching behavior).
function SwitchIcon() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24">
      <path d="M7 16V4m0 0L3 8m4-4l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 8v12m0 0l4-4m-4 4l-4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Icons for the flat top-level nav -- desktop uses the emoji/text icons in
// OWNER_NAV_TOP directly; mobile top bar + bottom bar use these SVG versions.
const TOP_NAV_ICONS = {
  "/dashboard":               HomeIcon,
  "/dashboard/reviews-hub":   StarNavIcon,
  "/dashboard/customers":     UsersIcon,
  "/dashboard/growth-hub":    GrowthIcon,
  "/dashboard/settings-hub":  SettingsGearIcon,
};

// Works out what to show for the plan: the tier actually in force right now
// (Growth during a trial, Free once it ends or a paid plan lapses).
function describePlan(planInfo) {
  if (!planInfo || !planInfo.effective_plan) return null;
  var names = { free: "Free", starter: "Starter", growth: "Growth", pro: "Pro", basic: "Basic", agency: "Agency", trial: "Free", expired: "Free" };
  var name = names[planInfo.effective_plan] || planInfo.effective_plan;
  var trialLeft = null;
  if (planInfo.trial_ends_at) {
    var ms = new Date(planInfo.trial_ends_at).getTime() - Date.now();
    if (ms > 0) trialLeft = Math.ceil(ms / 86400000);
  }
  var onTrial = trialLeft !== null && (planInfo.plan === "free" || planInfo.plan === "trial");
  return { name: name, onTrial: onTrial, trialLeft: trialLeft, plan: planInfo.effective_plan };
}

// Small tag that sits next to the logo. Tapping it opens Billing.
function PlanTag({ planInfo }) {
  var d = describePlan(planInfo);
  if (!d) return null;
  var label = d.onTrial ? "Trial · " + d.trialLeft + "d" : d.name;
  var cls = d.onTrial
    ? "bg-amber-50 text-amber-700 border-amber-200"
    : (d.plan === "free" || d.plan === "trial" || d.plan === "expired"
        ? "bg-gray-100 text-gray-500 border-gray-200"
        : "bg-purple-50 text-purple-700 border-purple-200");
  return (
    <Link
      href="/dashboard/settings/billing"
      title={d.onTrial ? d.name + " trial — " + d.trialLeft + " day" + (d.trialLeft === 1 ? "" : "s") + " left" : d.name + " plan"}
      className={"inline-flex items-center px-1.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide whitespace-nowrap leading-none " + cls}
    >
      {label}
    </Link>
  );
}

// Text for the profile dropdown, e.g. "Growth trial · 9 days left".
function planMenuText(planInfo) {
  var d = describePlan(planInfo);
  if (!d) return "";
  if (d.onTrial) return d.name + " trial · " + d.trialLeft + " day" + (d.trialLeft === 1 ? "" : "s") + " left";
  return d.name + " plan";
}

export default function Sidebar({ unresolvedCount = 0, resetRequestCount = 0 }) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { planInfo } = useProductFeatures();
  const [dropdownOpen,       setDropdownOpen]       = useState(false);
  const [openHubs, setOpenHubs] = useState(function() {
    var initial = {};
    var active = hubForPath(router.pathname);
    if (active) initial[active] = true;
    return initial;
  });
  function toggleHub(header) {
    setOpenHubs(function(prev) {
      var next = Object.assign({}, prev);
      next[header] = !next[header];
      return next;
    });
  }
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [drawerOpen,         setDrawerOpen]         = useState(false);
  const desktopRef = useRef(null);
  const mobileRef  = useRef(null);

  useEffect(function() { setDrawerOpen(false); }, [router.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        !desktopRef.current?.contains(e.target) &&
        !mobileRef.current?.contains(e.target)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount,       setUnreadCount]       = useState(0);
  const [notifToast,        setNotifToast]        = useState(false);
  const prevUnreadRef   = useRef(null);
  const toastTimeoutRef = useRef(null);

  useEffect(function() {
    if (!user) return;
    var fetchCount = async function() {
      try {
        var res   = await api.get("/notifications/unread-count");
        var count = res.data.count || 0;
        if (prevUnreadRef.current !== null && count > prevUnreadRef.current) {
          if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
          setNotifToast(true);
          toastTimeoutRef.current = setTimeout(function() { setNotifToast(false); }, 3000);
        }
        prevUnreadRef.current = count;
        setUnreadCount(count);
      } catch (e) { /* silent */ }
    };
    fetchCount();
    var timer = setInterval(fetchCount, 60000);
    return function() {
      clearInterval(timer);
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, [user]);

  function toggleNotifications() {
    setShowNotifications(function(o) { return !o; });
  }

  function isActive(href) {
    return href === "/dashboard"
      ? router.pathname === "/dashboard"
      : router.pathname.startsWith(href);
  }

  function isAdminActive(href) {
    return router.pathname === href;
  }

  function roleChip(role) {
    if (role === "super_admin") return "bg-purple-100 text-purple-600";
    if (role === "owner")       return "bg-purple-100 text-purple-600";
    return "bg-gray-100 text-gray-500";
  }

  // A top-level item (e.g. "Reviews") stays highlighted for its whole family
  // of child pages, not just the hub page itself -- so it's still obvious
  // which section you're in once you've drilled into a card.
  function isTopNavActive(item) {
    if (item.exact) return router.pathname === item.href;
    return item.matchPrefixes.some(function(p) {
      return router.pathname === p || router.pathname.startsWith(p + "/");
    });
  }

  // Phase 2 -- opens the Owner Dashboard (spec section 3: "Only authorized
  // owners see the switch. The owner opens the Owner Dashboard, normally
  // landing on Overview."). Only ever shown to role === "owner".
  function goToOwnerDashboard() {
    setDropdownOpen(false);
    router.push("/owner/overview");
  }

  function renderOwnerTop(onItemClick, itemPaddingClass) {
    return (
      <>
        {OWNER_NAV_TOP.map(function(item) {
          var active = isTopNavActive(item);
          var Icon = TOP_NAV_ICONS[item.href];
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onItemClick}
              data-tour-nav={item.href}
              className={"flex items-center gap-3 px-3 " + itemPaddingClass + " rounded-lg text-sm font-medium transition-all duration-150 " +
                (active ? "bg-purple-50 text-purple-700 shadow-[inset_3px_0_0_#7C3AED]" : "text-gray-500 hover:text-gray-900 hover:bg-gray-50 hover:translate-x-0.5")}
            >
              <Icon active={active} />
              <span>{item.label}</span>
              {item.badge && unresolvedCount > 0 && (
                <span className="ml-auto bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5">
                  {unresolvedCount > 99 ? "99+" : unresolvedCount}
                </span>
              )}
            </Link>
          );
        })}
      </>
    );
  }

  return (
    <>
      {/* -------- DESKTOP SIDEBAR -------- */}
      <aside id="desktop-sidebar" className="sidebar-dark hidden md:flex fixed inset-y-0 left-0 w-60 bg-white border-r border-gray-100 flex-col z-30">

        <div className="px-6 py-5 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex flex-col items-start gap-1.5">
              <img src="/logo-lockup.png" alt="GroX" className="h-8 w-auto pointer-events-none" />
              <PlanTag planInfo={planInfo} />
            </div>
            <button
              onClick={toggleNotifications}
              className={"relative p-1 rounded-lg transition-colors " + (showNotifications ? "text-purple-600 bg-purple-50" : "text-gray-400 hover:text-gray-600 hover:bg-gray-50")}
              aria-label="Notifications"
            >
              <BellIcon />
              {unreadCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-red-500" />
              )}
            </button>
          </div>
        </div>

        {user && (
          <div className="px-6 py-4 border-b border-gray-100">
            <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold mb-0.5">Business</p>
            <p className="text-gray-700 text-sm font-medium truncate">{user.name}</p>
            <span className={"mt-1 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold " + roleChip(user.role)}>
              {user.role}
            </span>
          </div>
        )}

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {user?.role === "super_admin" ? (
            ADMIN_NAV_GROUPS.map(function(group) {
              var isOpen = !!openHubs[group.header];
              return (
                <div key={group.header} className="mb-1 last:mb-0">
                  <button
                    type="button"
                    onClick={function() { toggleHub(group.header); }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-[11px] font-semibold text-gray-400 uppercase tracking-wider hover:bg-gray-50 hover:text-gray-600 transition-colors"
                  >
                    <span>{group.header}</span>
                    <span className={"transition-transform duration-150 " + (isOpen ? "rotate-90" : "")}>{"›"}</span>
                  </button>
                  {isOpen && (
                    <div className="mt-0.5 mb-2">
                      {group.items.map(function({ href, label, count }) {
                        var active    = isAdminActive(href);
                        var itemCount = count ? resetRequestCount : 0;
                        return (
                          <Link
                            key={href}
                            href={href}
                            className={"flex items-center gap-3 pl-6 pr-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 relative " +
                              (active ? "bg-purple-50 text-purple-700 shadow-[inset_3px_0_0_#7C3AED]" : "text-gray-500 hover:text-gray-900 hover:bg-gray-50 hover:translate-x-0.5")}
                          >
                            <span>{label}</span>
                            {itemCount > 0 && (
                              <span className="ml-auto bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5">
                                {itemCount > 99 ? "99+" : itemCount}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            renderOwnerTop(undefined, "py-2.5")
          )}
        </nav>

<SidebarUpgradeCard planInfo={planInfo} role={user?.role} />
<div className="px-3 py-4 border-t border-gray-100" ref={desktopRef}>
          <div className="relative">
            <button
              onClick={() => setDropdownOpen((o) => !o)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all duration-150"
            >
              <div className="w-7 h-7 rounded-full bg-brand-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {user?.name?.[0]?.toUpperCase() || "U"}
              </div>
              <span className="flex-1 text-left truncate">{user?.name || "Account"}</span>
              <svg
                className={"w-3.5 h-3.5 flex-shrink-0 transition-transform duration-150 " + (dropdownOpen ? "rotate-180" : "")}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {dropdownOpen && (
              <div className="absolute bottom-full left-0 right-0 mb-1 bg-white border border-gray-100 rounded-xl shadow-xl overflow-hidden z-50">
                {user?.role === "owner" && user?.multi_location && (
                  <>
                    <button
                      onClick={goToOwnerDashboard}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-purple-600 hover:bg-purple-50 transition-colors"
                    >
                      <SwitchIcon />
                      Switch to Owner Dashboard
                    </button>
                    <div className="h-px bg-gray-100" />
                  </>
                )}
                <button
                  onClick={() => { setDropdownOpen(false); setChangePasswordOpen(true); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  <span>{"🔒"}</span>
                  Change Password
                </button>
                <div className="h-px bg-gray-100" />
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                >
                  <span>{"⎋"}</span>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* -------- MOBILE TOP BAR -------- */}
      <div className="flex md:hidden fixed top-0 left-0 right-0 h-14 bg-white/85 backdrop-blur-xl border-b border-gray-100 z-30 items-center justify-between px-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={function() { setDrawerOpen(true); }}
            className="text-gray-500 hover:text-gray-700 transition-colors"
            aria-label="Menu"
            data-tour-nav="/dashboard/settings-hub"
          >
            <HamburgerIcon />
          </button>
          <img src="/logo-lockup.png" alt="GroX" className="h-8 w-auto shrink-0 pointer-events-none" />
          <PlanTag planInfo={planInfo} />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleNotifications}
            className="relative text-gray-500 hover:text-gray-700 transition-colors w-9 h-9 flex items-center justify-center"
            aria-label="Notifications"
          >
            <BellIcon />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500" />
            )}
          </button>

          <div className="relative" ref={mobileRef}>
            <button
              onClick={() => setDropdownOpen((o) => !o)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold active:scale-95 transition-transform"
              style={{ backgroundColor: "#7C3AED" }}
            >
              {user?.name?.[0]?.toUpperCase() || "U"}
            </button>
            {dropdownOpen && (
              <div className="absolute top-full right-0 mt-2 w-52 bg-white border border-gray-100 rounded-xl shadow-xl overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-gray-100">
                  <p className="text-gray-900 text-sm font-semibold truncate">{user?.name}</p>
                  <p className="text-gray-400 text-xs capitalize mt-0.5">{user?.role}{planMenuText(planInfo) ? " · " + planMenuText(planInfo) : ""}</p>
                </div>
                {user?.role === "owner" && user?.multi_location && (
                  <>
                    <button
                      onClick={goToOwnerDashboard}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-purple-600 hover:bg-purple-50 transition-colors"
                    >
                      <SwitchIcon />
                      Switch to Owner Dashboard
                    </button>
                    <div className="h-px bg-gray-100" />
                  </>
                )}
                <button
                  onClick={() => { setDropdownOpen(false); setChangePasswordOpen(true); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  <span>{"🔒"}</span>
                  Change Password
                </button>
                <div className="h-px bg-gray-100" />
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                >
                  <span>{"⎋"}</span>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* -------- MOBILE BOTTOM NAV -------- */}
      <nav
        className="flex md:hidden fixed bottom-0 left-0 right-0 bg-white/85 backdrop-blur-xl border-t border-gray-100 z-30"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {user?.role === "super_admin" ? (
          <div className="flex justify-around w-full py-1">
            {ADMIN_NAV.map(function({ href, icon, mobileLabel, count }) {
              var active    = isAdminActive(href);
              var itemCount = count ? resetRequestCount : 0;
              return (
                <Link
                  key={href}
                  href={href}
                  className={"relative flex flex-col items-center justify-center px-4 py-2 gap-0.5 rounded-lg transition-colors " +
                    (active ? "text-purple-600" : "text-gray-400")}
                >
                  <span className="text-xl leading-none">{icon}</span>
                  <span className="text-[10px] font-medium">{mobileLabel}</span>
                  {itemCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                      {itemCount > 9 ? "9+" : itemCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="relative flex w-full py-1 items-center">
            {OWNER_NAV_TOP.slice(0, 2).map(function(item) {
              var active = isTopNavActive(item);
              var count  = item.badge ? unresolvedCount : 0;
              var Icon   = TOP_NAV_ICONS[item.href];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-tour-nav={item.href}
                  className={"relative flex flex-col items-center justify-center flex-1 py-2 gap-0.5 transition-colors " +
                    (active ? "text-purple-600" : "text-gray-400")}
                >
                  <Icon active={active} />
                  <span className="text-[10px] font-medium">{item.label}</span>
                  {count > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                      {count > 9 ? "9+" : count}
                    </span>
                  )}
                </Link>
              );
            })}

            {/* Raised center action -- the one time-sensitive task (sending a
                review request in front of a customer), always one tap away
                from anywhere in the app, distinct from ordinary navigation. */}
            <div className="flex-1 flex justify-center">
              <Link
                href="/dashboard/send-request"
                className="flex flex-col items-center justify-center -mt-7 w-14 h-14 rounded-full bg-purple-600 text-white shadow-lg shadow-purple-300/50 active:scale-95 transition-transform"
                aria-label="Send Review Request"
              >
                <span className="text-2xl leading-none font-light">{'+'}</span>
              </Link>
            </div>

            {OWNER_NAV_TOP.slice(2, 4).map(function(item) {
              var active = isTopNavActive(item);
              var Icon   = TOP_NAV_ICONS[item.href];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-tour-nav={item.href}
                  className={"relative flex flex-col items-center justify-center flex-1 py-2 gap-0.5 transition-colors " +
                    (active ? "text-purple-600" : "text-gray-400")}
                >
                  <Icon active={active} />
                  <span className="text-[10px] font-medium">{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </nav>

      {/* -------- MOBILE DRAWER -------- */}
      <div
        className={"fixed inset-0 bg-black/40 z-40 md:hidden transition-opacity duration-300 " + (drawerOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none")}
        onClick={function() { setDrawerOpen(false); }}
      />
      <div
        className={"sidebar-dark fixed inset-y-0 left-0 w-72 bg-white z-50 md:hidden flex flex-col shadow-2xl transition-transform duration-300 " + (drawerOpen ? "translate-x-0" : "-translate-x-full")}
      >
        <div className="flex items-center justify-between px-5 h-14 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-2">
            <img src="/logo-lockup.png" alt="GroX" className="h-7 w-auto pointer-events-none" />
          </div>
          <button
            onClick={function() { setDrawerOpen(false); }}
            className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Close menu"
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {user?.role === "super_admin" ? (
            ADMIN_NAV_GROUPS.map(function(group) {
              var isOpen = !!openHubs[group.header];
              return (
                <div key={group.header} className="mb-1 last:mb-0">
                  <button
                    type="button"
                    onClick={function() { toggleHub(group.header); }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[11px] font-semibold text-gray-400 uppercase tracking-wider hover:bg-gray-50 hover:text-gray-600 transition-colors"
                  >
                    <span>{group.header}</span>
                    <span className={"transition-transform duration-150 " + (isOpen ? "rotate-90" : "")}>{"›"}</span>
                  </button>
                  {isOpen && (
                    <div className="mt-0.5 mb-2">
                      {group.items.map(function({ href, label, count }) {
                        var active    = isAdminActive(href);
                        var itemCount = count ? resetRequestCount : 0;
                        return (
                          <Link
                            key={href}
                            href={href}
                            onClick={function() { setDrawerOpen(false); }}
                            className={"flex items-center gap-3 pl-6 pr-3 py-3 rounded-lg text-sm font-medium transition-all duration-150 " +
                              (active ? "bg-purple-50 text-purple-700 shadow-[inset_3px_0_0_#7C3AED]" : "text-gray-500 hover:text-gray-900 hover:bg-gray-50 hover:translate-x-0.5")}
                          >
                            <span>{label}</span>
                            {itemCount > 0 && (
                              <span className="ml-auto bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5">
                                {itemCount > 99 ? "99+" : itemCount}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            renderOwnerTop(function() { setDrawerOpen(false); }, "py-3")
          )}
        </nav>
      </div>

      {notifToast && !showNotifications && (
        <div className="fixed top-20 md:top-5 right-4 z-[60] bg-white rounded-2xl shadow-xl border border-purple-100 px-4 py-3 flex items-center gap-3 max-w-xs animate-slide-up">
          <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center shrink-0 text-purple-600">
            <BellIcon />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900">New notification</p>
            <p className="text-xs text-gray-400 mt-0.5">Tap the bell to view</p>
          </div>
        </div>
      )}
      {showNotifications && (
        <NotificationDropdown
          onClose={function() { setShowNotifications(false); }}
          onUnreadChange={function(n) { setUnreadCount(n); }}
        />
      )}
      <ChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
      />
      {user?.role === "super_admin" && <CommandPalette />}
    </>
  );
}
