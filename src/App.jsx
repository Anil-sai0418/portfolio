import './App.css'
import Home from './components/Home/Home.jsx';
import Aboutme from './components/About/Aboutme.jsx';
import Skills from './components/Skills/Skills.jsx';
import Projects from './components/Project/Projects.jsx';
import ContactMe from './components/Contact/Contactme.jsx';
import { NavbarDemo } from './components/ui/navbar';
import React, { useEffect, useState, lazy, Suspense } from 'react';

const SplashCursor = lazy(() => import('./components/ui/SplahCurosr'));
const CustomCursor = lazy(() => import('./components/ui/CustomCursor.jsx'));

function shouldShowSmallScreenGate() {
  if (typeof window === "undefined") return false;
  return window.innerWidth < 1024 && !sessionStorage.getItem("popupShownSession");
}

function App() {
  const [showPopup, setShowPopup] = useState(shouldShowSmallScreenGate);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : false
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    const handleMediaChange = (e) => {
      setIsDesktop(e.matches);
      if (e.matches) {
        setShowPopup(false);
      }
    };
    setIsDesktop(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleMediaChange);

    return () => {
      mediaQuery.removeEventListener('change', handleMediaChange);
    };
  }, []);

  const handleConfirmPopup = () => {
    sessionStorage.setItem("popupShownSession", "true");
    setShowPopup(false);
  };

  return (
    <div className="dark bg-black text-white relative min-h-screen">
      {showPopup ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="small-screen-dialog-title"
          aria-describedby="small-screen-dialog-desc"
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 px-4 transition-opacity duration-300"
        >
          <div className="relative w-full max-w-[95vw] sm:max-w-md min-w-[260px] max-h-[80vh] overflow-y-auto rounded-xl border border-white/30 bg-white/15 p-6 text-center text-white shadow-[0_4px_32px_rgba(0,0,0,0.3)] backdrop-blur-[20px] backdrop-saturate-[180%] animate-[popupScale_0.3s_ease_forwards]">
            <div>
              <h2 id="small-screen-dialog-title" className="text-xl font-bold mb-2">Welcome!</h2>
              <p id="small-screen-dialog-desc" className="text-white/85">
                For the best experience, please use a larger screen.
              </p>
            </div>
            <button
              type="button"
              className="mt-6 px-6 py-2.5 rounded-xl border border-white/30 bg-white/20 text-lg font-medium text-white shadow-sm backdrop-blur-[10px] transition-colors duration-300 hover:bg-white/30 cursor-pointer"
              onClick={handleConfirmPopup}
            >
              OK
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Only mount heavy desktop cursors / WebGL fluid simulation on >= 1024px viewports */}
          {isDesktop && (
            <Suspense fallback={null}>
              <SplashCursor />
              <CustomCursor />
            </Suspense>
          )}
          <NavbarDemo>
            <main>
              <Home />
              <Aboutme />
              <Skills />
              <Projects />
              <ContactMe />
            </main>
          </NavbarDemo>
        </>
      )}
    </div>
  );
}

const designer = "DESIGNED BY";
const name = "ANIL SAI";

console.log(
  `%c${designer}\n%c${name}`,
  "color: #a1a1a6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; font-weight: 600; letter-spacing: 0.2em; line-height: 2;",
  "color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 48px; font-weight: 800; letter-spacing: -0.03em; text-shadow: 0 0 10px rgba(255,255,255,0.2);"
);

export default App;
