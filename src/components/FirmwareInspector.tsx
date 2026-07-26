import React, { useState } from 'react';
import { Copy, Check, Terminal, Cpu, ShieldCheck, Zap, Wifi } from 'lucide-react';

const FIRMWARE_CODE = `/*
  ===================================================================
   SMART PET FEEDER - COMBINED FIRMWARE (Blynk Cloud + Web Server)
  ===================================================================
   Generated for: Quickstart Template (TMPL3uGAlqKca)
   Hardware: ESP8266 NodeMCU
   Servo Pin: D4 | Button Pin: D3
   Target WiFi SSID: "Airtel_Aiman"
  ===================================================================
*/

#define BLYNK_TEMPLATE_ID           "TMPL3uGAlqKca"
#define BLYNK_TEMPLATE_NAME         "Quickstart Template"
#define BLYNK_AUTH_TOKEN            "kqsnn-1ngA3xgGm7rlA4Xn4QKny4fo7T"
#define BLYNK_PRINT Serial

#include <ESP8266WiFi.h>
#include <BlynkSimpleEsp8266.h>
#include <Servo.h>

// WiFi Credentials
char ssid[] = "Airtel_Aiman";
char pass[] = "Aiman@1245";

// Pins
const int SERVO_PIN  = D4;
const int BUTTON_PIN = D3;

// Servo Angles & Timing
const int GATE_CLOSED_ANGLE = 0;
const int GATE_OPEN_ANGLE   = 180;
const unsigned long DEFAULT_FEED_DURATION = 1500; // ms

Servo feederServo;
WiFiServer server(80);
BlynkTimer timer;

// Non-blocking dispensing state variables
bool isDispensing = false;
unsigned long dispenseStartTime = 0;
unsigned long currentFeedDuration = DEFAULT_FEED_DURATION;
int totalFeedCount = 0;
int selectedPortion = 1;

// Helper to translate ESP8266 WiFi status code into readable string
String getWiFiStatusString(wl_status_t status) {
  switch (status) {
    case WL_CONNECTED:        return "CONNECTED";
    case WL_NO_SSID_AVAIL:    return "NO_SSID_AVAILABLE (Hotspot not found / 5GHz band?)";
    case WL_CONNECT_FAILED:   return "CONNECT_FAILED (Wrong password / Auth failed)";
    case WL_WRONG_PASSWORD:   return "WRONG_PASSWORD";
    case WL_DISCONNECTED:     return "DISCONNECTED";
    case WL_IDLE_STATUS:      return "IDLE_STATUS";
    default:                  return "UNKNOWN_ERROR (" + String((int)status) + ")";
  }
}

//-------------------------------------------------
// DISPENSE FOOD (Non-Blocking Engine + Brownout Protection)
//-------------------------------------------------
void startDispense(unsigned long durationMs = DEFAULT_FEED_DURATION) {
  if (isDispensing) return; // Prevent double trigger
  
  isDispensing = true;
  dispenseStartTime = millis();
  currentFeedDuration = durationMs;
  totalFeedCount++;

  Serial.println();
  Serial.println("========== DISPENSING STARTED ==========");
  Serial.print("[SERVO] Opening Gate to ");
  Serial.print(GATE_OPEN_ANGLE);
  Serial.println(" deg...");

  feederServo.attach(SERVO_PIN);
  feederServo.write(GATE_OPEN_ANGLE);

  // Notify Blynk Cloud
  if (Blynk.connected()) {
    Blynk.virtualWrite(V4, 1); // Gate Active Status on V4 (1 = Open)
    String statusStr = "Dispensing " + String(durationMs / 1000.0, 1) + "s...";
    Blynk.virtualWrite(V3, statusStr);
  }
}

void checkDispenseProgress() {
  if (!isDispensing) return;

  if (millis() - dispenseStartTime >= currentFeedDuration) {
    // Time finished - Close Gate
    feederServo.write(GATE_CLOSED_ANGLE);
    delay(250);
    feederServo.detach(); // Detach to prevent servo hum and current draw
    isDispensing = false;

    Serial.println("[SERVO] Closing Gate & Detaching...");
    Serial.println("[DONE] Food Dispensed Successfully");
    Serial.println("========================================");

    // Update Blynk Virtual Pins
    if (Blynk.connected()) {
      Blynk.virtualWrite(V0, 0); // Reset Feed Button Pin in App
      Blynk.virtualWrite(V1, 0); // Reset Portion Pin to 0
      Blynk.virtualWrite(V4, 0); // Gate Closed Status on V4 (0 = Closed)
      Blynk.virtualWrite(V3, "Feeder Ready");
    }
  }
}

//-------------------------------------------------
// BLYNK VIRTUAL PIN HANDLERS
//-------------------------------------------------

// V1 Datastream = Portion Multiplier (1x = 1.5s, 2x = 3s, 3x = 4.5s)
BLYNK_WRITE(V1) {
  int portionMultiplier = param.asInt();
  if (portionMultiplier > 0 && !isDispensing) {
    selectedPortion = portionMultiplier;
    unsigned long duration = DEFAULT_FEED_DURATION * portionMultiplier;
    Serial.print("[BLYNK] Portion Multiplier V1 Received: ");
    Serial.print(portionMultiplier);
    Serial.print("x -> Calculated Gate Open Duration: ");
    Serial.print(duration);
    Serial.println(" ms");
    startDispense(duration);
  }
}

// V0 Datastream = Feed Pulse Button
BLYNK_WRITE(V0) {
  int val = param.asInt();
  if (val == 1 && !isDispensing) {
    int p = (selectedPortion > 0) ? selectedPortion : 1;
    unsigned long duration = DEFAULT_FEED_DURATION * p;
    Serial.print("[BLYNK] V0 Feed Command Received! Portion ");
    Serial.print(p);
    Serial.print("x -> Gate Open Duration: ");
    Serial.print(duration);
    Serial.println(" ms");
    startDispense(duration);
  }
}

BLYNK_CONNECTED() {
  Serial.println("[BLYNK] Successfully Connected to Blynk Cloud!");
  Blynk.virtualWrite(V3, "Online & Ready");
  Blynk.syncVirtual(V0);
}

void sendTelemetry() {
  if (Blynk.connected()) {
    Blynk.virtualWrite(V2, millis() / 1000); // Uptime in seconds
  }
}

//-------------------------------------------------
// SETUP
//-------------------------------------------------
void setup() {
  Serial.begin(115200);
  delay(1500); // Wait for Serial Monitor to initialize

  Serial.println();
  Serial.println("=========================================");
  Serial.println("   SMART PET FEEDER INITIALIZATION");
  Serial.println("=========================================");
  Serial.print("[HW] NodeMCU MAC Address: ");
  Serial.println(WiFi.macAddress());

  // Button Setup with Internal Pullup
  pinMode(BUTTON_PIN, INPUT_PULLUP);

  // Initial Servo Test & Detach (prevents power brownout)
  feederServo.attach(SERVO_PIN);
  feederServo.write(GATE_CLOSED_ANGLE);
  delay(300);
  feederServo.detach();

  // Configure clean WiFi Station Mode FIRST (Prevents AP channel locking bug on ESP8266!)
  WiFi.persistent(false);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.disconnect(true);
  delay(200);

  // Perform Wi-Fi Scan to verify if Hotspot SSID is visible
  Serial.println("[SCAN] Scanning for 2.4GHz Wi-Fi networks...");
  int n = WiFi.scanNetworks();
  bool foundTargetSSID = false;
  int targetChannel = 0;

  if (n == 0) {
    Serial.println("[SCAN] No Wi-Fi networks found! Check phone Hotspot toggle.");
  } else {
    Serial.print("[SCAN] Found ");
    Serial.print(n);
    Serial.println(" networks:");
    for (int i = 0; i < n; ++i) {
      Serial.print("  ");
      Serial.print(i + 1);
      Serial.print(": ");
      Serial.print(WiFi.SSID(i));
      Serial.print(" (");
      Serial.print(WiFi.RSSI(i));
      Serial.print(" dBm, Ch ");
      Serial.print(WiFi.channel(i));
      Serial.println(")");
      if (WiFi.SSID(i) == ssid) {
        foundTargetSSID = true;
        targetChannel = WiFi.channel(i);
      }
    }
  }

  // MUST delete scan RAM memory on ESP8266 before connecting!
  WiFi.scanDelete();
  delay(200);

  if (!foundTargetSSID) {
    Serial.print("[WARN] Target SSID '");
    Serial.print(ssid);
    Serial.println("' NOT listed in scan results above!");
  } else {
    Serial.print("[FOUND] '");
    Serial.print(ssid);
    Serial.print("' detected on Wi-Fi Channel ");
    Serial.println(targetChannel);
  }

  // Attempting WiFi Station connection
  Serial.print("[STA] Connecting to Hotspot: '");
  Serial.print(ssid);
  Serial.println("'...");

  WiFi.disconnect(true);
  delay(200);
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, pass);

  // Non-blocking loop waiting up to 15 seconds with status feedback
  int attempts = 0;
  wl_status_t lastStatus = WL_IDLE_STATUS;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    wl_status_t currStatus = WiFi.status();
    if (currStatus != lastStatus) {
      Serial.println();
      Serial.print("[STA Status Change] -> ");
      Serial.println(getWiFiStatusString(currStatus));
      lastStatus = currStatus;
    } else {
      Serial.print(".");
    }
    attempts++;
  }

  // Second attempt retry if first attempt hit WL_NO_SSID_AVAIL transient state
  if (WiFi.status() != WL_CONNECTED && foundTargetSSID) {
    Serial.println();
    Serial.println("[STA] Retrying connection to Hotspot...");
    WiFi.disconnect();
    delay(500);
    WiFi.begin(ssid, pass);
    attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 20) {
      delay(500);
      wl_status_t currStatus = WiFi.status();
      if (currStatus != lastStatus) {
        Serial.println();
        Serial.print("[STA Status Change] -> ");
        Serial.println(getWiFiStatusString(currStatus));
        lastStatus = currStatus;
      } else {
        Serial.print(".");
      }
      attempts++;
    }
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("=========================================");
    Serial.println("[STA] SUCCESS! Connected to Mobile Hotspot!");
    Serial.print("[STA] Assigned IP Address: ");
    Serial.println(WiFi.localIP());
    Serial.print("[STA] Signal Strength (RSSI): ");
    Serial.print(WiFi.RSSI());
    Serial.println(" dBm");
    Serial.println("=========================================");

    // Configure Blynk Cloud
    Serial.println("[BLYNK] Connecting to Blynk Cloud...");
    Blynk.config(BLYNK_AUTH_TOKEN);
    Blynk.connect(5000); // Wait up to 5s to establish cloud session
  } else {
    Serial.println("-----------------------------------------");
    Serial.print("[ERROR] WiFi Connection Failed! Status: ");
    Serial.println(getWiFiStatusString(WiFi.status()));
    Serial.println("-----------------------------------------");
    Serial.println("Activating SoftAP Fallback mode...");

    // Enable SoftAP fallback ONLY after WiFi STA attempt fails
    WiFi.mode(WIFI_AP_STA);
    WiFi.softAP("NodeMCU-PetFeeder", "12345678");
    Serial.print("[AP] Local Access Point Created: 'NodeMCU-PetFeeder' @ ");
    Serial.println(WiFi.softAPIP());
    Serial.println("Local Web Server fallback active at http://192.168.4.1/feed");
    Serial.println("-----------------------------------------");
  }

  // Local Web Server
  server.begin();
  Serial.println("[HTTP] Local Web Server active on port 80");

  // Telemetry Timer
  timer.setInterval(2000L, sendTelemetry);

  Serial.println("=========================================");
  Serial.println("   FEEDER ENGINE READY");
  Serial.println("=========================================");
}

//-------------------------------------------------
// MAIN LOOP
//-------------------------------------------------
void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    if (!Blynk.connected()) {
      Blynk.connect(1000);
    } else {
      Blynk.run();
    }
  }

  timer.run();

  // Non-blocking Servo Controller
  checkDispenseProgress();

  // Physical Push Button Handling (D3)
  if (digitalRead(BUTTON_PIN) == LOW && !isDispensing) {
    Serial.println("[BUTTON] Physical Pushbutton Pressed!");
    startDispense(DEFAULT_FEED_DURATION);
    delay(250); // Debounce
  }

  // Local HTTP Web Requests (/feed)
  WiFiClient client = server.available();
  if (client) {
    String request = client.readStringUntil((char)13);
    client.flush();

    if (request.indexOf("/feed") != -1) {
      Serial.println("[HTTP] Local /feed Command Received!");
      startDispense(DEFAULT_FEED_DURATION);
    }

    client.println("HTTP/1.1 200 OK");
    client.println("Content-Type: text/html");
    client.println("Access-Control-Allow-Origin: *");
    client.println("Connection: close");
    client.println();
    client.println("<!DOCTYPE html><html><head><title>Pet Feeder</title>");
    client.println("<meta name='viewport' content='width=device-width, initial-scale=1'>");
    client.println("<style>body{font-family:sans-serif;text-align:center;padding:2rem;background:#f8fafc;}a{background:#2563eb;color:white;padding:1rem 2rem;border-radius:12px;text-decoration:none;font-weight:bold;display:inline-block;margin-top:1rem;}</style></style>");
    client.println("</head><body><h1>🐶 SMART PET FEEDER 🐱</h1>");
    client.println("<p>Status: Food Dispensed!</p>");
    client.println("<a href='/feed'>FEED NOW AGAIN</a>");
    client.println("</body></html>");

    delay(10);
    client.stop();
  }
}
`;

