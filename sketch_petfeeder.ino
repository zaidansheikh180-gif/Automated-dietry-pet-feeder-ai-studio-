/*
  ===================================================================
   NUTRIPAWS SMART PET FEEDER - ESP8266 FIRMWARE SOURCE CODE
  ===================================================================
   Hardware: ESP8266 NodeMCU V3 / ESP-12E
   Servo Pin: D4 (GPIO2)
   Button Pin: D3 (GPIO0)
  ===================================================================
*/

#define BLYNK_TEMPLATE_ID           "TMPL3uGAlqKca"
#define BLYNK_TEMPLATE_NAME         "Quickstart Template"
#define BLYNK_AUTH_TOKEN            "kqsnn-1ngA3xgGm7rlA4Xn4QKny4fo7T"
#define BLYNK_PRINT Serial

#include <ESP8266WiFi.h>
#include <BlynkSimpleEsp8266.h>
#include <Servo.h>

// Wi-Fi Network Credentials (Change to match your Wi-Fi / Hotspot)
char ssid[] = "Airtel_Aiman";
char pass[] = "Aiman@1245";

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

  String request = client.readStringUntil('\r');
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
