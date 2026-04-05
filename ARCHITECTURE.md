# System Architecture

## High-Level Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                     BROWSER (Web App)                               │
├─────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────────┐ │
│  │  Driver Portal   │  │ Supervisor Portal│  │   Admin Dashboard   │ │
│  │                  │  │                  │  │                    │ │
│  │  ├─ GPS Upload   │  │  ├─ Task Assign  │  │  ├─ Reports       │ │
│  │  ├─ Chat         │  │  ├─ Monitoring   │  │  ├─ Analytics     │ │
│  │  ├─ Sensor View  │  │  ├─ Chat         │  │  └─ Settings      │ │
│  │  └─ Status       │  │  └─ Alerts       │  │                    │ │
│  └──────────────────┘  └──────────────────┘  └────────────────────┘ │
│           └──────────────┬──────────────┘                            │
│                          │                                            │
│         React.js / TypeScript / Vite                                  │
└──────────────────────────┼──────────────────────────────────────────┘
                           │
                ┌──────────▼──────────┐
                │   Firebase Auth     │  (Authentication)
                │  + JWT Tokens       │
                └──────────┬──────────┘
                           │
           ┌───────────────▼────────────────┐
           │     FIRESTORE DATABASE         │
           │                                │
           │  Collections:                  │  (Real-time Sync)
           │  ├─ users/ (Driver/Supervisor)│
           │  ├─ kits/ (Device Data)        │
           │  │  ├─ readings/ (Time Series) │
           │  │  ├─ alerts/ (Events)        │
           │  │  └─ messages/ (Chat)        │
           │  ├─ tasks/ (Assignments)       │
           │  └─ reports/ (Generated)       │
           │                                │
           └────────────┬────────────────────┘
                        │
        ┌───────────────┴────────────────┐
        │                                │
   ┌────▼────────┐            ┌─────────▼─────┐
   │ ArduinoESP32│            │  Phone GPS     │
   │             │            │ (simulation)   │
   │ ├─DHT22     │            │                │
   │ ├─MPU6050   │            │ Browser Geoloc │
   │ ├─Battery   │            │ API            │
   │ ├─WiFi      │            │                │
   │ └─Firebase  │            │ Manual Entry   │
   │   Upload    │            │                │
   └─────────────┘            └────────────────┘

        Hardware               Mock/Simulation
```

---

## Data Flow Architecture

### 1. Real-Time Sensor Data Flow

```
Arduino/ESP32 (Temperature, Humidity, Shock, Battery)
    │
    ├─ WiFi Connection
    │
    ▼
Firebase Cloud (RTDB / Firestore)
    │
    ├─ kits/{kitId} (Current Telemetry)
    │
    ▼
Web Browser (Real-time Listener)
    │
    ├─ onSnapshot() Hook
    │
    ▼
React State Update
    │
    ├─ useDashboardData Hook
    │
    ▼
UI Components Render
    │
    ├─ ColdChainHealth.tsx
    ├─ SensorChartTabs.tsx
    └─ AlertsPanel.tsx
```

### 2. GPS & Location Flow

```
┌─────────────────────────────────────┐
│  Driver Phone Browser               │
│                                     │
│  Option A: Manual Input             │
│  └─ GPS Coordinates Entry           │
│                                     │
│  Option B: Browser Geolocation API  │
│  └─ navigator.geolocation.watch()   │
└─────────┬───────────────────────────┘
          │
          ├─ Update Button Click
          │
          ▼
    updateGpsData()
          │
          ├─ doc(db, 'kits', kitId).update()
          │
          ▼
    Firestore Update
          │
          ├─ kits/{kitId}.gps
          │
          ▼
Supervisor Sees Location
          │
          ├─ Real-time Map Update
          ├─ Route Visualization
          └─ Geofence Alerts
```

### 3. Task Assignment & Workflow

```
Supervisor Dashboard
    │
    ├─ TaskAssignmentPanel
    │   ├─ Shipment Details
    │   ├─ Route Coordinates
    │   └─ Environmental Constraints
    │
    ▼
createTask() Hook
    │
    ├─ addDoc(collection(db, 'tasks'), taskData)
    │
    ▼
