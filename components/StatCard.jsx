/**
 * components/StatCard.jsx
 *
 * Metric card for the dashboard overview page.
 *
 * Props:
 *   title      - string
 *   value      - string | number (leading numbers count up, e.g. 12, 4.6, 85%)
 *   icon       - emoji or string
 *   trend      - '+12%' | '-3%' | null  (optional)
 *   trendUp    - boolean (green if true, red if false)
 *   loading    - boolean
 *   accent     - 'orange' | 'green' | 'blue' | 'red' (default: 'orange')
 */
import { useState, useEffect, useRef } from 'react';

const ACCENTS = {
  orange: 'bg-gradient-to-br from-orange-400 to-orange-600 text-white',
  green:  'bg-gradient-to-br from-emerald-400 to-emerald-600 text-white',
  blue:   'bg-gradient-to-br from-brand-400 to-brand-600 text-white',
  red:    'bg-gradient-to-br from-red-400 to-red-600 text-white',
};

const TINTS = { orange: 'stat-tint-orange', green: 'stat-tint-green', blue: 'stat-tint-purple', red: 'stat-tint-pink' };

function parseValue(v) {
  var s = typeof v === 'number' ? String(v) : (typeof v === 'string' ? v.trim() : '');
  var m = s.match(/^(-?\d+(?:\.\d+)?)(.*)$/);
  if (!m) return null;
  var dot = m[1].indexOf('.');
  return { num: parseFloat(m[1]), suffix: m[2], dec: dot === -1 ? 0 : m[1].length - dot - 1 };
}

export function CountUp({ value }) {
  var parsed = parseValue(value);
  var fromRef = useRef(0);
  var [display, setDisplay] = useState(parsed ? (0).toFixed(parsed.dec) + parsed.suffix : value);

  useEffect(function() {
    var p = parseValue(value);
    if (!p) { setDisplay(value); return; }
    var reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setDisplay(value); fromRef.current = p.num; return; }
    var start = null;
    var from = fromRef.current;
    var raf = 0;
    function tick(ts) {
      if (start === null) start = ts;
      var prog = Math.min(1, (ts - start) / 700);
      var eased = 1 - Math.pow(1 - prog, 3);
      if (prog < 1) {
        setDisplay((from + (p.num - from) * eased).toFixed(p.dec) + p.suffix);
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
        fromRef.current = p.num;
      }
    }
    raf = requestAnimationFrame(tick);
    return function() { cancelAnimationFrame(raf); };
  }, [value]);

  return <>{display === null || display === undefined ? '\u2014' : display}</>;
}

export default function StatCard({
  title,
  value,
  icon,
  trend,
  trendUp,
  loading = false,
  accent = 'orange',
}) {
  return (
    <div className={"card hover-lift " + (TINTS[accent] || TINTS.orange)}>
      <div className="flex items-start justify-between mb-4">
        <p className="text-sm font-semibold text-gray-500">{title}</p>
        <span className={`w-10 h-10 flex items-center justify-center rounded-xl shadow-sm text-lg ${ACCENTS[accent] || ACCENTS.orange}`}>
          {icon}
        </span>
      </div>

      {loading ? (
        <div className="skeleton h-8 w-24" />
      ) : (
        <p className="text-3xl font-extrabold tracking-tight text-gray-900 tabular-nums">
          <CountUp value={value} />
        </p>
      )}

      {trend && !loading && (
        <p className={`mt-2 text-xs font-semibold ${trendUp ? 'text-green-600' : 'text-red-500'}`}>
          {trendUp ? '\u2191' : '\u2193'} {trend}
          <span className="text-gray-400 font-normal ml-1">vs last month</span>
        </p>
      )}
    </div>
  );
}