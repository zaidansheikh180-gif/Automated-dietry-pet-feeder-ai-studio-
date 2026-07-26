import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory hardware & telemetry state
const DEFAULT_BLYNK_TOKEN = "kqsnn-1ngA3xgGm7rlA4Xn4QKny4fo7T";
let blynkToken = DEFAULT_BLYNK_TOKEN;
let localFeederIp = "192.168.4.1";

let feederState = {
  isOnline: true,
  isDispensing: false,
  statusText: "Online & Ready",
  uptimeSeconds: 1420,
  totalFeedCount: 18,
  lastDispensedTime: new Date(Date.now() - 3600000).toISOString(),
  portionMultiplier: 1,
  gateAngle: 0, // 0 closed, 180 open
  lastTriggerSource: "Blynk Cloud",
  wifiSsid: "Airtel_Aiman",
  ipAddress: "192.168.1.105",
  rssi: -58,
  firmwareVersion: "v2.4.0-BlynkEsp8266"
};

interface FeedLog {
  id: string;
  timestamp: string;
  source: 'Web UI' | 'Blynk Cloud' | 'Physical Button' | 'Scheduled Timer' | 'Local HTTP';
  portion: number;
  durationMs: number;
  status: 'Success' | 'In Progress' | 'Failed';
  pet: string;
}

let feedLogs: FeedLog[] = [
  {
    id: "log-1",
    timestamp: new Date(Date.now() - 7200000).toISOString(),
    source: "Scheduled Timer",
    portion: 1,
    durationMs: 1500,
    status: "Success",
    pet: "Munchkin Cat (Milo)"
  },
  {
    id: "log-2",
    timestamp: new Date(Date.now() - 14400000).toISOString(),
    source: "Blynk Cloud",
    portion: 2,
    durationMs: 3000,
    status: "Success",
    pet: "Tibetan Mastiff (Zeus)"
  },
  {
    id: "log-3",
    timestamp: new Date(Date.now() - 28800000).toISOString(),
    source: "Physical Button",
    portion: 1,
    durationMs: 1500,
    status: "Success",
    pet: "Munchkin Cat (Milo)"
  }
];

interface Schedule {
  id: string;
  time: string; // HH:MM
  label: string;
  pet: string;
  portion: number;
  enabled: boolean;
  repeatDays: string[];
}

let schedules: Schedule[] = [
  {
    id: "sched-1",
    time: "08:00",
    label: "Morning Breakfast",
    pet: "Munchkin Cat (Milo)",
    portion: 1,
    enabled: true,
    repeatDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
  },
  {
    id: "sched-2",
    time: "13:00",
    label: "Mid-day Snack",
    pet: "Munchkin Cat (Milo)",
    portion: 1,
    enabled: true,
    repeatDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
  },
  {
    id: "sched-3",
    time: "18:30",
    label: "Evening Dinner",
    pet: "Tibetan Mastiff (Zeus)",
    portion: 2,
    enabled: true,
    repeatDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
  }
];

let clientTimezone = "Asia/Kolkata"; // Default to IST (UTC+5:30)
let clientTzOffsetMinutes = -330;

