# 🚀 Quick Start Guide

## Prerequisites

- Node.js 16+ installed
- npm or yarn
- Firebase account (free tier works)
- Your phone for GPS simulation (optional)

---

## Step 1: Firebase Project Setup

### 1.1 Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Add project"
3. Enter project name: `drug-transport-kit`
4. Accept terms and create

### 1.2 Get Your Credentials
1. Project Settings (gear icon) → General
2. Scroll to "Your apps" section
3. Click code icon `<>`
4. Copy the configuration object

### 1.3 Create .env.local
Create file in project root:
```bash
cp .env.example .env.local
```

Paste your Firebase config values.

---

## Step 2: Firestore Setup

### 2.1 Enable Firestore Database
1. Firebase Console → Firestore Database
2. Click "Create Database"
3. Choose region (India: asia-south1)
4. Start in **Production Mode**

### 2.2 Deploy Security Rules
1. Firebase Console → Firestore → Rules tab
2. Copy content from [firestore.rules](firestore.rules)
3. Paste and click "Publish"

---

## Step 3: Installation & First Run

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:5173
```

---

## Step 4: Initialize Demo Data

### Option A: Quick Demo (Test Mode)
```bash
# In .env.local, set:
VITE_USE_DEMO=true
```
This uses built-in simulation data without Firebase.

### Option B: With Real Firebase
1. Open browser console in your running app
2. Paste and run:
```javascript
import { initializeDemoUsers, initializeSampleKit } from './utils/demoDataInitializer.js'
await initializeDemoUsers()
await initializeSampleKit('default')
```

Or click the initialization button (if provided in UI).

---

## Step 5: Login & Test

### Demo Credentials:
- **Driver Account**
  - Email: `driver@example.com`
  - Password: `password`

- **Supervisor Account**
  - Email: `supervisor@example.com`
  - Password: `password`

---

## Testing Features

### For Drivers:
1. ✅ Login with driver credentials
2. ✅ See "🚗 Driver Portal"
3. ✅ Update GPS location (manual or use device GPS)
4. ✅ View real-time temperature/humidity
5. ✅ Send message to supervisor

### For Supervisors:
1. ✅ Login with supervisor credentials
2. ✅ See "📊 Supervisor Dashboard"
3. ✅ Create new delivery task (fill form)
4. ✅ See assigned drivers
5. ✅ Receive driver messages

---

## Troubleshooting

### Firebase Connection Error
```
Error: "Firebase not configured"
```
✅ **Solution:**
- Check .env.local has all values
- Restart `npm run dev`
- Verify credentials in Firebase Console

### "Demo — set VITE_USE_DEMO=false + ESP → Firebase"
✅ **Solution:**
- Either set `VITE_USE_DEMO=true` for demo mode
- Or initialize Firebase (see Step 4)

### Geolocation Permission Denied
✅ **Solution:**
- Browser → Settings → Permissions → Location → Allow sempre
- Or use manual GPS input instead

### Readings Not Showing
✅ **Solution:**
- Make sure demo data initialized
- Check browser console for errors
- Verify Firestore rules deployed

---

## Arduino/ESP32 Setup (Optional)

### Hardware Needed:
- ESP32 / Arduino with WiFi
- DHT22 (temperature/humidity sensor)
- MPU6050 (accelerometer)
- Battery monitoring via GPIO
- Door switch (magnetic)
- GPS module (optional - we simulate via phone)

### Arduino Code Template:
```cpp
#include <WiFi.h>
#include <Firebase.h>

void setup() {
  WiFi.begin("SSID", "PASSWORD");
  Firebase.begin("PROJECT_ID", "API_KEY");
}

void loop() {
  float temp = readTemp();
  float humidity = readHumidity();
  
  JsonObject data;
  data["temperatureC"] = temp;
  data["humidityPct"] = humidity;
  data["voltageV"] = readBattery();
  
  Firebase.updateNode(fbdo, "/kits/default/", data);
  delay(2000);
}
```

See [IMPLEMENTATION.md](IMPLEMENTATION.md#arduinoesp32-integration) for details.

---

## Building for Production

```bash
# Build optimized bundle
npm run build

# Preview production build
npm run preview

# Deploy (example with Firebase Hosting)
firebase deploy --only hosting
```

---

## Project Structure

```
src/
├── components/          # React components
│   ├── LoginPage.tsx   # Authentication UI
│   ├── TaskAssignmentPanel.tsx
│   ├── GpsSimulationPanel.tsx
│   └── ChatDock.tsx    # Messaging
├── context/             # React Context
│   └── AuthContext.tsx  # Auth state management
├── hooks/               # Custom React hooks
│   ├── useDashboardData.ts
│   ├── useTaskManagement.ts
│   └── useReportGeneration.ts
├── lib/                 # External integrations
│   └── firebase.ts      # Firebase config
├── types/               # TypeScript types
│   └── models.ts        # Data models
├── utils/               # Utility functions
│   ├── demoDataInitializer.ts
│   ├── firestoreKit.ts
│   └── compliancePdf.ts
└── App.tsx              # Main component with routing
```

---

## Key Features Map

| Feature | Component | File |
|---------|-----------|------|
| Login | LoginPage | `components/LoginPage.tsx` |
| Role Routing | App | `App.tsx` |
| Task Assign | TaskAssignmentPanel | `components/TaskAssignmentPanel.tsx` |
| GPS Simulation | GpsSimulationPanel | `components/GpsSimulationPanel.tsx` |
| Chat | ChatDock | `components/ChatDock.tsx` |
| Real-time Data | useDashboardData | `hooks/useDashboardData.ts` |
| Reports | useReportGeneration | `hooks/useReportGeneration.ts` |

---

## Next Steps

1. **Setup Arduino:** Upload code to ESP32
2. **Configure WiFi:** Connect device to internet
3. **Test Flow:** Driver delivers, supervisor monitors
4. **Add More Kits:** Scale to multi-unit tracking
5. **Custom Branding:** Update logo/colors in CSS
6. **Deploy:** Host on Firebase Hosting or your server

---

## Support

- 📚 [Firebase Docs](https://firebase.google.com/docs)
- 🔧 [Arduino IDE](https://www.arduino.cc/en/software)
- 💬 For issues, check browser console (`F12`)

---

**You're ready! Good luck with your project! 🎉**