Firestore/tasks/{taskId}
    │
    ├─ driverId (auto-link)
    ├─ kitId (auto-link)
    ├─ status: 'assigned'
    │
    ▼
Driver's Task Queue
    │
    ├─ subscribeToDriverTasks() Hook
    ├─ Real-time notification
    │
    ▼
Driver Portal
    │
    ├─ View Current Shipment
    ├─ Start Delivery
    ├─ Monitor Conditions
    └─ Confirm Completion
```

### 4. Alert & Communication Flow

```
Sensor Reading Arrives
    │
    ├─ Check Against Thresholds
    │   ├─ Temperature: 2-8°C
    │   ├─ Humidity: 30-70%
    │   ├─ Shock: > 1.0g
    │   └─ Battery: > 3.6V
    │
    ▼
Breach Detected?
    │
    ├─ YES ──▶ Create Alert Record
    │         ├─ kits/{kitId}/alerts/{alertId}
    │         ├─ Severity: critical/warning/info
    │         └─ Timestamp + Data
    │
    ├─ Send Notification to Supervisor
    │
    ├─ Update Dashboard
    │
    └─ NO ──▶ Continue Monitoring
```

### 5. Chat & Messaging Flow

```
Driver or Supervisor Sends Message
    │
    ├─ Input: Text (+ Role, Timestamp, Names)
    │
    ▼
sendMessage() Hook
    │
    ├─ addDoc(collection(db, 'kits/{kitId}/messages'), messageObj)
    │
    ▼
Real-time Listener Active
    │
    ├─ onSnapshot(messagesQuery, (snap) => {})
    │
    ▼
Update Messages State
    │
    ├─ New Message Object Arrives
    │ {id, from, role, text, ts, read}
    │
    ▼
ChatDock Component
    │
    ├─ Render New Message
    ├─ Highlight If Alert
    ├─ Add Avatar + Timestamp
    │
    ▼
Both Parties See Message
    │
    └─ Instant Communication ✓
```

### 6. Report Generation Flow

```
Task Completed
    │
    ├─ Supervisor Triggers Report
    │ └─ Or Auto-trigger at delivery
    │
    ▼
useReportGeneration Hook
    │
    ├─ Fetch All Readings
    ├─ Fetch All Alerts
    ├─ Get Task Metadata
    │
    ▼
Analyze Data
    │
    ├─ Temperature Breaches Count
    ├─ Humidity Breaches Count
    ├─ Shock Events Count
    ├─ Tamper Alerts Count
    ├─ Duration Calculation
    ├─ Generate Recommendations
    │
    ▼
Create TaskReport Object
    │
    ├─ summary: {startTime, endTime, breaches...}
    ├─ irregularities: [{type, count, description}]
    ├─ recommendations: [string[]]
    ├─ alerts: AlertItem[]
    ├─ readings: ReadingPoint[]
    │
    ▼
Store in Firestore
    │
    ├─ collection(db, 'reports').add(report)
    │
    ▼
Generate PDF
    │
    ├─ Use jsPDF library
    ├─ Format Report Data
    ├─ Add Charts/Graphs
    ├─ Include Compliance Info
    │
    ▼
Export PDF
    │
    └─ Download to User Device
```

---

## Component Hierarchy

```
App
├─ AuthProvider (Context)
│
└─ AuthenticatedApp
   │
   ├─ NOT_AUTHENTICATED
   │  └─ LoginPage
   │
   ├─ DRIVER_ROLE
   │  └─ DriverDashboard
   │     ├─ GpsSimulationPanel
   │     ├─ SensorMetrics
   │     ├─ ChatDock
   │     └─ StatusPanel
   │
   └─ SUPERVISOR_ROLE
      └─ SupervisorDashboard
         ├─ TaskAssignmentPanel
         ├─ TaskList
         ├─ MonitoringMap
         └─ ChatInterface
