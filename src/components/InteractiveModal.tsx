import React from 'react';
import { X, Compass, Layers, MapPin, BookOpen, Sparkles, ArrowRight } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'digging' | 'course' | 'field-guides' | 'geology' | 'plans' | 'live-tour' | 'signup' | null;
}

export default function InteractiveModal({ isOpen, onClose, type }: ModalProps) {
  if (!isOpen || !type) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md transition-opacity">
      <div className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-3xl p-6 md:p-8 text-white shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {type === 'digging' && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-[#e8702a]/20 text-[#e8702a] rounded-2xl">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-2xl font-bold font-playfair italic">Crustal Explorer</h3>
                <p className="text-xs text-zinc-400">Interactive Stratigraphy Mapping</p>
              </div>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">
              Drag your cursor across the terrain to peel back millions of years of rock strata. Each layer reveals embedded minerals, ancient fossil deposits, and fault lines.
            </p>

            <div className="space-y-3 bg-zinc-950 p-4 rounded-2xl border border-zinc-800">
              <div className="flex justify-between text-xs text-zinc-400">
                <span>Depth: 0m to -4,500m</span>
                <span className="text-[#e8702a]">Phanerozoic Eon</span>
              </div>
              <div className="space-y-2">
                <div className="p-3 bg-zinc-900 rounded-xl border border-zinc-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-amber-500"></span>
                    <span className="text-sm font-medium">Holocene Sediment</span>
                  </div>
                  <span className="text-xs text-zinc-500">0 – 10,000 yrs</span>
                </div>
                <div className="p-3 bg-zinc-900 rounded-xl border border-zinc-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-orange-600"></span>
                    <span className="text-sm font-medium">Cretaceous Limestone</span>
                  </div>
                  <span className="text-xs text-zinc-500">66 – 145 Mya</span>
                </div>
                <div className="p-3 bg-zinc-900 rounded-xl border border-zinc-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-amber-800"></span>
                    <span className="text-sm font-medium">Devonian Black Shale</span>
                  </div>
                  <span className="text-xs text-zinc-500">358 – 419 Mya</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-full bg-[#e8702a] hover:bg-[#d2611f] text-white text-sm font-medium transition-colors"
              >
                Continue Exploring
              </button>
            </div>
          </div>
        )}

        {type === 'course' && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-500/20 text-blue-400 rounded-2xl">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-2xl font-bold font-playfair italic">Geology Fundamentals</h3>
                <p className="text-xs text-zinc-400">Mastering Deep Time & Rock Mechanics</p>
              </div>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">
              Join 14,000+ field geologists, researchers, and earth science enthusiasts in our flagship course covering plate tectonics, mineralogy, and field mapping.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                <h4 className="font-semibold text-sm mb-1 text-white">Module 1: Petrology</h4>
                <p className="text-xs text-zinc-400">Igneous, metamorphic, and sedimentary identification.</p>
              </div>
              <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                <h4 className="font-semibold text-sm mb-1 text-white">Module 2: Structural Geology</h4>
                <p className="text-xs text-zinc-400">Folds, faults, deformation analysis in 3D.</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full py-3 rounded-full bg-white text-zinc-900 hover:bg-zinc-200 font-semibold text-sm transition-colors"
            >
              Enroll in Course
            </button>
          </div>
        )}

        {type === 'field-guides' && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-2xl">
                <MapPin className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-2xl font-bold font-playfair italic">Interactive Field Guides</h3>
                <p className="text-xs text-zinc-400">Global Geological Mapping</p>
              </div>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">
              Explore downloadable topographic and mineral maps for key geological formations across North America, Iceland, the Scottish Highlands, and Patagonia.
            </p>

            <div className="space-y-2">
              {['Icelandic Rift Valleys', 'Grand Canyon Stratigraphy', 'Scottish Highlands Thrust Faults'].map((guide, idx) => (
                <div key={idx} className="p-3 bg-zinc-950 rounded-xl border border-zinc-800 flex items-center justify-between">
                  <span className="text-sm font-medium">{guide}</span>
                  <span className="text-xs text-[#e8702a] flex items-center gap-1 font-medium">
                    Download PDF <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={onClose}
              className="w-full py-3 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white font-medium text-sm transition-colors"
            >
              Close
            </button>
          </div>
        )}

        {type === 'geology' && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-500/20 text-purple-400 rounded-2xl">
                <Compass className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-2xl font-bold font-playfair italic">The Science of Lithos</h3>
                <p className="text-xs text-zinc-400">Decoding Crustal Evolution</p>
              </div>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">
              At Lithos, we combine satellite imagery, lidar terrain scans, and seismic spectroscopy to model rock formations in real time.
            </p>

            <button
              onClick={onClose}
              className="w-full py-3 rounded-full bg-white text-zinc-900 hover:bg-zinc-200 font-semibold text-sm transition-colors"
            >
              Learn More
            </button>
          </div>
        )}

        {type === 'plans' && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-amber-500/20 text-amber-400 rounded-2xl">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-2xl font-bold font-playfair italic">Lithos Membership</h3>
                <p className="text-xs text-zinc-400">Choose Your Access Tier</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                <div className="text-xs text-[#e8702a] font-semibold uppercase tracking-wider mb-1">Explorer</div>
                <div className="text-2xl font-bold mb-2">$12<span className="text-xs text-zinc-500">/mo</span></div>
                <p className="text-xs text-zinc-400 mb-3">Access to interactive maps & field guides.</p>
                <button onClick={onClose} className="w-full py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white">Select</button>
              </div>
              <div className="p-4 bg-zinc-950 rounded-2xl border border-[#e8702a]">
                <div className="text-xs text-[#e8702a] font-semibold uppercase tracking-wider mb-1">Researcher</div>
                <div className="text-2xl font-bold mb-2">$29<span className="text-xs text-zinc-500">/mo</span></div>
                <p className="text-xs text-zinc-400 mb-3">Full course, raw GIS layers & 3D models.</p>
                <button onClick={onClose} className="w-full py-2 rounded-xl bg-[#e8702a] hover:bg-[#d2611f] text-xs font-medium text-white">Select</button>
              </div>
            </div>
          </div>
        )}

        {type === 'live-tour' && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-red-500/20 text-red-400 rounded-2xl">
                <Compass className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-2xl font-bold font-playfair italic">Live Geological Field Tour</h3>
                <p className="text-xs text-zinc-400">Virtual Guided Excursions</p>
              </div>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">
              Join our chief geologist live from the Kilauea volcanic rift zone this Saturday at 10:00 AM UTC.
            </p>

            <button
              onClick={onClose}
              className="w-full py-3 rounded-full bg-[#e8702a] hover:bg-[#d2611f] text-white font-medium text-sm transition-colors"
            >
              Reserve Virtual Seat
            </button>
          </div>
        )}

        {type === 'signup' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-2xl font-bold font-playfair italic mb-1">Create Your Account</h3>
              <p className="text-xs text-zinc-400">Unlock high-definition crustal maps and field guides.</p>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); onClose(); }} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Full Name</label>
                <input
                  type="text"
                  placeholder="Dr. Sarah Jenkins"
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#e8702a]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Email Address</label>
                <input
                  type="email"
                  placeholder="sarah@lithos.geo"
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#e8702a]"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#e8702a] hover:bg-[#d2611f] text-white font-semibold text-sm transition-colors mt-2"
              >
                Sign Up Now
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
