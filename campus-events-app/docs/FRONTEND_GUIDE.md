# Frontend Development Guide

## 🎨 Recommended Tech Stack for Indian Campus Environment

### **Option 1: Progressive Web App (PWA) - RECOMMENDED**
Best for offline-first requirements and low bandwidth.

**Stack:**
- **Framework:** React 18 + Vite (fast builds, small bundle)
- **UI Library:** Tailwind CSS + shadcn/ui (lightweight, customizable)
- **State Management:** Zustand (simple, no boilerplate)
- **Offline Support:** Workbox (service workers) + IndexedDB
- **API Client:** PocketBase JavaScript SDK
- **QR Code:** react-qr-code + html5-qrcode (scanning)
- **Forms:** React Hook Form + Zod validation
- **Charts:** Recharts (for admin dashboard)
- **PWA:** vite-plugin-pwa

**Bundle Size Target:** < 200KB (gzipped) for initial load

**Advantages:**
- Works offline completely
- Installable on mobile (no app store needed)
- One codebase for web + mobile
- Low bandwidth friendly
- Service worker caching for static assets

---

### **Option 2: Native Mobile + Web Dashboard**

**Mobile App (React Native / Flutter):**
- React Native + Expo (easier deployment)
- OR Flutter (better performance, but larger APK)
- Offline storage: SQLite / Realm
- QR scanning: react-native-camera / mobile_scanner

**Web Dashboard (for admins/organizers):**
- React + Tailwind CSS
- Admin panel: React Admin or build custom

---

## 📱 Wireframes & UI Flow

### **Student App Flow:**

```
┌─────────────────────────────────┐
│   Login Screen (OTP)            │
│  ┌──────────────────────────┐  │
│  │ Mobile Number: +91       │  │
│  │ [Send OTP]               │  │
│  └──────────────────────────┘  │
└─────────────────────────────────┘
          ↓
┌─────────────────────────────────┐
│   Home / Events List            │
│  ┌──────────────────────────┐  │
│  │ 🔍 Search events...      │  │
│  │ Filter: [All] [Workshop] │  │
│  ├──────────────────────────┤  │
│  │ 📅 Tech Talk - Jan 20    │  │
│  │ 📍 Auditorium | 👥 120   │  │
│  │ [View Details] [RSVP]    │  │
│  ├──────────────────────────┤  │
│  │ 🎭 Cultural Fest - Jan25│  │
│  │ 📍 Ground | 👥 500       │  │
│  └──────────────────────────┘  │
│  [My Events] [Profile] [🔔]    │
└─────────────────────────────────┘
          ↓
┌─────────────────────────────────┐
│   Event Details                 │
│  ┌──────────────────────────┐  │
│  │ Banner Image             │  │
│  │ Tech Talk on AI          │  │
│  │ 📅 Jan 20, 2025 | 3 PM   │  │
│  │ 📍 Auditorium Hall A     │  │
│  │ 👤 Dr. Smith (Organizer) │  │
│  ├──────────────────────────┤  │
│  │ Description...           │  │
│  │ Requirements...          │  │
│  ├──────────────────────────┤  │
│  │ Seats: 85/120 available  │  │
│  │ Registration closes: 19th│  │
│  └──────────────────────────┘  │
│  [✅ RSVP Now] [Share]         │
└─────────────────────────────────┘
          ↓
┌─────────────────────────────────┐
│   My Ticket (QR Code)           │
│  ┌──────────────────────────┐  │
│  │     QR CODE DISPLAYED    │  │
│  │   █████████████████████  │  │
│  │   █████████████████████  │  │
│  │   █████████████████████  │  │
│  ├──────────────────────────┤  │
│  │ Event: Tech Talk on AI   │  │
│  │ Date: Jan 20, 3 PM       │  │
│  │ Status: ✅ Confirmed     │  │
│  │ Code: ABC123XYZ          │  │
│  └──────────────────────────┘  │
│  [Download] [Add to Calendar]  │
└─────────────────────────────────┘
```

### **Organizer App Flow:**

