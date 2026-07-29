import { useEffect, useRef, useState } from 'react';
import { Menu, X, ChevronRight, Power, ArrowLeft, Sliders, Home, ChevronDown, Zap, Clock, ShieldCheck, Heart, Sparkles, HeartHandshake, Cpu, Wifi, Scale, CheckCircle2, Code2, Layers, Activity, Globe, ExternalLink, Github } from 'lucide-react';
import RevealLayer from './components/RevealLayer';
import InteractiveModal from './components/InteractiveModal';
import FeederDashboard from './components/FeederDashboard';
import { FeederState, FeedLog, Schedule, FeederConfig } from './types';
import nutripawsLogo from './assets/images/nutripaws_logo_1785085410355.jpg';
import { ScrollText, ScrollRevealBox } from './components/ScrollTextReveal';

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
  const [activePage, setActivePage] = useState<'home' | 'control-panel'>('home');
  const [inAboutSection, setInAboutSection] = useState(false);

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

  // Track scrolling to hide top navbar when in About Us section
  useEffect(() => {
    const handleScroll = () => {
      if (activePage !== 'home') {
        setInAboutSection(false);
        return;
      }
      const aboutElem = document.getElementById('about-section');
      if (aboutElem) {
        const rect = aboutElem.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.6) {
          setInAboutSection(true);
        } else {
          setInAboutSection(false);
        }
      } else {
        setInAboutSection(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activePage]);

  const goToPage = (page: 'home' | 'control-panel') => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className="min-h-screen bg-black tracking-[-0.02em] text-white"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Fixed Navigation */}
      <nav
        className={`fixed top-0 left-0 right-0 z-[100] flex items-center justify-between p-4 sm:p-5 bg-transparent transition-all duration-500 ease-in-out ${
          inAboutSection
            ? 'opacity-0 pointer-events-none -translate-y-full'
            : 'opacity-100 pointer-events-auto translate-y-0'
        }`}
      >
        {/* Left Logo */}
        <div className="flex items-center gap-4 sm:gap-6">
          <div
            className="flex items-center gap-2.5 cursor-pointer"
            onClick={() => goToPage('home')}
            title="Go to Home Showcase"
          >
            <svg width="26" height="26" viewBox="0 0 256 256" fill="#ffffff">
              <path d="M 256 256 L 128 256 L 0 128 L 128 128 Z M 256 128 L 128 128 L 0 0 L 128 0 Z" />
            </svg>
            <span className="font-bold text-sm hidden sm:inline text-zinc-100">Smart Feeder</span>
          </div>
        </div>

        {/* Right Desktop Button */}
        <div className="hidden sm:flex items-center gap-2">
          {activePage === 'home' ? (
            <button
              onClick={() => goToPage('control-panel')}
              className="bg-[#e8702a] hover:bg-[#d2611f] text-white text-xs font-semibold px-5 py-2.5 rounded-full transition-colors flex items-center gap-1.5 cursor-pointer shadow-lg"
            >
              <span>Control Panel</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => goToPage('home')}
              className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-semibold px-4 py-2.5 rounded-full transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back Cover</span>
            </button>
          )}
        </div>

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
                goToPage('home');
                setMobileNavOpen(false);
              }}
              className="w-full py-3.5 rounded-full bg-zinc-800 text-white font-bold text-base transition-colors flex items-center justify-center gap-2"
            >
              <Home className="w-4 h-4" />
              Home Showcase
            </button>
            <button
              onClick={() => {
                goToPage('control-panel');
                setMobileNavOpen(false);
              }}
              className="w-full py-3.5 rounded-full bg-[#e8702a] text-white font-bold text-base transition-colors flex items-center justify-center gap-2"
            >
              <Sliders className="w-4 h-4" />
              Feeder Control Panel
            </button>
            <button
              onClick={() => {
                handleFeed(1, 'Pet Feeder');
                setMobileNavOpen(false);
              }}
              className="w-full py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-base transition-colors"
            >
              Trigger Quick Feed
            </button>
          </div>
        </div>
      )}

      {/* PAGE 1: Home Showcase Page */}
      {activePage === 'home' && (
        <main className="w-full bg-black">
          {/* Cover Hero Section */}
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

            {/* Scroll Indicator */}
            <div
              onClick={() => document.getElementById('about-section')?.scrollIntoView({ behavior: 'smooth' })}
              className="absolute bottom-8 left-1/2 -translate-x-1/2 z-50 text-white/80 hover:text-white flex flex-col items-center gap-1.5 cursor-pointer transition-transform hover:scale-105"
            >
              <span className="text-[11px] uppercase tracking-widest font-semibold text-zinc-300 backdrop-blur-md bg-black/50 px-4 py-1.5 rounded-full border border-white/10 shadow-lg">
                About Us
              </span>
              <ChevronDown className="w-4 h-4 text-[#e8702a] animate-bounce" />
            </div>
          </section>

          {/* About Us Section with 3D Glassmorphism & Emerald/Black Theme & Quinox Font */}
          <section id="about-section" className="relative w-full bg-[#030806] text-white py-28 px-4 sm:px-8 lg:px-16 overflow-hidden border-t border-emerald-950/60 font-quinox">
            {/* Ambient 3D Lighting & Glowing Orbs */}
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-emerald-500/10 rounded-full blur-[160px] pointer-events-none" />
            <div className="absolute top-10 left-10 w-[450px] h-[450px] bg-[#00FF87]/5 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-20 right-10 w-[550px] h-[550px] bg-emerald-900/20 rounded-full blur-[140px] pointer-events-none" />

            {/* Subtle Grid pattern overlay for 3D depth */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#05231715_1px,transparent_1px),linear-gradient(to_bottom,#05231715_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

            <div className="max-w-5xl mx-auto relative z-10 perspective-[1200px]">
              {/* Main 3D Glassmorphic Wrapper */}
              <div className="backdrop-blur-2xl bg-gradient-to-b from-[#0A1610]/80 via-black/95 to-[#040C08]/90 border border-emerald-500/30 shadow-[0_25px_70px_rgba(0,0,0,0.8),0_0_40px_rgba(16,185,129,0.12),inset_0_1px_1px_rgba(255,255,255,0.15)] rounded-3xl p-6 sm:p-12 lg:p-16 text-center space-y-16 relative transform-gpu transition-all duration-500">
                
                {/* PART 1: WHAT THE APP IS */}
                <div className="space-y-8">
                  {/* Top Floating Badge */}
                  <ScrollRevealBox delayMs={0} className="flex justify-center">
                    <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full backdrop-blur-md bg-emerald-950/60 border border-emerald-500/40 shadow-[0_4px_20px_rgba(16,185,129,0.2),inset_0_1px_0_rgba(255,255,255,0.2)] text-xs text-emerald-300 font-semibold tracking-widest uppercase">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_#10B981]" />
                      <span>NutriPaws • Smart Pet Care Platform</span>
                    </div>
                  </ScrollRevealBox>

                  {/* 3D Title Display Style in Quinox Font */}
                  <ScrollRevealBox delayMs={100} className="space-y-4">
                    <h2 className="text-4xl sm:text-6xl md:text-7xl font-quinox font-bold uppercase tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-emerald-100 to-teal-200 leading-tight drop-shadow-[0_10px_20px_rgba(0,0,0,0.9)]">
                      Automated dietary pet feeder
                    </h2>
                    <div className="w-36 h-1.5 bg-gradient-to-r from-transparent via-emerald-500 to-transparent mx-auto rounded-full shadow-[0_0_12px_#10B981]" />
                  </ScrollRevealBox>

                  {/* NutriPaws Logo with 3D Glass Floating Frame */}
                  <ScrollRevealBox delayMs={200} className="flex flex-col items-center justify-center my-6 relative group">
                    <div className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-gradient-to-tr from-emerald-600/30 via-teal-500/10 to-transparent blur-2xl group-hover:scale-110 transition-transform duration-500 pointer-events-none" />

                    <div className="relative p-3 sm:p-4 rounded-full backdrop-blur-xl bg-gradient-to-br from-emerald-900/40 via-black/80 to-emerald-950/60 border-2 border-emerald-400/40 shadow-[0_20px_50px_rgba(0,0,0,0.9),0_0_30px_rgba(16,185,129,0.3),inset_0_2px_4px_rgba(255,255,255,0.3)] transition-all duration-500 hover:scale-[1.04] hover:border-emerald-400 hover:shadow-[0_25px_60px_rgba(16,185,129,0.4)]">
                      <img
                        src={nutripawsLogo}
                        alt="NutriPaws Automated Dietary Pet Feeder Logo"
                        className="w-56 h-56 sm:w-72 sm:h-72 object-contain rounded-full bg-[#FAF8F2] shadow-2xl relative z-10"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <p className="mt-5 text-xs tracking-[0.25em] font-mono uppercase text-emerald-400 font-bold backdrop-blur-md bg-emerald-950/80 px-5 py-1.5 rounded-full border border-emerald-500/30 shadow-[0_4px_15px_rgba(0,0,0,0.5)]">
                      Smart Feeding, Happy Paws
                    </p>
                  </ScrollRevealBox>

                  {/* What it is Explanation Card with Scroll Text Reveal */}
                  <ScrollRevealBox delayMs={250} className="max-w-3xl mx-auto backdrop-blur-xl bg-gradient-to-b from-emerald-950/30 to-black/70 border border-emerald-500/25 p-6 sm:p-8 rounded-2xl shadow-[0_15px_35px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.1)] space-y-5 text-left sm:text-center">
                    <div className="inline-flex items-center gap-2 text-emerald-400 text-xs font-mono uppercase tracking-wider font-semibold">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      <span>1. What Is NutriPaws?</span>
                    </div>

                    <ScrollText
                      text="NutriPaws is an end-to-end IoT smart pet feeding ecosystem engineered to digitize and automate your pet's daily meal routine."
                      className="text-lg sm:text-2xl font-light leading-relaxed justify-center"
                      highlightColor="text-emerald-200 drop-shadow-[0_0_12px_rgba(16,185,129,0.4)]"
                      baseColor="text-emerald-950/80"
                    />

                    <ScrollText
                      text="By bridging physical hardware dispensers with real-time cloud connectivity, NutriPaws allows pet owners to dispense meals remotely, customize dietary portions, schedule automated feeding cycles, and keep track of feeding logs effortlessly from any device."
                      className="text-sm sm:text-base leading-relaxed justify-center"
                      highlightColor="text-zinc-300"
                      baseColor="text-zinc-700"
                    />
                  </ScrollRevealBox>
                </div>

                {/* PART 2: HOW IT CAN HELP PEOPLE */}
                <div className="space-y-8 pt-6 border-t border-emerald-500/20">
                  <ScrollRevealBox delayMs={0} className="space-y-2 text-center">
                    <div className="inline-flex items-center gap-2 text-teal-400 text-xs font-mono uppercase tracking-widest font-semibold px-4 py-1.5 rounded-full bg-teal-950/40 border border-teal-500/30">
                      <HeartHandshake className="w-4 h-4 text-teal-400" />
                      <span>2. How It Helps Pet Parents & Pets</span>
                    </div>
                    <h3 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
                      Designed to Bring Care, Convenience & Peace of Mind
                    </h3>
                  </ScrollRevealBox>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
                    <ScrollRevealBox delayMs={100}>
                      <div className="h-full backdrop-blur-xl bg-gradient-to-b from-emerald-950/30 via-black/80 to-black/90 border border-emerald-500/20 p-6 rounded-2xl space-y-3 shadow-[0_10px_30px_rgba(0,0,0,0.6)] hover:border-emerald-400/50 transition-all hover:-translate-y-1">
                        <div className="p-3 w-fit rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                          <Scale className="w-5 h-5" />
                        </div>
                        <h4 className="text-lg font-bold text-white">Weight & Portion Control</h4>
                        <ScrollText
                          text="Prevents overfeeding and obesity by allowing exact portion multipliers (1x, 2x, or 3x portions), helping keep cats and dogs at their ideal healthy weight."
                          className="text-xs leading-relaxed"
                          highlightColor="text-zinc-300"
                          baseColor="text-zinc-700"
                        />
                      </div>
                    </ScrollRevealBox>

                    <ScrollRevealBox delayMs={200}>
                      <div className="h-full backdrop-blur-xl bg-gradient-to-b from-emerald-950/30 via-black/80 to-black/90 border border-emerald-500/20 p-6 rounded-2xl space-y-3 shadow-[0_10px_30px_rgba(0,0,0,0.6)] hover:border-emerald-400/50 transition-all hover:-translate-y-1">
                        <div className="p-3 w-fit rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-300">
                          <Clock className="w-5 h-5" />
                        </div>
                        <h4 className="text-lg font-bold text-white">Peace of Mind During Busy Hours</h4>
                        <ScrollText
                          text="Whether working long office hours, running errands, or traveling, pet parents can dispense food remotely or trust automated daily timers to feed pets on time."
                          className="text-xs leading-relaxed"
                          highlightColor="text-zinc-300"
                          baseColor="text-zinc-700"
                        />
                      </div>
                    </ScrollRevealBox>

                    <ScrollRevealBox delayMs={300}>
                      <div className="h-full backdrop-blur-xl bg-gradient-to-b from-emerald-950/30 via-black/80 to-black/90 border border-emerald-500/20 p-6 rounded-2xl space-y-3 shadow-[0_10px_30px_rgba(0,0,0,0.6)] hover:border-emerald-400/50 transition-all hover:-translate-y-1">
                        <div className="p-3 w-fit rounded-xl bg-emerald-400/10 border border-emerald-400/30 text-emerald-300">
                          <Heart className="w-5 h-5" />
                        </div>
                        <h4 className="text-lg font-bold text-white">Sleep Better & End Morning Meows</h4>
                        <ScrollText
                          text="No more 5:00 AM wake-up calls from hungry pets demanding breakfast. The automated schedule delivers morning meals reliably while you sleep peacefully."
                          className="text-xs leading-relaxed"
                          highlightColor="text-zinc-300"
                          baseColor="text-zinc-700"
                        />
                      </div>
                    </ScrollRevealBox>

                    <ScrollRevealBox delayMs={400}>
                      <div className="h-full backdrop-blur-xl bg-gradient-to-b from-emerald-950/30 via-black/80 to-black/90 border border-emerald-500/20 p-6 rounded-2xl space-y-3 shadow-[0_10px_30px_rgba(0,0,0,0.6)] hover:border-emerald-400/50 transition-all hover:-translate-y-1">
                        <div className="p-3 w-fit rounded-xl bg-teal-400/10 border border-teal-400/30 text-teal-300">
                          <Activity className="w-5 h-5" />
                        </div>
                        <h4 className="text-lg font-bold text-white">Real-Time Feeding Audit Trail</h4>
                        <ScrollText
                          text="Logs every single feed event with exact timestamp, trigger source (manual vs timer), and portion quantity, ensuring full dietary visibility for vet visits."
                          className="text-xs leading-relaxed"
                          highlightColor="text-zinc-300"
                          baseColor="text-zinc-700"
                        />
                      </div>
                    </ScrollRevealBox>
                  </div>
                </div>

                {/* PART 3: HOW IT WAS MADE */}
                <div className="space-y-8 pt-6 border-t border-emerald-500/20">
                  <ScrollRevealBox delayMs={0} className="space-y-2 text-center">
                    <div className="inline-flex items-center gap-2 text-emerald-400 text-xs font-mono uppercase tracking-widest font-semibold px-4 py-1.5 rounded-full bg-emerald-950/40 border border-emerald-500/30">
                      <Code2 className="w-4 h-4 text-emerald-400" />
                      <span>3. How It Was Made</span>
                    </div>
                    <h3 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
                      Full-Stack Engineering & Hardware Integration
                    </h3>
                  </ScrollRevealBox>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                    <ScrollRevealBox delayMs={100}>
                      <div className="h-full group backdrop-blur-xl bg-gradient-to-b from-emerald-950/40 via-black/70 to-black/90 border border-emerald-500/20 hover:border-emerald-400/60 p-6 rounded-2xl space-y-3.5 transition-all duration-300 shadow-[0_10px_30px_rgba(0,0,0,0.6)] hover:shadow-[0_20px_40px_rgba(16,185,129,0.25)] hover:-translate-y-2 transform-gpu">
                        <div className="p-3 w-fit rounded-xl backdrop-blur-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-black transition-colors duration-300">
                          <Cpu className="w-5 h-5" />
                        </div>
                        <h4 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">ESP8266 & Servo Motors</h4>
                        <ScrollText
                          text="Built around NodeMCU ESP8266 Wi-Fi microcontrollers driving high-torque SG90 / MG996R servo gate mechanisms for precise 1.5-second dispensing cycles."
                          className="text-xs leading-relaxed"
                          highlightColor="text-zinc-300"
                          baseColor="text-zinc-700"
                        />
                      </div>
                    </ScrollRevealBox>

                    <ScrollRevealBox delayMs={250}>
                      <div className="h-full group backdrop-blur-xl bg-gradient-to-b from-emerald-950/40 via-black/70 to-black/90 border border-emerald-500/20 hover:border-emerald-400/60 p-6 rounded-2xl space-y-3.5 transition-all duration-300 shadow-[0_10px_30px_rgba(0,0,0,0.6)] hover:shadow-[0_20px_40px_rgba(16,185,129,0.25)] hover:-translate-y-2 transform-gpu">
                        <div className="p-3 w-fit rounded-xl backdrop-blur-md bg-teal-500/10 border border-teal-500/30 text-teal-300 group-hover:bg-teal-400 group-hover:text-black transition-colors duration-300">
                          <Wifi className="w-5 h-5" />
                        </div>
                        <h4 className="text-lg font-bold text-white group-hover:text-teal-300 transition-colors">Blynk Cloud REST API</h4>
                        <ScrollText
                          text="Uses Blynk IoT Cloud virtual pin datastreams (V0 for manual triggers, V1 for portion sizing, V2 for hopper sensors) for instantaneous low-latency sync."
                          className="text-xs leading-relaxed"
                          highlightColor="text-zinc-300"
                          baseColor="text-zinc-700"
                        />
                      </div>
                    </ScrollRevealBox>

                    <ScrollRevealBox delayMs={400}>
                      <div className="h-full group backdrop-blur-xl bg-gradient-to-b from-emerald-950/40 via-black/70 to-black/90 border border-emerald-500/20 hover:border-emerald-400/60 p-6 rounded-2xl space-y-3.5 transition-all duration-300 shadow-[0_10px_30px_rgba(0,0,0,0.6)] hover:shadow-[0_20px_40px_rgba(16,185,129,0.25)] hover:-translate-y-2 transform-gpu">
                        <div className="p-3 w-fit rounded-xl backdrop-blur-md bg-emerald-400/10 border border-emerald-400/30 text-emerald-300 group-hover:bg-emerald-400 group-hover:text-black transition-colors duration-300">
                          <Layers className="w-5 h-5" />
                        </div>
                        <h4 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">React & C++ Firmware</h4>
                        <ScrollText
                          text="Crafted with React 18, TypeScript, Tailwind CSS, and embedded C++ Arduino firmware featuring watchdog failsafes and local schedule EEPROM backup."
                          className="text-xs leading-relaxed"
                          highlightColor="text-zinc-300"
                          baseColor="text-zinc-700"
                        />
                      </div>
                    </ScrollRevealBox>
                  </div>
                </div>

                {/* 3D Action Buttons & Live Web Link */}
                <ScrollRevealBox delayMs={100} className="pt-6 border-t border-emerald-500/20 flex flex-col sm:flex-row items-center justify-center gap-4">
                  <button
                    onClick={() => goToPage('control-panel')}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-3 backdrop-blur-md bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 text-black font-extrabold text-sm px-8 py-3.5 rounded-full transition-all duration-300 hover:scale-105 cursor-pointer shadow-[0_10px_30px_rgba(16,185,129,0.4),inset_0_1px_0_rgba(255,255,255,0.4)] border border-emerald-300/40"
                  >
                    <Sliders className="w-4 h-4 text-black" />
                    <span>Open Feeder Control Panel</span>
                    <ChevronRight className="w-4 h-4 text-black animate-pulse" />
                  </button>

                  <a
                    href="https://automated-dietry-pet-feeder-155854923286.asia-southeast1.run.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 backdrop-blur-md bg-black/80 hover:bg-emerald-950/80 text-emerald-300 hover:text-emerald-200 font-bold text-sm px-7 py-3.5 rounded-full border border-emerald-500/40 hover:border-emerald-400 transition-all duration-300 hover:scale-105 shadow-[0_4px_20px_rgba(0,0,0,0.8)]"
                  >
                    <Globe className="w-4 h-4 text-emerald-400" />
                    <span>automated-dietry-pet-feeder</span>
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-400/70" />
                  </a>
                </ScrollRevealBox>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* PAGE 2: Dedicated Feeder Control Panel Page */}
      {activePage === 'control-panel' && (
        <main className="min-h-screen pt-24 pb-16 bg-black">
          {/* Top Page Header Bar */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-zinc-950 border border-zinc-800/80 p-5 rounded-2xl">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => goToPage('home')}
                  className="p-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  title="Back to Cover"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl sm:text-2xl font-bold font-playfair italic">Feeder Control Panel</h2>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-[#e8702a]/20 border border-[#e8702a]/30 text-[#e8702a] font-semibold">
                      Page 2
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">Manage real-time Blynk dispensing, dietary timers, hardware virtual pins, and local offset</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  disabled={feederState.isDispensing || isLoading}
                  onClick={() => handleFeed(1, 'Munchkin Cat (Milo)')}
                  className="w-full sm:w-auto bg-[#e8702a] hover:bg-[#d2611f] text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Power className="w-4 h-4" />
                  Instant Feed (1.5s Gate)
                </button>
              </div>
            </div>
          </div>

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
        </main>
      )}

      {/* Global Footer */}
      <footer className="w-full bg-[#020504] border-t border-emerald-950/80 text-zinc-500 py-10 px-4 sm:px-8 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src={nutripawsLogo} alt="NutriPaws" className="w-7 h-7 rounded-full border border-emerald-500/40 object-cover" />
            <span className="text-zinc-300 font-semibold tracking-wide">NutriPaws Smart Pet Feeder</span>
            <span className="text-zinc-600">•</span>
            <span className="text-emerald-500 font-mono text-[11px]">IoT Ecosystem</span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="https://automated-dietry-pet-feeder-155854923286.asia-southeast1.run.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 transition-colors font-mono"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>automated-dietry-pet-feeder</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>

      {/* Interactive Modal */}
      <InteractiveModal
        isOpen={modalType !== null}
        onClose={() => setModalType(null)}
        type={modalType}
      />
    </div>
  );
}