// Helper to update state and log dispensing, with real Blynk Cloud REST API call
async function triggerDispense(source: FeedLog['source'], portion: number = 1, petName: string = "All Pets") {
  if (feederState.isDispensing) {
    return { success: false, message: "Feeder is currently dispensing. Please wait." };
  }

  const durationMs = 1500 * portion;
  feederState.isDispensing = true;
  feederState.statusText = `Dispensing Food (${portion}x Portion = ${durationMs / 1000}s)...`;
  feederState.gateAngle = 180;
  feederState.portionMultiplier = portion;
  feederState.totalFeedCount += 1;
  feederState.lastDispensedTime = new Date().toISOString();
  feederState.lastTriggerSource = source;

  let blynkSuccess = false;
  let blynkMessage = "";

  // 1. Trigger Blynk Cloud REST API for Portion
  try {
    // Step 1: Reset V1 on Blynk Cloud first so Blynk registers a new datastream transition
    const resetUrl = `https://blynk.cloud/external/api/update?token=${blynkToken}&v1=0`;
    await fetch(resetUrl, { method: 'GET' }).catch(() => null);

    // Short 100ms pause
    await new Promise(r => setTimeout(r, 100));

    // Step 2: Send portion multiplier to V1
    const blynkUrl = `https://blynk.cloud/external/api/update?token=${blynkToken}&v1=${portion}`;
    console.log(`[BLYNK OUTBOUND] Sending Portion (${portion}x -> Gate Open ${durationMs}ms) to Blynk API: ${blynkUrl}`);
    
    const response = await fetch(blynkUrl, { method: 'GET' });
    if (response.ok) {
      blynkSuccess = true;
      blynkMessage = `Command sent to Blynk Cloud -> NodeMCU (Portion: ${portion}x, Gate Open: ${durationMs}ms)`;
      console.log(`[BLYNK SUCCESS] Updated Virtual Pin V1=${portion} (Gate open ${durationMs}ms)`);
    } else {
      blynkMessage = `Blynk HTTP ${response.status}: ${response.statusText}`;
      console.error(`[BLYNK ERROR] ${blynkMessage}`);
    }
  } catch (err: any) {
    blynkMessage = err?.message || "Failed to reach Blynk Cloud";
    console.error(`[BLYNK EXCEPTION]`, err);
  }

  // 2. Local Fallback Web Server trigger
  if (!blynkSuccess && localFeederIp) {
    try {
      const localUrl = `http://${localFeederIp}/feed?portion=${portion}`;
      console.log(`[LOCAL FALLBACK] Attempting local web call: ${localUrl}`);
      const localRes = await fetch(localUrl, { signal: AbortSignal.timeout(2000) }).catch(() => null);
      if (localRes && localRes.ok) {
        blynkSuccess = true;
        blynkMessage = `Command sent via Local Network HTTP (${portion}x)`;
      }
    } catch (err) {}
  }

  const newLog: FeedLog = {
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    source,
    portion,
    durationMs,
    status: blynkSuccess ? "In Progress" : "In Progress",
    pet: petName
  };

  feedLogs.unshift(newLog);

  // Non-blocking timer to finish dispense UI state
  setTimeout(() => {
    feederState.isDispensing = false;
    feederState.statusText = "Online & Ready";
    feederState.gateAngle = 0;
    
    const logIndex = feedLogs.findIndex(l => l.id === newLog.id);
    if (logIndex !== -1) {
      feedLogs[logIndex].status = "Success";
    }
  }, durationMs);

  return {
    success: true,
    log: newLog,
    durationMs,
    blynkSent: blynkSuccess,
    blynkNote: blynkMessage
  };
}

// REST API Endpoints
app.get('/api/feeder/status', async (req, res) => {
  if (req.query.tzName && typeof req.query.tzName === 'string') {
    clientTimezone = req.query.tzName;
  }
  if (req.query.tzOffset) {
    const parsed = parseInt(req.query.tzOffset as string, 10);
    if (!isNaN(parsed)) {
      clientTzOffsetMinutes = parsed;
    }
  }

  // Query live Blynk Cloud hardware status
  try {
    const isConnUrl = `https://blynk.cloud/external/api/isHardwareConnected?token=${blynkToken}`;
    const response = await fetch(isConnUrl, { signal: AbortSignal.timeout(3000) }).catch(() => null);
    if (response && response.ok) {
      const text = await response.text();
      const isConnected = text.trim().toLowerCase() === 'true';
      feederState.isOnline = isConnected;
      if (isConnected && !feederState.isDispensing) {
        feederState.statusText = "Online & Connected to Blynk";
      } else if (!isConnected && !feederState.isDispensing) {
        feederState.statusText = "NodeMCU Offline";
      }
    }
  } catch (err) {}

  // Fetch telemetry uptime V2 from Blynk if connected
  try {
    const getUptimeUrl = `https://blynk.cloud/external/api/get?token=${blynkToken}&v2`;
    const response = await fetch(getUptimeUrl, { signal: AbortSignal.timeout(2000) }).catch(() => null);
    if (response && response.ok) {
      const text = await response.text();
      const uptimeSec = parseInt(text, 10);
      if (!isNaN(uptimeSec) && uptimeSec > 0) {
        feederState.uptimeSeconds = uptimeSec;
      }
    }
  } catch (err) {}

  res.json({
    state: feederState,
    logs: feedLogs.slice(0, 20),
    schedules,
    config: {
      blynkToken,
      localFeederIp,
      blynkTemplateId: "TMPL3uGAlqKca",
      blynkTemplateName: "Quickstart Template",
      targetSsid: "Airtel_Aiman"
    }
  });
});

app.post('/api/feeder/feed', async (req, res) => {
  const { portion = 1, source = 'Web UI', pet = 'Pet Feeder' } = req.body || {};
  const result = await triggerDispense(source, Number(portion), pet);
  if (!result.success) {
    return res.status(400).json(result);
  }
  res.json(result);
});