```
┌─────────────────────────────────┐
│   Organizer Dashboard           │
│  ┌──────────────────────────┐  │
│  │ My Events                │  │
│  │ Active: 3 | Upcoming: 5  │  │
│  ├──────────────────────────┤  │
│  │ Tech Talk - Jan 20       │  │
│  │ RSVPs: 85 | Checked: 0   │  │
│  │ [Manage] [Check-in]      │  │
│  ├──────────────────────────┤  │
│  │ Workshop - Jan 25        │  │
│  │ RSVPs: 45 | Checked: 0   │  │
│  └──────────────────────────┘  │
│  [+ Create Event]              │
└─────────────────────────────────┘
          ↓
┌─────────────────────────────────┐
│   QR Scanner (Check-in)         │
│  ┌──────────────────────────┐  │
│  │   📷 Camera View         │  │
│  │   [Scanning QR codes...] │  │
│  │                          │  │
│  │   Align QR in frame      │  │
│  ├──────────────────────────┤  │
│  │ Or enter manually:       │  │
│  │ [Code: _______ ] [Submit]│  │
│  ├──────────────────────────┤  │
│  │ Recent Check-ins:        │  │
│  │ ✅ Rahul K. - 2:58 PM    │  │
│  │ ✅ Priya S. - 2:57 PM    │  │
│  └──────────────────────────┘  │
│  Stats: 23/85 checked in       │
└─────────────────────────────────┘
          ↓
┌─────────────────────────────────┐
│   Check-in Success              │
│  ┌──────────────────────────┐  │
│  │  ✅ Check-in Successful  │  │
│  │                          │  │
│  │  Name: Rahul Kumar       │  │
│  │  Student ID: 2021CS001   │  │
│  │  Email: rahul@college    │  │
│  │  Time: 2:58 PM           │  │
│  │                          │  │
│  │  [Continue Scanning]     │  │
│  └──────────────────────────┘  │
└─────────────────────────────────┘
```

### **Admin Web Dashboard:**

```
┌────────────────────────────────────────┐
│  CampusSync Admin | 🏫 IIT Delhi       │
├────┬───────────────────────────────────┤
│📊  │  Analytics Overview               │
│📅  │  ┌────────┬────────┬────────┐    │
│👥  │  │Events  │RSVPs   │Attend. │    │
│🏫  │  │  125   │ 3,450  │  78%   │    │
│📢  │  └────────┴────────┴────────┘    │
│⚙️  │                                   │
│    │  📈 Monthly Trend Chart          │
│    │  [Bar chart showing activity]    │
│    │                                   │
│    │  📊 Popular Event Categories     │
│    │  Technical: 45% | Cultural: 30%  │
│    │  Sports: 15% | Others: 10%       │
│    │                                   │
│    │  Recent Events                   │
│    │  ┌─────────────────────────┐     │
│    │  │ Tech Talk | 85 RSVPs    │     │
│    │  │ [View] [Reports] [Edit] │     │
│    │  └─────────────────────────┘     │
└────┴───────────────────────────────────┘
```

---

## 🚀 Quick Start - PWA Implementation

### 1. Project Setup

```bash
# Create React PWA
npm create vite@latest campus-sync-pwa -- --template react
cd campus-sync-pwa

# Install dependencies
npm install pocketbase
npm install @tanstack/react-query zustand
npm install react-hook-form @hookform/resolvers zod
npm install tailwindcss postcss autoprefixer
npm install react-qr-code html5-qrcode
npm install workbox-window vite-plugin-pwa
npm install lucide-react # icons
npm install date-fns # date utilities
```

### 2. Configure Tailwind

```bash
npx tailwindcss init -p
```

### 3. Project Structure