```

---

## Authentication & Authorization

```
┌──────────────────────────────────────────┐
│         Login Form                       │
└────────────────┬─────────────────────────┘
                 │
          Email + Password + Role
                 │
                 ▼
        ┌─────────────────────┐
        │  Validate Credentials│
        │  (Mock + DB lookup) │
        └────────┬────────────┘
                 │
         ┌───────▼───────┐
         │ Match Role?   │
         └───┬───────┬───┘
             │       │
        YES  │       │ NO ──▶ Error
             │       │
             ▼       ▼
          Login   Deny
             │
             ├─ Store in Context
             ├─ Save to localStorage
             ├─ Set currentUser
             │
             ▼
    Render Role-Specific UI
             │
             ├─ Driver Portal
             └─ Supervisor Dashboard
```

---

## Firestore Collection Schema

### `/users` Collection
```javascript
{
  uid: string,
  email: string,
  name: string,
  role: 'driver' | 'supervisor' | 'admin',
  phone?: string,
  createdAt: Timestamp,
  lastLogin?: Timestamp,
  // Driver specific
  licenseNumber?: string,
  licenseExpiry?: Timestamp,
  // Supervisor specific
  teamSize?: number,
  driversAssigned?: string[]
}
```

### `/kits` Collection
```javascript
{
  kitLabel: string,
  temperatureC: number,
  humidityPct: number,
  voltageV: number,
  fanOn: boolean,
  doorLocked: boolean,
  coolingActive: boolean,
  gps: {lat, lng, speedKmh?, heading?},
  shockMagnitude: number,
  shockDetected: boolean,
  plannedRoute?: GpsPoint[],
  deliveryPoint?: {lat, lng, radiusM},
  onRoute: boolean,
  tamperAlert: boolean,
  updatedAt: Timestamp
}
```

### `/kits/{kitId}/readings` Subcollection
```javascript
{
  ts: Timestamp,
  temperatureC: number,
  humidityPct: number,
  voltageV: number,
  shockMagnitude?: number,
  accelerometer?: {x, y, z},
  gyroscope?: {x, y, z},
  door?: boolean
}
```

### `/tasks` Collection
```javascript
{
  id: string,
  shipmentId: string,
  driverId: string,
  supervisorId: string,
  kitId: string,
  origin: {lat, lng, address?},
  destination: {lat, lng, address?},
  status: 'assigned' | 'in-transit' | 'delivered' | 'completed',
  shipmentType: string,
  priority: 'low' | 'medium' | 'high' | 'critical',
  requiredTemp: {min, max},
  requiredHumidity: {min, max},
  createdAt: Timestamp,
  startedAt?: Timestamp,
  deliveredAt?: Timestamp
}
```

---

## API & Function Signatures

### Authentication APIs
```typescript
useAuth(): AuthContextType {
  currentUser: User | null
  isAuthenticated: boolean
  login(email, password, role): Promise<void>
  logout(): Promise<void>
  register(email, password, name, role, phone?): Promise<void>
  isDriver: boolean
  isSupervisor: boolean
}
```

### Task Management APIs
```typescript
useTaskManagement() {
  createTask(task: TaskData): Promise<string>
  updateTask(taskId: string, updates: Partial<DeliveryTask>): Promise<void>
  subscribeToDriverTasks(driverId: string, onUpdate): Unsubscribe
  subscribeToSupervisorTasks(supervisorId: string, onUpdate): Unsubscribe
}
```

### Report Generation APIs
```typescript
useReportGeneration() {
  generateTaskReport(taskId, kitId, driverId, supervisorId, readings, alerts): Promise<TaskReport>
  getTaskReports(taskId: string): Promise<TaskReport[]>
  getReportsSummary(driverId?: string, supervisorId?: string): Promise<TaskReport[]>
}
```

---

## Performance Considerations

- **Real-time Listeners:** Firestore `.onSnapshot()` for live updates
- **Pagination:** Limit() on queries, 100 readings per kit
- **Caching:** Browser localStorage for session data
- **Lazy Loading:** React Suspense for map/charts
- **Optimization:** useMemo for derived calculations

---

## Security Layers

1. **Firebase Auth** - User authentication
2. **Custom Claims** - Role-based access control
3. **Security Rules** - Firestore document-level security
4. **Input Validation** - TypeScript + Runtime checks
5. **HTTPS** - Encrypted data in transit
6. **Audit Logging** - Timestamps + User tracking

---

**Architecture Version:** 1.0
**Last Updated:** April 2024
