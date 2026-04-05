# Cold Chain Drug Transport Kit - Implementation Guide

## 🎯 Features Implemented

### 1. **Real-Time Sensor Data from ESP32**
The system efficiently receives and displays live sensor data from Arduino/ESP32 devices via Firebase Realtime Database:

- **Temperature, Humidity, Pressure** monitoring
- **MPU-6050 Accelerometer/Gyroscope** for shock detection
- **Battery Voltage** monitoring
- **GPS Coordinates** (optional with simulation)
- **Door Lock Status** for tamper detection

**Data Flow:**
```
Arduino/ESP32 → MQTT/Firebase → Firestore → React Dashboard
```

**Files:**
- [src/hooks/useDashboardData.ts](src/hooks/useDashboardData.ts) - Real-time subscription
- [src/utils/firestoreKit.ts](src/utils/firestoreKit.ts) - Data mapping and listeners

### 2. **Role-Based Login System**
Two distinct user roles with separate interfaces:

#### 👮 **Supervisor Role**
- Dashboard for task assignment
- Real-time fleet monitoring
- Chat with drivers
- Access to all vehicle data
- Report generation and analysis

#### 🚗 **Driver Role**
- Shipment status tracking
- GPS simulation (phone-based geolocation)
- Real-time sensor monitoring
- Two-way chat with supervisor
- Delivery confirmation

**Authentication:**
- Firebase Authentication support
- LocalStorage-based session persistence
- Role-based access control (RBAC)

**Files:**
- [src/context/AuthContext.tsx](src/context/AuthContext.tsx) - Auth provider
- [src/components/LoginPage.tsx](src/components/LoginPage.tsx) - Login interface
- [src/App.tsx](src/App.tsx) - Role-based routing

### 3. **GPS Simulation & Location Tracking**
For cases where physical GPS sensors aren't available:

**Driver Features:**
- Manual coordinate entry
- Browser geolocation API integration
- Real-time location updates to Firebase
- Speed and heading tracking
- Tracking history preservation

**Supervisor Features:**
- View current vehicle location
- Historical location tracking
- Route visualization on map
- Geofence alerts (40-200m radius configurable)

**Files:**
- [src/components/GpsSimulationPanel.tsx](src/components/GpsSimulationPanel.tsx) - Driver GPS interface
- [src/components/LiveMap.tsx](src/components/LiveMap.tsx) - Supervisor map view

### 4. **Task Assignment System**
Supervisors can assign delivery tasks with full specifications:

**Task Fields:**
- Shipment ID and type
- Origin and destination coordinates
- Environmental constraints (temp/humidity ranges)
- Priority levels (low/medium/high/critical)
- Driver assignment with auto-generated ID
- Notes and special instructions

**Workflow:**
1. Supervisor fills task form
2. System generates unique task ID
3. Task linked to driver and kit
4. Real-time status updates
5. Completion tracking

**Files:**
- [src/components/TaskAssignmentPanel.tsx](src/components/TaskAssignmentPanel.tsx) - Task form
- [src/hooks/useTaskManagement.ts](src/hooks/useTaskManagement.ts) - Task operations

### 5. **Driver-Supervisor Communication**
Real-time chat for alerts and coordination:

**Features:**
- Role-specific messaging
- Alert notifications for anomalies
- Message history
- Read/unread status tracking
-Automatic alerts for:
  - Temperature breaches
  - Humidity excursions
  - Shock events
  - Tamper detection
  - Unplanned stops
  - Low battery