```
src/
├── components/
│   ├── auth/
│   │   ├── LoginOTP.jsx
│   │   └── VerifyOTP.jsx
│   ├── events/
│   │   ├── EventList.jsx
│   │   ├── EventCard.jsx
│   │   ├── EventDetails.jsx
│   │   └── EventFilters.jsx
│   ├── rsvp/
│   │   ├── RSVPButton.jsx
│   │   ├── QRTicket.jsx
│   │   └── MyTickets.jsx
│   ├── checkin/
│   │   ├── QRScanner.jsx
│   │   ├── ManualCheckin.jsx
│   │   └── CheckinList.jsx
│   └── common/
│       ├── Header.jsx
│       ├── BottomNav.jsx
│       └── OfflineIndicator.jsx
├── hooks/
│   ├── usePocketBase.js
│   ├── useOfflineSync.js
│   └── useNotifications.js
├── services/
│   ├── pocketbase.js
│   ├── offlineQueue.js
│   └── notifications.js
├── store/
│   ├── authStore.js
│   ├── eventsStore.js
│   └── syncStore.js
├── utils/
│   ├── dateHelpers.js
│   └── qrHelpers.js
├── App.jsx
└── main.jsx
```

### 4. Sample PocketBase Client Setup

```javascript
// src/services/pocketbase.js
import PocketBase from 'pocketbase';

const pb = new PocketBase('http://localhost:8090');

// Auto-refresh authentication
pb.authStore.onChange(() => {
  console.log('Auth changed:', pb.authStore.isValid);
});

export default pb;
```

### 5. Offline-First Hook Example

```javascript
// src/hooks/useOfflineSync.js
import { useEffect, useState } from 'react';
import pb from '../services/pocketbase';

export function useOfflineSync() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastSync, setLastSync] = useState(null);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncWithServer();
    };

    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const syncWithServer = async () => {
    if (!pb.authStore.isValid) return;

    try {
      const response = await pb.send('/api/sync/data', {
        query: {
          last_sync: lastSync || '1970-01-01',
          device_id: getDeviceId()
        }
      });

      // Store data in IndexedDB
      await storeOfflineData(response);
      setLastSync(new Date().toISOString());

      // Process offline queue
      await processOfflineQueue();
    } catch (error) {
      console.error('Sync failed:', error);
    }
  };

  return { isOnline, syncNow: syncWithServer };
}
```

---

## 🎯 Key Features to Implement

### Must-Have Features:
1. ✅ Mobile OTP Login
2. ✅ Event browsing with filters
3. ✅ RSVP with QR code generation
4. ✅ Offline event viewing
5. ✅ QR scanner for check-in
6. ✅ Push notifications
7. ✅ Offline queue for actions
8. ✅ Auto-sync when online

### Nice-to-Have Features:
- Event sharing (WhatsApp, social media)
- Calendar integration
- Event reminders
- Photo gallery for events
- Event feedback/ratings
- Leaderboard (most attended)
- Campus map integration

---

## 📦 Deployment - Frontend

### **Option 1: Static Hosting (Free)**
- **Vercel:** Zero-config, auto-deploy from GitHub
- **Netlify:** Similar to Vercel, good PWA support
- **Cloudflare Pages:** Fast global CDN

```bash
npm run build
# Deploy dist/ folder
```

### **Option 2: Self-Hosted (College Server)**
- Build and copy `dist/` to `pb_public/` folder
- PocketBase serves static files automatically

```bash
npm run build
cp -r dist/* ../campus-events-app/pb_public/
```

---

## 🔒 Security Best Practices

1. **API Keys:** Never commit API keys (SMS gateway, FCM)
2. **HTTPS:** Always use HTTPS in production
3. **Content Security Policy:** Add CSP headers
4. **Rate Limiting:** Implement on backend for OTP
5. **Input Validation:** Always validate on frontend + backend

---

## 📚 Resources

- **PocketBase JS SDK:** https://github.com/pocketbase/js-sdk
- **PWA Tutorial:** https://web.dev/progressive-web-apps/
- **Tailwind CSS:** https://tailwindcss.com/docs
- **React Query:** https://tanstack.com/query/latest
- **QR Scanning:** https://github.com/mebjas/html5-qrcode

---

## 💡 Tips for Indian Campus Deployment

1. **Keep bundle small:** Many students have limited data
2. **Optimize images:** Use WebP, lazy loading
3. **Dark mode:** Save battery on AMOLED screens
4. **Regional language support:** Consider adding Hindi/local language
5. **WhatsApp sharing:** Most popular way to share events
6. **Low-end device testing:** Test on budget Android phones
7. **2G/3G support:** App should work on slow networks

---

Need help with implementation? Check the API documentation next!
