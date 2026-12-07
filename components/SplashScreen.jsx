import { useEffect, useState } from "react";

/**
 * components/SplashScreen.jsx
 * Full-screen branded splash shown briefly on first load (hard refresh /
 * opening the installed PWA), on phones only. Not the OS-generated PWA
 * splash -- Android in particular can only show an icon on a solid color
 * there, with no room for custom artwork or a tagline, so this renders the
 * real design ourselves for the first ~1.1s, then fades into the actual app.
 *
 * Only ever shows once per full page load: _app.jsx doesn't remount on
 * client-side route changes, so this component's state only initializes
 * on a true page load, which is exactly the "splash on opening the app"
 * behavior we want -- no extra session-storage flag needed.
 *
 * Desktop/PC never sees this -- the artwork is a tall phone-shaped image,
 * so on a wide viewport it would show as one giant logo filling the screen.
 */
export default function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const isDesktop =
      typeof window !== "undefined" && window.innerWidth >= 768;

    if (prefersReducedMotion || isDesktop) {
      setVisible(false);
      return;
    }

    const fadeTimer = setTimeout(() => setFading(true), 1100);
    const removeTimer = setTimeout(() => setVisible(false), 1400);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        backgroundColor: "#080f20",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: fading ? 0 : 1,
        transition: "opacity 300ms ease-out",
        pointerEvents: fading ? "none" : "auto",
      }}
    >
      <img
        src="/splash-screen.jpg"
        alt="GroX"
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
        }}
      />
    </div>
  );
}