export default function FirmwareInspector() {
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<'firmware' | 'wiring' | 'serial'>('firmware');
  const [serialLogs, setSerialLogs] = useState<string[]>([
    "=========================================",
    "   SMART PET FEEDER INITIALIZATION",
    "=========================================",
    "[HW] NodeMCU MAC Address: 84:0D:8E:2B:11:4A",
    "[SCAN] Scanning for 2.4GHz Wi-Fi networks...",
    "[SCAN] Found 4 networks:",
    "  1: Airtel_Aiman (-65 dBm, Ch 1)",
    "  2: Airtel_sath_5515 (-74 dBm, Ch 6)",
    "[FOUND] 'Airtel_Aiman' detected on Wi-Fi Channel 1",
    "[STA] Connecting to Hotspot: 'Airtel_Aiman'...",
    "................",
    "=========================================",
    "[STA] SUCCESS! Connected to Mobile Hotspot!",
    "[STA] Assigned IP Address: 192.168.1.105",
    "[STA] Signal Strength (RSSI): -58 dBm",
    "=========================================",
    "[BLYNK] Connecting to Blynk Cloud...",
    "[BLYNK] Successfully Connected to Blynk Cloud!",
    "[HTTP] Local Web Server active on port 80",
    "=========================================",
    "   FEEDER ENGINE READY",
    "========================================="
  ]);

  const handleCopy = () => {
    navigator.clipboard.writeText(FIRMWARE_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 text-white space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-orange-500/20 text-[#e8702a] rounded-2xl">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold font-playfair italic">ESP8266 Firmware Studio</h3>
            <p className="text-xs text-zinc-400">NodeMCU C++ Source Code & Wiring Schematic</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-zinc-900 border border-zinc-800 rounded-full p-1 text-xs">
            <button
              onClick={() => setTab('firmware')}
              className={`px-3 py-1.5 rounded-full transition-colors ${
                tab === 'firmware' ? 'bg-[#e8702a] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              C++ Source
            </button>
            <button
              onClick={() => setTab('wiring')}
              className={`px-3 py-1.5 rounded-full transition-colors ${
                tab === 'wiring' ? 'bg-[#e8702a] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Pinout
            </button>
            <button
              onClick={() => setTab('serial')}
              className={`px-3 py-1.5 rounded-full transition-colors ${
                tab === 'serial' ? 'bg-[#e8702a] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Serial Output
            </button>
          </div>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Code'}
          </button>
        </div>
      </div>

      {tab === 'firmware' && (
        <div className="relative">
          <pre className="bg-zinc-900 border border-zinc-800/90 rounded-2xl p-4 text-xs font-mono text-zinc-300 overflow-x-auto max-h-[500px] leading-relaxed">
            <code>{FIRMWARE_CODE}</code>
          </pre>
        </div>
      )}

      {tab === 'wiring' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800 space-y-2">
            <div className="flex items-center gap-2 text-[#e8702a] font-semibold text-sm">
              <Zap className="w-4 h-4" /> Servo Gate Motor
            </div>
            <p className="text-xs text-zinc-400">
              Pin <span className="text-white font-mono bg-zinc-800 px-1.5 py-0.5 rounded">D4 (GPIO 2)</span> connects to Servo Signal (Yellow/Orange). Powered by 5V VIN with brownout protection detach.
            </p>
          </div>

          <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800 space-y-2">
            <div className="flex items-center gap-2 text-blue-400 font-semibold text-sm">
              <ShieldCheck className="w-4 h-4" /> Manual Feed Button
            </div>
            <p className="text-xs text-zinc-400">
              Pin <span className="text-white font-mono bg-zinc-800 px-1.5 py-0.5 rounded">D3 (GPIO 0)</span> with internal <span className="font-mono">INPUT_PULLUP</span>. Pressing triggers instant manual dispense.
            </p>
          </div>

          <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
              <Wifi className="w-4 h-4" /> Network Dual Mode
            </div>
            <p className="text-xs text-zinc-400">
              Station SSID: <span className="text-white font-mono">"Airtel_Aiman"</span>. If WiFi fails, activates SoftAP fallback <span className="text-white font-mono font-bold">NodeMCU-PetFeeder</span> at <span className="text-white font-mono">192.168.4.1/feed</span>.
            </p>
          </div>
        </div>
      )}

      {tab === 'serial' && (
        <div className="bg-black border border-zinc-800 rounded-2xl p-4 font-mono text-xs text-green-400 space-y-1 max-h-[400px] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-3 text-zinc-500">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-green-400" />
              <span>ESP8266 Serial Monitor @ 115200 Baud</span>
            </div>
            <span className="text-emerald-500 text-[10px] bg-emerald-500/10 px-2 py-0.5 rounded-full">ACTIVE</span>
          </div>
          {serialLogs.map((line, i) => (
            <div key={i} className="leading-snug">
              {line}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
