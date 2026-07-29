import React, { useState } from 'react';
import { Copy, Check, Terminal, Cpu, ShieldCheck, Zap, Wifi, Key, Settings, Download } from 'lucide-react';

export default function FirmwareInspector() {
  const [tab, setTab] = useState<'firmware' | 'wiring' | 'serial'>('firmware');
  const [copied, setCopied] = useState(false);

  // Dynamic Wi-Fi and Blynk configuration state
  const [wifiSSID, setWifiSSID] = useState('Airtel_Aiman');
  const [wifiPass, setWifiPass] = useState('Aiman@1245');
  const [templateId, setTemplateId] = useState('TMPL3uGAlqKca');
  const [authToken, setAuthToken] = useState('kqsnn-1ngA3xgGm7rlA4Xn4QKny4fo7T');

  const serialLogs = [
    "=========================================",
    "   SMART PET FEEDER INITIALIZATION",
    "=========================================",
    "[HW] NodeMCU MAC Address: 84:0D:8E:2B:11:4A",
    "[SCAN] Scanning for 2.4GHz Wi-Fi networks...",
    `[SCAN] Found target network: "${wifiSSID}"`,
    `[STA] Connecting to SSID: "${wifiSSID}"...`,
    "................",
    "=========================================",
    "[STA] SUCCESS! Connected to Mobile Hotspot/Wi-Fi!",
    "[STA] Assigned IP Address: 192.168.1.105",
    "[STA] Signal Strength (RSSI): -58 dBm",
    "=========================================",
    "[BLYNK] Connecting to Blynk Cloud...",
    "[BLYNK] Successfully Connected to Blynk Cloud!",
    "[HTTP] Local Web Server active on port 80",
    "=========================================",
    "   FEEDER ENGINE READY",
    "========================================="
  ];

  const firmwareCode = `/*
  ===================================================================
   NUTRIPAWS SMART PET FEEDER - ESP8266 FIRMWARE SOURCE CODE
  ===================================================================
   Hardware: ESP8266 NodeMCU V3 / ESP-12E
   Servo Pin: D4 (GPIO2)
   Button Pin: D3 (GPIO0)
   Target Wi-Fi SSID: "${wifiSSID}"
  ===================================================================
*/

#define BLYNK_TEMPLATE_ID           "${templateId}"
#define BLYNK_TEMPLATE_NAME         "Quickstart Template"
#define BLYNK_AUTH_TOKEN            "${authToken}"
#define BLYNK_PRINT Serial

#include <ESP8266WiFi.h>
#include <BlynkSimpleEsp8266.h>
#include <Servo.h>

// Wi-Fi Network Credentials (Change anytime here or via UI)
char ssid[] = "${wifiSSID}";
char pass[] = "${wifiPass}";

// Pins
const int SERVO_PIN  = D4;
const int BUTTON_PIN = D3;

// Servo Angles & Timing
const int GATE_CLOSED_ANGLE = 0;
const int GATE_OPEN_ANGLE   = 180;
const unsigned long DEFAULT_FEED_DURATION = 1500; // ms per portion

Servo feederServo;
WiFiServer server(80);
BlynkTimer timer;

// Non-blocking dispensing state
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

    if (Blynk.connected()) {
      Blynk.virtualWrite(V4, 0); // Gate Inactive Status (0 = Closed)
      Blynk.virtualWrite(V3, "Standby Ready");
      Blynk.virtualWrite(V2, totalFeedCount); // Update Total Feed Count
    }
  }
}

//-------------------------------------------------
// BLYNK VIRTUAL PIN HANDLERS
//-------------------------------------------------
BLYNK_WRITE(V0) {
  int value = param.asInt();
  if (value == 1) {
    Serial.println("[BLYNK] V0 Button Pressed -> Triggering Dispense");
    int p = (selectedPortion > 0) ? selectedPortion : 1;
    startDispense(DEFAULT_FEED_DURATION * p);
  }
}

BLYNK_WRITE(V1) {
  int portionMultiplier = param.asInt();
  if (portionMultiplier >= 1 && portionMultiplier <= 5) {
    selectedPortion = portionMultiplier;
    Serial.print("[BLYNK] Portion Slider (V1) updated to: ");
    Serial.print(portionMultiplier);
    Serial.println(" Portion(s)");
  }
}

//-------------------------------------------------
// LOCAL EMBEDDED WEB SERVER HANDLER
//-------------------------------------------------
void handleWebClients() {
  WiFiClient client = server.available();
  if (!client) return;

  String request = client.readStringUntil('\\r');
  client.flush();

  Serial.print("[HTTP] Request Received: ");
  Serial.println(request);

  if (request.indexOf("/feed") != -1) {
    startDispense(DEFAULT_FEED_DURATION);
  }

  // HTTP JSON Response
  client.println("HTTP/1.1 200 OK");
  client.println("Content-Type: application/json");
  client.println("Access-Control-Allow-Origin: *");
  client.println("Connection: close");
  client.println();
  client.print("{\"status\":\"ok\",\"isDispensing\":");
  client.print(isDispensing ? "true" : "false");
  client.print(",\"totalFeedCount\":");
  client.print(totalFeedCount);
  client.print(",\"uptimeSeconds\":");
  client.print(millis() / 1000);
  client.print(",\"rssi\":");
  client.print(WiFi.RSSI());
  client.print("}");

  delay(1);
}

//-------------------------------------------------
// SETUP & INITIALIZATION
//-------------------------------------------------
void setup() {
  Serial.begin(115200);
  delay(500);

  Serial.println();
  Serial.println("=========================================");
  Serial.println("  NUTRIPAWS SMART PET FEEDER INITIALIZING  ");
  Serial.println("=========================================");

  // Setup Pins
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  
  // Attach and close servo initially
  feederServo.attach(SERVO_PIN);
  feederServo.write(GATE_CLOSED_ANGLE);
  delay(300);
  feederServo.detach();

  // Connect to WiFi
  Serial.print("[WIFI] Connecting to SSID: ");
  Serial.println(ssid);

  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, pass);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println();
    Serial.println("[WIFI] Connected Successfully!");
    Serial.print("[WIFI] IP Address: ");
    Serial.println(WiFi.localIP());

    // Connect to Blynk Cloud
    Blynk.config(BLYNK_AUTH_TOKEN);
    Blynk.connect();
  } else {
    Serial.println();
    Serial.println("[WIFI] STA Connection Failed!");
    Serial.print("[WIFI] Status Error Code: ");
    Serial.println(getWiFiStatusString(WiFi.status()));
    
    // Fallback to Access Point Mode for offline control
    Serial.println("[WIFI] Starting Fallback AP Mode (NodeMCU-PetFeeder)...");
    WiFi.mode(WIFI_AP);
    WiFi.softAP("NodeMCU-PetFeeder", "12345678");
    Serial.print("[WIFI] AP IP: ");
    Serial.println(WiFi.softAPIP());
  }

  // Start HTTP Server
  server.begin();
  Serial.println("[HTTP] Web Server Started on Port 80");
}

//-------------------------------------------------
// MAIN LOOP
//-------------------------------------------------
void loop() {
  // Check dispensing timer non-blockingly
  checkDispenseProgress();

  // Run Blynk
  if (WiFi.status() == WL_CONNECTED) {
    if (Blynk.connected()) {
      Blynk.run();
    } else {
      Blynk.connect(2000); // Retry reconnecting
    }
  }

  // Check hardware manual push button
  if (digitalRead(BUTTON_PIN) == LOW) {
    delay(50); // Debounce
    if (digitalRead(BUTTON_PIN) == LOW && !isDispensing) {
      Serial.println("[BUTTON] Hardware Button Pressed -> Triggering Manual Feed");
      startDispense(DEFAULT_FEED_DURATION);
      while (digitalRead(BUTTON_PIN) == LOW) delay(10); // Wait for release
    }
  }

  // Handle HTTP client requests
  handleWebClients();
}
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(firmwareCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadIno = () => {
    const blob = new Blob([firmwareCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sketch_petfeeder.ino';
    a.click();
    URL.revokeObjectURL(url);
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
            <p className="text-xs text-zinc-400">Customizable NodeMCU C++ Firmware & Wi-Fi Credentials Generator</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-zinc-900 border border-zinc-800 rounded-full p-1 text-xs">
            <button
              onClick={() => setTab('firmware')}
              className={`px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
                tab === 'firmware' ? 'bg-[#e8702a] text-white font-bold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              C++ Source
            </button>
            <button
              onClick={() => setTab('wiring')}
              className={`px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
                tab === 'wiring' ? 'bg-[#e8702a] text-white font-bold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Pinout
            </button>
            <button
              onClick={() => setTab('serial')}
              className={`px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
                tab === 'serial' ? 'bg-[#e8702a] text-white font-bold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Serial Output
            </button>
          </div>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Code'}
          </button>

          <button
            onClick={handleDownloadIno}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#e8702a] hover:bg-orange-600 text-xs font-bold text-white transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            .INO File
          </button>
        </div>
      </div>

      {/* Interactive Wi-Fi & Credentials Customizer Box */}
      <div className="bg-gradient-to-r from-zinc-900 via-zinc-900 to-zinc-950 p-4 md:p-5 rounded-2xl border border-zinc-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#e8702a] font-bold text-xs uppercase tracking-wider">
            <Wifi className="w-4 h-4" /> Change Wi-Fi & Blynk Credentials Anytime
          </div>
          <span className="text-[11px] text-zinc-400 bg-zinc-950 px-2.5 py-0.5 rounded-full border border-zinc-800">
            Updates firmware code live below
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-1">
          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1 flex items-center gap-1">
              <Wifi className="w-3 h-3 text-emerald-400" /> Wi-Fi Name (SSID)
            </label>
            <input
              type="text"
              value={wifiSSID}
              onChange={(e) => setWifiSSID(e.target.value)}
              placeholder="Your Wi-Fi SSID"
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-white focus:outline-none focus:border-[#e8702a]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1 flex items-center gap-1">
              <Key className="w-3 h-3 text-amber-400" /> Wi-Fi Password
            </label>
            <input
              type="text"
              value={wifiPass}
              onChange={(e) => setWifiPass(e.target.value)}
              placeholder="Your Wi-Fi Password"
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-white focus:outline-none focus:border-[#e8702a]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1 flex items-center gap-1">
              <Settings className="w-3 h-3 text-blue-400" /> Blynk Template ID
            </label>
            <input
              type="text"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              placeholder="TMPLxxxxxx"
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-white focus:outline-none focus:border-[#e8702a]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-purple-400" /> Blynk Auth Token
            </label>
            <input
              type="text"
              value={authToken}
              onChange={(e) => setAuthToken(e.target.value)}
              placeholder="Auth Token"
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-white focus:outline-none focus:border-[#e8702a]"
            />
          </div>
        </div>
      </div>

      {tab === 'firmware' && (
        <div className="relative">
          <pre className="bg-zinc-900 border border-zinc-800/90 rounded-2xl p-4 text-xs font-mono text-zinc-300 overflow-x-auto max-h-[500px] leading-relaxed">
            <code>{firmwareCode}</code>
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
              Station SSID: <span className="text-white font-mono font-bold">"{wifiSSID}"</span>. If WiFi fails, activates SoftAP fallback <span className="text-white font-mono font-bold">NodeMCU-PetFeeder</span> at <span className="text-white font-mono">192.168.4.1/feed</span>.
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
