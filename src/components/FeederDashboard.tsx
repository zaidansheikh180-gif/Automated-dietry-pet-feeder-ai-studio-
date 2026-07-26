import React, { useState } from 'react';
import {
  Power,
  Clock,
  Activity,
  Wifi,
  RotateCw,
  Plus,
  Trash2,
  Calendar,
  Layers,
  Dog,
  Cat,
  Cpu,
  CheckCircle2,
  AlertCircle,
  Play,
  Settings,
  Sparkles
} from 'lucide-react';
import { FeederState, FeedLog, Schedule, FeederConfig } from '../types';
import FirmwareInspector from './FirmwareInspector';

interface FeederDashboardProps {
  state: FeederState;
  logs: FeedLog[];
  schedules: Schedule[];
  config: FeederConfig;
  onFeed: (portion: number, pet: string) => void;
  onAddSchedule: (sched: Omit<Schedule, 'id'>) => void;
  onToggleSchedule: (id: string, enabled: boolean) => void;
  onDeleteSchedule: (id: string) => void;
  isLoading: boolean;
}

function formatTo12Hour(time24: string): string {
  if (!time24) return '';
  const parts = time24.split(':');
  if (parts.length < 2) return time24;
  let h = parseInt(parts[0], 10);
  const m = parts[1].padStart(2, '0');
  if (isNaN(h)) return time24;
  const period = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${String(h).padStart(2, '0')}:${m} ${period}`;
}

function parseTime24To12(time24: string) {
  const parts = time24.split(':');
  let h = parseInt(parts[0] || '12', 10);
  const m = parseInt(parts[1] || '0', 10);
  const period: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return { hour12: h, minute: m, period };
}

function convert12To24(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  let h = hour12;
  if (period === 'PM' && h < 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export default function FeederDashboard({
  state,
  logs,
  schedules,
  config,
  onFeed,
  onAddSchedule,
  onToggleSchedule,
  onDeleteSchedule,
  isLoading
}: FeederDashboardProps) {
  const [selectedPortion, setSelectedPortion] = useState<number>(1);
  const [selectedPet, setSelectedPet] = useState<string>('Munchkin Cat (Milo)');
  const [activeTab, setActiveTab] = useState<'control' | 'schedules' | 'history' | 'pet-profiles' | 'firmware'>('control');

  // Schedule modal state
  const [showAddSched, setShowAddSched] = useState(false);
  const [hour12, setHour12] = useState<number>(12);
  const [minute, setMinute] = useState<number>(0);
  const [period, setPeriod] = useState<'AM' | 'PM'>('PM');
  const [timeMode, setTimeMode] = useState<'12h' | '24h'>('12h');
  const [newTime, setNewTime] = useState('12:00');
  const [newLabel, setNewLabel] = useState('Lunch Meal');
  const [newPet, setNewPet] = useState('Munchkin Cat (Milo)');
  const [newPortion, setNewPortion] = useState(1);

  // Pet Profile Calculator
  const [petType, setPetType] = useState<'cat' | 'dog'>('cat');
  const [petWeightKg, setPetWeightKg] = useState<number>(4);
  const [activityLevel, setActivityLevel] = useState<'low' | 'normal' | 'high'>('normal');

  const calcDailyCalories = () => {
    let rer = 70 * Math.pow(petWeightKg, 0.75); // Resting Energy Requirement
    let factor = 1.2;
    if (petType === 'cat') {
      factor = activityLevel === 'low' ? 1.0 : activityLevel === 'high' ? 1.4 : 1.2;
    } else {
      factor = activityLevel === 'low' ? 1.2 : activityLevel === 'high' ? 1.8 : 1.4;
    }
    return Math.round(rer * factor);
  };

  const handleCreateSched = (e: React.FormEvent) => {
    e.preventDefault();
    const computedTime = timeMode === '12h' ? convert12To24(hour12, minute, period) : newTime;
    if (!computedTime || !newLabel) return;
    onAddSchedule({
      time: computedTime,
      label: newLabel,
      pet: newPet,
      portion: newPortion,
      enabled: true,
      repeatDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    });
    setShowAddSched(false);
    setNewLabel('');
  };

  const formatUptime = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const secs = sec % 60;
    return `${hrs}h ${mins}m ${secs}s`;
  };

  return (
    <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 space-y-8 text-white">
      {/* Dashboard Sub-Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-zinc-900/90 border border-zinc-800 backdrop-blur-xl p-5 rounded-3xl">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className={`p-3 rounded-2xl ${state.isDispensing ? 'bg-orange-500 text-white animate-pulse' : 'bg-zinc-800 text-[#e8702a]'}`}>
              <Power className="w-6 h-6" />
            </div>
            <span
              className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-zinc-900 ${
                state.isOnline ? 'bg-emerald-500' : 'bg-red-500'
              }`}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold font-playfair italic">Smart Pet Feeder Hub</h2>
              <span className="text-[11px] bg-zinc-800 text-zinc-300 font-mono px-2 py-0.5 rounded-full border border-zinc-700">
                ESP8266 NodeMCU
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              Hotspot: <span className="text-zinc-200 font-mono">{config.targetSsid}</span> | IP: <span className="text-zinc-200 font-mono">{state.ipAddress}</span> | Blynk Token: <span className="text-zinc-200 font-mono">{config.blynkToken.slice(0, 8)}...</span>
            </p>
          </div>
        </div>

        {/* Dashboard Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-black/60 p-1.5 rounded-2xl border border-zinc-800 text-xs">
          <button
            onClick={() => setActiveTab('control')}
            className={`px-3.5 py-2 rounded-xl transition-colors font-medium flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'control' ? 'bg-[#e8702a] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Play className="w-3.5 h-3.5" /> Quick Control
          </button>
          <button
            onClick={() => setActiveTab('schedules')}
            className={`px-3.5 py-2 rounded-xl transition-colors font-medium flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'schedules' ? 'bg-[#e8702a] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> Schedules ({schedules.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3.5 py-2 rounded-xl transition-colors font-medium flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'history' ? 'bg-[#e8702a] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Feed Logs
          </button>
          <button
            onClick={() => setActiveTab('pet-profiles')}
            className={`px-3.5 py-2 rounded-xl transition-colors font-medium flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'pet-profiles' ? 'bg-[#e8702a] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Cat className="w-3.5 h-3.5" /> Dietary Calc
          </button>
          <button
            onClick={() => setActiveTab('firmware')}
            className={`px-3.5 py-2 rounded-xl transition-colors font-medium flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'firmware' ? 'bg-[#e8702a] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" /> C++ Firmware
          </button>
        </div>
      </div>

      {/* Main Tab Views */}
      {activeTab === 'control' && (
        <div className="space-y-6">
          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 flex items-center gap-3">
              <div className="p-3 bg-amber-500/10 text-amber-500 rounded-xl">
                <RotateCw className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-zinc-400">Total Feeds</p>
                <p className="text-xl font-bold">{state.totalFeedCount}</p>
              </div>
            </div>

            <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 flex items-center gap-3">
              <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-zinc-400">Feeder Status</p>
                <p className="text-sm font-semibold text-emerald-400">{state.statusText}</p>
              </div>
            </div>

            <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 flex items-center gap-3">
              <div className="p-3 bg-blue-500/10 text-blue-500 rounded-xl">
                <Wifi className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-zinc-400">Wi-Fi Signal</p>
                <p className="text-sm font-semibold">{state.rssi} dBm (Strong)</p>
              </div>
            </div>

            <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 flex items-center gap-3">
              <div className="p-3 bg-purple-500/10 text-purple-500 rounded-xl">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-zinc-400">NodeMCU Uptime</p>
                <p className="text-sm font-semibold font-mono">{formatUptime(state.uptimeSeconds)}</p>
              </div>
            </div>
          </div>

          {/* Interactive Live Dispense Control Card */}
          <div className="bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 border border-zinc-800 p-6 md:p-8 rounded-3xl space-y-6 shadow-2xl relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold font-playfair italic flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#e8702a]" /> Dispense Food Control
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Triggers Servo Gate on Pin <span className="font-mono text-zinc-200">D4</span> via Blynk Virtual Pin <span className="font-mono text-zinc-200">V0 / V1</span>
                </p>
              </div>

              {/* Servo Gate Graphic Indicator */}
              <div className="flex items-center gap-3 bg-zinc-950 px-4 py-2.5 rounded-2xl border border-zinc-800">
                <div className="text-xs">
                  <div className="text-zinc-400">Servo Gate Angle</div>
                  <div className="font-bold text-sm font-mono text-white">
                    {state.isDispensing ? '180° (OPEN)' : '0° (CLOSED)'}
                  </div>
                </div>
                <div
                  className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                    state.isDispensing
                      ? 'border-orange-500 bg-orange-500/20 text-orange-500 rotate-180'
                      : 'border-zinc-700 bg-zinc-900 text-zinc-500 rotate-0'
                  }`}
                >
                  <RotateCw className={`w-4 h-4 ${state.isDispensing ? 'animate-spin' : ''}`} />
                </div>
              </div>
            </div>

            {/* Config Selectors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              {/* Pet Target Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Target Pet Profile
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setSelectedPet('Munchkin Cat (Milo)')}
                    className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                      selectedPet === 'Munchkin Cat (Milo)'
                        ? 'border-[#e8702a] bg-[#e8702a]/10 text-white'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                      <Cat className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">Milo</div>
                      <div className="text-[11px] text-zinc-400">Munchkin Cat</div>
                    </div>
                  </button>

                  <button
                    onClick={() => setSelectedPet('Tibetan Mastiff (Zeus)')}
                    className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                      selectedPet === 'Tibetan Mastiff (Zeus)'
                        ? 'border-[#e8702a] bg-[#e8702a]/10 text-white'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400">
                      <Dog className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">Zeus</div>
                      <div className="text-[11px] text-zinc-400">Tibetan Mastiff</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Portion Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Portion Size Multiplier
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { mult: 1, label: '1x Portion', time: '1.5 sec' },
                    { mult: 2, label: '2x Portion', time: '3.0 sec' },
                    { mult: 3, label: '3x Portion', time: '4.5 sec' }
                  ].map((p) => (
                    <button
                      key={p.mult}
                      onClick={() => setSelectedPortion(p.mult)}
                      className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                        selectedPortion === p.mult
                          ? 'border-[#e8702a] bg-[#e8702a] text-white font-bold'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <div className="text-sm">{p.label}</div>
                      <div className="text-[10px] opacity-80">{p.time}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Main Dispense Action Button */}
            <div className="pt-4">
              <button
                disabled={state.isDispensing || isLoading}
                onClick={() => onFeed(selectedPortion, selectedPet)}
                className={`w-full py-4 rounded-2xl text-base font-bold transition-all shadow-xl flex items-center justify-center gap-3 cursor-pointer ${
                  state.isDispensing
                    ? 'bg-orange-600 text-white cursor-not-allowed animate-pulse'
                    : 'bg-[#e8702a] hover:bg-[#d2611f] text-white hover:scale-[1.01] active:scale-95 hover:shadow-[#e8702a]/30'
                }`}
              >
                <Power className={`w-5 h-5 ${state.isDispensing ? 'animate-spin' : ''}`} />
                {state.isDispensing
                  ? 'DISPENSING FOOD VIA ESP8266 SERVO...'
                  : `DISPENSE FOOD NOW (${selectedPortion}x Portion for ${selectedPet.split(' ')[0]})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedules Tab View */}
      {activeTab === 'schedules' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold font-playfair italic">Automated Dietary Schedules</h3>
              <p className="text-xs text-zinc-400">Timers evaluate local time and trigger Blynk Virtual Pins automatically</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-zinc-900 border border-zinc-800 px-3.5 py-1.5 rounded-full text-xs font-mono text-emerald-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Local Time: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
              <button
                onClick={() => setShowAddSched(true)}
                className="flex items-center gap-2 bg-[#e8702a] hover:bg-[#d2611f] text-white text-xs font-semibold px-4 py-2.5 rounded-full transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Feeding Schedule
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {schedules.map((s) => (
              <div
                key={s.id}
                className={`p-5 rounded-3xl border transition-all ${
                  s.enabled ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-950/50 border-zinc-900 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-mono font-bold text-white">{formatTo12Hour(s.time)}</span>
                    <span className="text-xs font-mono text-zinc-500 font-normal">({s.time})</span>
                  </div>
                  <button
                    onClick={() => onToggleSchedule(s.id, !s.enabled)}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                      s.enabled ? 'bg-[#e8702a]' : 'bg-zinc-800'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                        s.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <h4 className="font-semibold text-sm text-white mb-1">{s.label}</h4>
                <p className="text-xs text-zinc-400 mb-3">
                  Target: <span className="text-zinc-200">{s.pet}</span> | Portion: <span className="text-[#e8702a] font-bold">{s.portion}x ({s.portion * 1.5}s Gate)</span>
                </p>

                {/* Instant Test Feed Button */}
                <button
                  disabled={isLoading || state.isDispensing}
                  onClick={() => onFeed(s.portion, s.pet)}
                  className="w-full mb-3 py-1.5 px-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-xs font-semibold text-amber-400 hover:text-amber-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Test Schedule Trigger Now
                </button>

                <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 text-xs text-zinc-500">
                  <div className="flex gap-1 font-mono text-[10px]">
                    {s.repeatDays.map((d, i) => (
                      <span key={i} className="bg-zinc-900 px-1.5 py-0.5 rounded text-zinc-400">{d}</span>
                    ))}
                  </div>
                  <button
                    onClick={() => onDeleteSchedule(s.id)}
                    className="text-zinc-600 hover:text-red-400 transition-colors p-1 cursor-pointer"
                    title="Delete schedule"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add Schedule Modal */}
          {showAddSched && (
            <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl w-full max-w-md space-y-5 text-white">
                <h3 className="text-xl font-bold font-playfair italic">Add New Feeding Timer</h3>
                <form onSubmit={handleCreateSched} className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                        Schedule Time & AM/PM
                      </label>
                      <div className="flex items-center gap-1 bg-zinc-950 p-0.5 rounded-lg border border-zinc-800 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setTimeMode('12h')}
                          className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                            timeMode === '12h' ? 'bg-[#e8702a] text-white' : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          12-Hour (AM/PM)
                        </button>
                        <button
                          type="button"
                          onClick={() => setTimeMode('24h')}
                          className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                            timeMode === '24h' ? 'bg-[#e8702a] text-white' : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          24-Hour
                        </button>
                      </div>
                    </div>

                    {timeMode === '12h' ? (
                      <div className="space-y-2">
                        <div className="grid grid-cols-3 gap-2 items-center">
                          {/* Hour Selector */}
                          <div>
                            <label className="block text-[10px] text-zinc-500 mb-1">Hour (1-12)</label>
                            <select
                              value={hour12}
                              onChange={(e) => {
                                const h = parseInt(e.target.value, 10);
                                setHour12(h);
                                setNewTime(convert12To24(h, minute, period));
                              }}
                              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-mono text-white focus:outline-none focus:border-[#e8702a] cursor-pointer"
                            >
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                                <option key={h} value={h}>
                                  {String(h).padStart(2, '0')}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Minute Selector */}
                          <div>
                            <label className="block text-[10px] text-zinc-500 mb-1">Minute (00-59)</label>
                            <select
                              value={minute}
                              onChange={(e) => {
                                const m = parseInt(e.target.value, 10);
                                setMinute(m);
                                setNewTime(convert12To24(hour12, m, period));
                              }}
                              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-mono text-white focus:outline-none focus:border-[#e8702a] cursor-pointer"
                            >
                              {Array.from({ length: 60 }, (_, i) => i).map((m) => (
                                <option key={m} value={m}>
                                  {String(m).padStart(2, '0')}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* AM / PM Selector */}
                          <div>
                            <label className="block text-[10px] text-zinc-500 mb-1">AM / PM</label>
                            <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                              <button
                                type="button"
                                onClick={() => {
                                  setPeriod('AM');
                                  setNewTime(convert12To24(hour12, minute, 'AM'));
                                }}
                                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  period === 'AM'
                                    ? 'bg-[#e8702a] text-white shadow-md'
                                    : 'text-zinc-400 hover:text-white'
                                }`}
                              >
                                AM
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPeriod('PM');
                                  setNewTime(convert12To24(hour12, minute, 'PM'));
                                }}
                                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  period === 'PM'
                                    ? 'bg-[#e8702a] text-white shadow-md'
                                    : 'text-zinc-400 hover:text-white'
                                }`}
                              >
                                PM
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Calculated preview */}
                        <div className="flex items-center justify-between px-3 py-2 bg-zinc-950/80 rounded-xl border border-zinc-800/80 text-xs">
                          <span className="text-zinc-400">Feeding Time:</span>
                          <span className="font-mono font-bold text-[#e8702a]">
                            {String(hour12).padStart(2, '0')}:{String(minute).padStart(2, '0')} {period}
                            <span className="text-zinc-500 text-[11px] font-normal ml-2">({convert12To24(hour12, minute, period)} 24h)</span>
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <input
                          type="time"
                          value={newTime}
                          onChange={(e) => {
                            setNewTime(e.target.value);
                            const parsed = parseTime24To12(e.target.value);
                            setHour12(parsed.hour12);
                            setMinute(parsed.minute);
                            setPeriod(parsed.period);
                          }}
                          className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-mono text-white focus:outline-none focus:border-[#e8702a]"
                          required
                        />
                        <div className="flex items-center justify-between px-3 py-2 mt-2 bg-zinc-950/80 rounded-xl border border-zinc-800/80 text-xs">
                          <span className="text-zinc-400">12-Hour Format:</span>
                          <span className="font-mono font-bold text-[#e8702a]">{formatTo12Hour(newTime)}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">Meal Description</label>
                    <input
                      type="text"
                      placeholder="e.g. Late Night Snack"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#e8702a]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">Assign Pet</label>
                    <select
                      value={newPet}
                      onChange={(e) => setNewPet(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#e8702a]"
                    >
                      <option value="Munchkin Cat (Milo)">Munchkin Cat (Milo)</option>
                      <option value="Tibetan Mastiff (Zeus)">Tibetan Mastiff (Zeus)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">Portion Multiplier</label>
                    <div className="flex gap-2">
                      {[1, 2, 3].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setNewPortion(m)}
                          className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-colors ${
                            newPortion === m
                              ? 'bg-[#e8702a] border-[#e8702a] text-white'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                          }`}
                        >
                          {m}x Portion
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-3">
                    <button
                      type="button"
                      onClick={() => setShowAddSched(false)}
                      className="px-5 py-2.5 rounded-full bg-zinc-800 text-xs font-medium text-zinc-300 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-full bg-[#e8702a] hover:bg-[#d2611f] text-xs font-semibold text-white"
                    >
                      Save Schedule
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Feeding Logs History Tab */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold font-playfair italic">Dispense Event Logs</h3>
            <span className="text-xs text-zinc-400">{logs.length} Total Recorded Events</span>
          </div>

          <div className="bg-zinc-950 border border-zinc-800 rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900 border-b border-zinc-800 text-zinc-400 uppercase tracking-wider">
                  <tr>
                    <th className="p-4">Timestamp</th>
                    <th className="p-4">Pet Target</th>
                    <th className="p-4">Trigger Source</th>
                    <th className="p-4">Portion</th>
                    <th className="p-4">Duration</th>
                    <th className="p-4">Gate Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="p-4 font-mono text-zinc-300">
                        {new Date(log.timestamp).toLocaleTimeString()} ({new Date(log.timestamp).toLocaleDateString()})
                      </td>
                      <td className="p-4 font-medium text-white">{log.pet}</td>
                      <td className="p-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-medium ${
                            log.source === 'Web UI'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : log.source === 'Blynk Cloud'
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                              : log.source === 'Physical Button'
                              ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          }`}
                        >
                          {log.source}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-[#e8702a]">{log.portion}x</td>
                      <td className="p-4 font-mono text-zinc-400">{log.durationMs} ms</td>
                      <td className="p-4">
                        <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Dispensed
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Pet Dietary Profiles Calculator Tab */}
      {activeTab === 'pet-profiles' && (
        <div className="bg-zinc-950 border border-zinc-800 p-6 md:p-8 rounded-3xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-500/20 text-amber-400 rounded-2xl">
              <Cat className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold font-playfair italic">Veterinary Dietary Portion Calculator</h3>
              <p className="text-xs text-zinc-400">Calculates Resting Energy Requirement (RER) & daily portion multipliers</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div className="space-y-4 bg-zinc-900 p-5 rounded-2xl border border-zinc-800">
              <label className="block text-xs font-semibold text-zinc-400 uppercase">Pet Species</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setPetType('cat')}
                  className={`py-2.5 rounded-xl font-medium text-xs border transition-colors ${
                    petType === 'cat' ? 'bg-[#e8702a] border-[#e8702a] text-white' : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  Cat 🐱
                </button>
                <button
                  onClick={() => setPetType('dog')}
                  className={`py-2.5 rounded-xl font-medium text-xs border transition-colors ${
                    petType === 'dog' ? 'bg-[#e8702a] border-[#e8702a] text-white' : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  Dog 🐶
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase mb-1">
                  Weight ({petWeightKg} kg / {(petWeightKg * 2.205).toFixed(1)} lbs)
                </label>
                <input
                  type="range"
                  min="1"
                  max="60"
                  value={petWeightKg}
                  onChange={(e) => setPetWeightKg(Number(e.target.value))}
                  className="w-full accent-[#e8702a]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase mb-1">Activity Level</label>
                <select
                  value={activityLevel}
                  onChange={(e) => setActivityLevel(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                >
                  <option value="low">Low (Indoor / Senior)</option>
                  <option value="normal">Normal (Active)</option>
                  <option value="high">High (Outdoor / Athletic)</option>
                </select>
              </div>
            </div>

            <div className="md:col-span-2 bg-gradient-to-br from-zinc-900 to-black p-6 rounded-2xl border border-zinc-800 flex flex-col justify-between space-y-4">
              <div>
                <span className="text-xs text-[#e8702a] font-semibold uppercase tracking-wider">Recommended Daily Calorie Intake</span>
                <div className="text-4xl font-bold font-mono text-white mt-1">
                  {calcDailyCalories()} <span className="text-sm font-sans text-zinc-400">kcal/day</span>
                </div>
                <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                  Based on a standard dry kibble density (~380 kcal/cup), we recommend splitting this into <span className="text-white font-bold">2 automated feeds per day</span> with a <span className="text-[#e8702a] font-bold">{calcDailyCalories() > 400 ? '2x' : '1x'} Portion Multiplier</span>.
                </p>
              </div>

              <div className="p-4 bg-zinc-950 rounded-xl border border-zinc-800 flex items-center justify-between">
                <span className="text-xs text-zinc-400">Quick Apply to Feeder Settings:</span>
                <button
                  onClick={() => {
                    setSelectedPortion(calcDailyCalories() > 400 ? 2 : 1);
                    setActiveTab('control');
                  }}
                  className="px-4 py-2 rounded-full bg-[#e8702a] hover:bg-[#d2611f] text-xs font-semibold text-white transition-colors"
                >
                  Apply Portion ({calcDailyCalories() > 400 ? '2x' : '1x'})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Firmware Inspector Tab */}
      {activeTab === 'firmware' && <FirmwareInspector />}
    </div>
  );
}