app.post('/api/feeder/portion', (req, res) => {
  const { portion = 1 } = req.body || {};
  feederState.portionMultiplier = Number(portion);
  res.json({ success: true, portion: feederState.portionMultiplier });
});

app.post('/api/feeder/schedules', (req, res) => {
  const { time, label, pet, portion, repeatDays } = req.body || {};
  if (!time || !label) {
    return res.status(400).json({ error: "Time and label are required" });
  }
  const newSchedule: Schedule = {
    id: `sched-${Date.now()}`,
    time,
    label,
    pet: pet || "Munchkin Cat (Milo)",
    portion: Number(portion) || 1,
    enabled: true,
    repeatDays: repeatDays || ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
  };
  schedules.push(newSchedule);
  res.json({ success: true, schedule: newSchedule });
});

app.patch('/api/feeder/schedules/:id', (req, res) => {
  const { id } = req.params;
  const sched = schedules.find(s => s.id === id);
  if (!sched) {
    return res.status(404).json({ error: "Schedule not found" });
  }
  if (typeof req.body.enabled === 'boolean') {
    sched.enabled = req.body.enabled;
  }
  res.json({ success: true, schedule: sched });
});

app.delete('/api/feeder/schedules/:id', (req, res) => {
  const { id } = req.params;
  schedules = schedules.filter(s => s.id !== id);
  res.json({ success: true });
});

app.post('/api/feeder/config', (req, res) => {
  if (req.body.blynkToken) blynkToken = req.body.blynkToken;
  if (req.body.localFeederIp) localFeederIp = req.body.localFeederIp;
  res.json({ success: true, blynkToken, localFeederIp });
});

// Vite & Static Server Setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Pet Feeder App running at http://0.0.0.0:${PORT}`);
    console.log(`Blynk Auth Token Active: ${blynkToken}`);
  });

  // Background cron loop to execute active web app schedules via Blynk Cloud
  let executedSchedulesSet = new Set<string>(); // Tracks `${sched.id}-${currentMin}` to prevent double firing

  setInterval(async () => {
    try {
      const now = new Date();
      
      // Calculate 24-hour time HH:MM and Day for client
      let currentMin = "";
      let currentDay = "";

      try {
        // Method A: Intl DateTimeFormat
        const timeParts = new Intl.DateTimeFormat("en-GB", {
          timeZone: clientTimezone,
          hour: "2-digit",
          minute: "2-digit",
          hour12: false
        }).formatToParts(now);

        let h = timeParts.find(p => p.type === 'hour')?.value || "00";
        let m = timeParts.find(p => p.type === 'minute')?.value || "00";
        if (h === "24") h = "00";
        currentMin = `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;

        currentDay = new Intl.DateTimeFormat("en-US", {
          timeZone: clientTimezone,
          weekday: "short"
        }).format(now);
      } catch (e) {
        // Method B: Fallback Offset Math
        const localMs = now.getTime() - (clientTzOffsetMinutes * 60000);
        const localDate = new Date(localMs);
        const h = String(localDate.getUTCHours()).padStart(2, '0');
        const m = String(localDate.getUTCMinutes()).padStart(2, '0');
        currentMin = `${h}:${m}`;
        const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        currentDay = days[localDate.getUTCDay()];
      }

      // Check active schedules
      const activeSchedules = schedules.filter(s => s.enabled);
      
      for (const sched of activeSchedules) {
        const execKey = `${sched.id}-${currentMin}`;
        if (sched.time === currentMin && sched.repeatDays.includes(currentDay) && !executedSchedulesSet.has(execKey)) {
          executedSchedulesSet.add(execKey);
          console.log(`[SCHEDULE CRON MATCH] Time: ${currentMin} (${currentDay}) | Executing '${sched.label}' for ${sched.pet} (Portion ${sched.portion}x)`);
          
          triggerDispense("Scheduled Timer", sched.portion, sched.pet).then(res => {
            console.log(`[SCHEDULE CRON COMPLETED] '${sched.label}':`, res);
          }).catch(err => {
            console.error(`[SCHEDULE CRON FAIL] '${sched.label}':`, err);
          });
        }
      }

      // Clean up old keys from executedSchedulesSet to avoid memory growth
      if (executedSchedulesSet.size > 50) {
        executedSchedulesSet.clear();
      }
    } catch (err) {
      console.error(`[SCHEDULE CRON ERROR]`, err);
    }
  }, 3000);
}

startServer();
