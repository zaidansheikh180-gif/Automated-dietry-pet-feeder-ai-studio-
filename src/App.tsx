import { useEffect, useRef, useState } from 'react';
import { Menu, X, ChevronDown, Power } from 'lucide-react';
import RevealLayer from './components/RevealLayer';
import InteractiveModal from './components/InteractiveModal';
import FeederDashboard from './components/FeederDashboard';
import { FeederState, FeedLog, Schedule, FeederConfig } from './types';

const BG_IMAGE_1 =
  'https://pet-health-content-media.chewy.com/wp-content/uploads/2026/02/25185636/gray-munchkin-kitten.jpeg';
const BG_IMAGE_2 =
  'https://media.dog-learn.com/images/tibetan-mastiff-sz6.jpg';

const SPOTLIGHT_R = 260;

type ModalType =
  | 'digging'
  | 'course'
  | 'field-guides'
  | 'geology'
  | 'plans'
  | 'live-tour'
  | 'signup'
  | null;

export default function App() {
  const mouse = useRef({ x: -999, y: -999 });
  const smooth = useRef({ x: -999, y: -999 });
  const rafRef = useRef<number | null>(null);

  const [cursorPos, setCursorPos] = useState({ x: -999, y: -999 });
  const [modalType, setModalType] = useState<ModalType>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Feeder API state
  const [feederState, setFeederState] = useState<FeederState>({
    isOnline: true,
    isDispensing: false,
    statusText: 'Online & Ready',
    uptimeSeconds: 1420,
    totalFeedCount: 18,
    lastDispensedTime: new Date().toISOString(),
    portionMultiplier: 1,
    gateAngle: 0,
    lastTriggerSource: 'Blynk Cloud',
    wifiSsid: 'Airtel_Aiman',
    ipAddress: '192.168.1.105',
    rssi: -58,
    firmwareVersion: 'v2.4.0-BlynkEsp8266'
  });

  const [logs, setLogs] = useState<FeedLog[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [config, setConfig] = useState<FeederConfig>({
    blynkToken: 'kqsnn-1ngA3xgGm7rlA4Xn4QKny4fo7T',
    localFeederIp: '192.168.4.1',
    blynkTemplateId: 'TMPL3uGAlqKca',
    blynkTemplateName: 'Quickstart Template',
    targetSsid: 'Airtel_Aiman'
  });
  const [isLoading, setIsLoading] = useState(false);

  // Fetch Feeder Status from Server
  const fetchStatus = async () => {
    try {
      const tzOffset = new Date().getTimezoneOffset();
      const tzName = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const res = await fetch(`/api/feeder/status?tzOffset=${tzOffset}&tzName=${encodeURIComponent(tzName)}`);
      if (res.ok) {
        const data = await res.json();
        setFeederState(data.state);
        setLogs(data.logs);
        setSchedules(data.schedules);
        if (data.config) setConfig(data.config);
      }
    } catch (err) {
      console.error('Failed to fetch feeder status:', err);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  // Handle Dispense
  const handleFeed = async (portion: number = 1, pet: string = 'Pet Feeder') => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/feeder/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ portion, source: 'Web UI', pet })
      });
      if (res.ok) {
        await fetchStatus();
      }
    } catch (err) {
      console.error('Failed to trigger feed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Schedule management
  const handleAddSchedule = async (sched: Omit<Schedule, 'id'>) => {
    try {
      const res = await fetch('/api/feeder/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sched)
      });
      if (res.ok) {
        await fetchStatus();
      }
    } catch (err) {
      console.error('Failed to add schedule:', err);
    }
  };

  const handleToggleSchedule = async (id: string, enabled: boolean) => {
    try {
      const res = await fetch(`/api/feeder/schedules/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled })
      });
      if (res.ok) {
        await fetchStatus();
      }
    } catch (err) {
      console.error('Failed to toggle schedule:', err);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    try {
      const res = await fetch(`/api/feeder/schedules/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        await fetchStatus();
      }
    } catch (err) {
      console.error('Failed to delete schedule:', err);
    }
  };

  // Cursor tracking for reveal layer
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouse.current = { x: e.clientX, y: e.clientY };
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        mouse.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('touchstart', handleTouchMove);

    const updatePosition = () => {
      if (mouse.current.x !== -999) {
        if (smooth.current.x === -999) {
          smooth.current = { ...mouse.current };
        } else {
          smooth.current.x += (mouse.current.x - smooth.current.x) * 0.1;
          smooth.current.y += (mouse.current.y - smooth.current.y) * 0.1;
        }
        setCursorPos({ x: smooth.current.x, y: smooth.current.y });
      }
      rafRef.current = requestAnimationFrame(updatePosition);
    };

    rafRef.current = requestAnimationFrame(updatePosition);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchstart', handleTouchMove);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const scrollToDashboard = () => {
    const el = document.getElementById('feeder-dashboard-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div
      className="min-h-screen bg-black tracking-[-0.02em] text-white"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Fixed Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-[100] flex items-center justify-between p-4 sm:p-5 bg-gradient-to-b from-black/80 to-transparent backdrop-blur-xs">
        {/* Left Logo */}
        <div
          className="flex items-center gap-2.5 cursor-pointer"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <svg width="26" height="26" viewBox="0 0 256 256" fill="#ffffff">
            <path d="M 256 256 L 128 256 L 0 128 L 128 128 Z M 256 128 L 128 128 L 0 0 L 128 0 Z" />
          </svg>
        </div>

        {/* Center Live Dispense Quick Button */}
        <div className="hidden sm:flex items-center gap-3 bg-zinc-900/90 border border-zinc-800 backdrop-blur-md px-4 py-2 rounded-full">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold text-zinc-300">
            {feederState.isDispensing ? 'Dispensing...' : 'Feeder Ready'}
          </span>
          <button
            disabled={feederState.isDispensing || isLoading}
            onClick={() => handleFeed(1, 'Munchkin Cat (Milo)')}
            className="ml-2 bg-[#e8702a] hover:bg-[#d2611f] text-white text-xs font-bold px-4 py-1.5 rounded-full transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Power className="w-3.5 h-3.5" />
            Feed Now
          </button>
        </div>

        {/* Right Desktop Button */}
        <button
          onClick={() => setModalType('signup')}
          className="hidden md:block bg-white text-gray-900 text-sm font-semibold px-6 py-2.5 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
        >
          Sign Up
        </button>

        {/* Mobile Hamburger */}
        <button
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
          className="md:hidden p-2 rounded-full text-white bg-white/10 backdrop-blur-sm hover:bg-white/20 transition-colors cursor-pointer"
          aria-label="Toggle navigation"
        >
          {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>

      {/* Mobile Nav Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-[95] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 md:hidden text-center space-y-6">
          <div className="space-y-4 w-full max-w-xs">
            <button
              onClick={() => {
                handleFeed(1, 'Pet Feeder');
                setMobileNavOpen(false);
              }}
              className="w-full py-3.5 rounded-full bg-[#e8702a] text-white font-bold text-base transition-colors"
            >
              Feed Food Now
            </button>
            <button
              onClick={() => {
                scrollToDashboard();
                setMobileNavOpen(false);
              }}
              className="w-full py-3 rounded-full bg-white/10 text-white font-medium text-base hover:bg-white/20"
            >
              Control Panel & Schedules
            </button>
            <button
              onClick={() => {
                setModalType('signup');
                setMobileNavOpen(false);
              }}
              className="w-full py-3 rounded-full bg-white text-black font-semibold text-base"
            >
              Sign Up
            </button>
          </div>
        </div>
      )}

      {/* Full-screen Hero Section */}
      <section
        className="relative w-full overflow-hidden h-screen bg-black"
        style={{ height: '100dvh' }}
      >
        {/* Layer 1: Base image (Cat) */}
        <div
          className="absolute inset-0 bg-center bg-cover bg-no-repeat hero-zoom z-10"
          style={{ backgroundImage: `url("${BG_IMAGE_1}")` }}
        />

        {/* Layer 2: Reveal layer (Dog) */}
        <RevealLayer
          image={BG_IMAGE_2}
          cursorX={cursorPos.x}
          cursorY={cursorPos.y}
          spotlightRadius={SPOTLIGHT_R}
        />

        {/* Layer 3: Heading (z-50) */}
        <div className="absolute top-[9%] left-0 right-0 flex flex-col items-center text-center px-4 sm:px-8 pointer-events-none z-50">
          <h1 className="text-white leading-[0.98] max-w-5xl">
            <span
              className="block font-playfair italic font-normal text-4xl sm:text-6xl md:text-7xl lg:text-8xl hero-anim hero-reveal"
              style={{ letterSpacing: '-0.04em', animationDelay: '0.25s' }}
            >
              Automated dietry
            </span>
            <span
              className="block font-normal text-4xl sm:text-6xl md:text-7xl lg:text-8xl mt-1 hero-anim hero-reveal"
              style={{ letterSpacing: '-0.05em', animationDelay: '0.42s' }}
            >
              pet feeder
            </span>
          </h1>
        </div>

        {/* Bottom CTA to Dashboard */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 hero-anim hero-fade" style={{ animationDelay: '0.8s' }}>
          <button
            onClick={scrollToDashboard}
            className="flex items-center gap-2 bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white text-xs font-semibold px-6 py-2.5 rounded-full transition-all hover:scale-105 cursor-pointer shadow-lg"
          >
            <span>Open Feeder Control Panel</span>
            <ChevronDown className="w-4 h-4 animate-bounce text-[#e8702a]" />
          </button>
        </div>
      </section>

      {/* Main Feeder Control Panel & Hub */}
      <section id="feeder-dashboard-section" className="py-12 bg-black">
        <FeederDashboard
          state={feederState}
          logs={logs}
          schedules={schedules}
          config={config}
          onFeed={handleFeed}
          onAddSchedule={handleAddSchedule}
          onToggleSchedule={handleToggleSchedule}
          onDeleteSchedule={handleDeleteSchedule}
          isLoading={isLoading}
        />
      </section>

      {/* Interactive Modal */}
      <InteractiveModal
        isOpen={modalType !== null}
        onClose={() => setModalType(null)}
        type={modalType}
      />
    </div>
  );
}
