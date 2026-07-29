# NutriPaws — Automated Dietary Pet Feeder

[![NutriPaws Smart Feeder](https://img.shields.io/badge/NutriPaws-Smart_Pet_Feeder-10B981?style=for-the-badge&logo=pet-feeder)](https://automated-dietry-pet-feeder-155854923286.asia-southeast1.run.app)
[![Live Website](https://img.shields.io/badge/Live_App-automated--dietry--pet--feeder.asia--southeast1.run.app-00FF87?style=for-the-badge&logo=google-chrome)](https://automated-dietry-pet-feeder-155854923286.asia-southeast1.run.app)

> **NutriPaws** is an end-to-end IoT smart pet feeding ecosystem engineered for precise dietary care, remote meal scheduling, real-time portion control, and effortless pet wellness.

🌐 **Official Live Application**: [https://automated-dietry-pet-feeder-155854923286.asia-southeast1.run.app](https://automated-dietry-pet-feeder-155854923286.asia-southeast1.run.app)

---

## 🌟 Key Highlights

- 🐾 **Automated Dietary Feeder**: Calibrated portion control (1x, 2x, or 3x multipliers) driven by high-precision servo gate mechanisms.
- 📱 **IoT Cloud Control**: Powered by **Blynk Cloud REST APIs** & ESP8266 NodeMCU Wi-Fi microcontrollers for low-latency remote meal delivery.
- ⏰ **Smart Schedule Manager**: Program recurring daily feeding timers (breakfast, lunch, dinner) calibrated to your timezone.
- 📊 **Real-Time Audit Trail**: Detailed telemetry logs tracking every feed event, trigger origin (Manual vs. Timer), portion size, and status.
- ✨ **3D Glassmorphic Interface**: Modern dark emerald design featuring interactive scroll-revealing text, custom Quinox typography, and responsive controls.

---

## 📖 Deep-Dive Structure

### 1. What Is NutriPaws?
NutriPaws bridges physical hardware dispensers with real-time cloud connectivity. Whether you are at work, traveling, or running errands, NutriPaws ensures your furry family members receive balanced, on-time meals.

### 2. How It Helps Pet Parents & Pets
- ⚖️ **Obesity Prevention**: Exact portion multipliers eliminate overfeeding.
- 🕊️ **Peace of Mind**: Dispense meals from anywhere or rely on cloud schedules.
- 🌅 **Sleep Peacefully**: Ends 5:00 AM wake-up calls from hungry pets.
- 📋 **Dietary Audit Logs**: Full feeding history for veterinary health visits.

### 3. How It Was Made
- **Hardware Architecture**: NodeMCU ESP8266, SG90 / MG996R Servo Motors, Ultrasonic Hopper Level Sensors.
- **NodeMCU Firmware Files**:
  - Primary Sketch: `sketch_petfeeder.ino` (Root directory)
  - Arduino Default Sketch: `sketch_jun17a/sketch_jun17a.ino`
  - Web App Firmware Studio: React component at `src/components/FirmwareInspector.tsx`
- **IoT & Cloud Middleware**: Blynk IoT Cloud Virtual Pin datastreams (`V0` trigger, `V1` multiplier, `V2` sensor).
- **Web Frontend & Backend**: Built with React 18, TypeScript, Tailwind CSS, Vite, and Node.js / Express proxy server.

---

## 🚀 Quick Start & Local Setup

### Prerequisites
- Node.js (v18 or higher)
- npm / bun

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/your-username/automated-dietary-pet-feeder.git
cd automated-dietary-pet-feeder
npm install
```

### 2. Configure Environment Variables
Create a `.env` or `.env.local` file with your Blynk Cloud credentials if interacting with physical hardware:
```env
BLYNK_AUTH_TOKEN=your_blynk_auth_token
BLYNK_SERVER_URL=https://blynk.cloud/external/api
```

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔗 Official Website
Experience the live interactive control panel at:
👉 **[https://automated-dietry-pet-feeder-155854923286.asia-southeast1.run.app](https://automated-dietry-pet-feeder-155854923286.asia-southeast1.run.app)**