**Files:**
- [src/components/ChatDock.tsx](src/components/ChatDock.tsx) - Chat interface
- [src/types/models.ts](src/types/models.ts#L56-L65) - ChatMessage type

### 6. **Data Recording & Storage**
Comprehensive data logging for analysis:

**Stored Data:**
- Sensor readings (temperature, humidity, voltage, shock)
- GPS coordinates with timestamps
- All alerts and events
- Chat messages
- Task lifecycle events
- Environmental anomalies

**Structure:**
```
Firestore/
├── kits/{kitId}/
│   ├── telemetry (current)
│   ├── readings[] (time series)
│   ├── alerts[] (events)
│   ├── messages[] (chat history)
├── tasks/
│   ├── task documents with full metadata
├── users/
│   ├── driver & supervisor profiles
├── reports/
│   ├── generated analysis reports
```

**Files:**
- [src/types/models.ts](src/types/models.ts) - All data models
- [src/utils/firestoreKit.ts](src/utils/firestoreKit.ts) - Data persistence

### 7. **Report Generation & Compliance**
Automated analysis and PDF generation:

**Report Contents:**
- Journey summary (duration, distance)
- Temperature/humidity breach count & timing
- Shock events with location
- Tamper alert tracking
- Compliance recommendations
- Irregularities highlighted
- Alert history with severity

**Features:**
- Automated anomaly detection
- PDF export with company branding
- Historical report access
- Per-shipment analysis
- Driver performance metrics

**Files:**
- [src/hooks/useReportGeneration.ts](src/hooks/useReportGeneration.ts) - Report logic
- [src/utils/compliancePdf.ts](src/utils/compliancePdf.ts) - PDF generation

---

## 🔧 Setup Instructions

### Prerequisites
```bash
Node.js 16+ with npm/yarn
Firebase project (free tier sufficient)
```

### 1. Firebase Configuration

**Environment Variables** (.env.local):
```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
VITE_KIT_ID=default
VITE_USE_DEMO=false
```

### 2. Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

### 3. Initialize Demo Data

```typescript
// In your app initialization:
import { initializeDemoUsers, initializeSampleKit } from './utils/demoDataInitializer'

// Call once:
await initializeDemoUsers()
await initializeSampleKit('default')
```

**Demo Credentials:**
- Driver: `driver@example.com` / `password`
- Supervisor: `supervisor@example.com` / `password`

### 4. Firestore Security Rules

Deploy these rules in Firebase Console:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Public read for kits
    match /kits/{kitId} {
      allow read: if true;
      allow write: if request.auth != null && (
        request.resource.data.driverId == request.auth.uid ||
        request.resource.data.supervisorId == request.auth.uid
      );
      
      match /readings/{readingId} {
        allow read, write: if request.auth != null;
      }
      match /alerts/{alertId} {
        allow read, write: if request.auth != null;
      }
      match /messages/{messageId} {
        allow read, write: if request.auth != null;
      }
    }

    // Tasks
    match /tasks/{taskId} {
      allow read: if request.auth != null && (
        resource.data.driverId == request.auth.uid ||
        resource.data.supervisorId == request.auth.uid
      );
      allow create, update: if request.auth != null &&
        request.resource.data.supervisorId == request.auth.uid;
    }

    // Users
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId;
    }

    // Reports
    match /reports/{reportId} {
      allow read: if request.auth != null && (
        resource.data.driverId == request.auth.uid ||
        resource.data.supervisorId == request.auth.uid
      );
      allow create: if request.auth != null;
    }
  }
}
```

---

## 📱 Usage Workflows

### For Supervisors

**1. Assign a Task:**
```
Dashboard → Task Assignment Panel → Fill Form → Create & Assign
```

**2. Monitor Delivery:**
```
Dashboard → View Active Tasks → Real-time Status Updates
```

**3. Handle Alert:**
```
Alert Notification → Chat with Driver → Log Resolution → Generate Report
```

### For Drivers

**1. Start Delivery:**
```
Login → View Assigned Task → Update GPS Location → Confirm Start
```

**2. Monitor Conditions:**
```
Real-time Sensor Display → Check Alerts → Communicate Issues
```

**3. Complete Delivery:**
```
Arrive at Destination → Confirm With Receiver → Chat with Supervisor
```

---

## 🔌 Arduino/ESP32 Integration

### Required Libraries
```cpp
#include <WiFi.h>
#include <Firebase.h>
#include <DHT.h>           // Temperature/Humidity
#include <MPU6050.h>       // Accelerometer/Gyroscope
```

### Data Publishing Example
```cpp
void publishSensorData() {
  FirebaseData fbdo;
  
  JsonObject json;
  json["temperatureC"] = dht.readTemperature();
  json["humidityPct"] = dht.readHumidity();
  json["voltageV"] = analogRead(BATTERY_PIN) * (3.3 / 4095);
  json["shockMagnitude"] = getMPU6050Magnitude();
  json["gps"] = {
    "lat": gps.location.lat(),
    "lng": gps.location.lng()
  };
  
  Firebase.updateNode(fbdo, "/kits/default/", json);
}
```

### Firestore Collection Paths
```
/kits/{kitId}              → Current telemetry
/kits/{kitId}/readings     → Time series data
/kits/{kitId}/alerts       → Event log
/kits/{kitId}/messages     → Chat/notifications
```

---

## 📊 Data Analysis & Reports

### Available Metrics
- **Environmental Compliance:** Temp/humidity breach percentage
- **Safety Events:** Shock magnitude and frequency
- **Security:** Tamper alert count and locations
- **Reliability:** System uptime and connectivity
- **Performance:** Delivery time vs. planned time

### Report Generation
```typescript
const report = await generateTaskReport(
  taskId,
  kitId,
  driverId,
  supervisorId,
  readings,
  alerts
);

// Access:
report.summary           // Journey stats
report.irregularities    // Breach details
report.recommendations   // Improvement suggestions
```

---

## 🚀 Competition-Winning Features

✅ **End-to-End Temperature Monitoring** - Real-time with instant alerts
✅ **Comprehensive Event Logging** - Every anomaly recorded with GPS
✅ **Automated Reports** - AI-generated insights from data
✅ **Driver-Supervisor Collaboration** - Real-time communication
✅ **Scalable Architecture** - Ready for fleet management
✅ **Data-Driven Decisions** - Historical analysis and trends
✅ **Tamper-Proof Timeline** - Cryptographic verification ready
✅ **Mobile-First Design** - Works on phones and tablets

---

## 🔐 Security Best Practices

- ✅ Role-based access control (RBAC)
- ✅ Firebase security rules
- ✅ User authentication
- ✅ Data encryption in transit (HTTPS)
- ✅ Audit logging (timestamp + user tracking)
- ✅ Rate limiting ready
- ✅ Input validation

---

## 📞 Support & Documentation

- **Firebase Docs:** https://firebase.google.com/docs
- **React Docs:** https://react.dev
- **Lucide Icons:** https://lucide.dev
- **date-fns:** https://date-fns.org

---

**Version:** 1.0.0
**Last Updated:** April 2024
**License:** MIT
