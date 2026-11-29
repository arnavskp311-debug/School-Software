# Hotel Annpurna — 100% Offline Local-Network (LAN) Restaurant POS System

A high-performance, **zero-internet-dependency** Restaurant Digital QR Menu, Live Kitchen Order Ticket (KOT) Dashboard, and Dynamic UPI Billing POS designed to run on a single restaurant laptop or PC.

---

## ⚡ 1-Click Launch (Windows / Mac / Linux)

### On Windows
Double-click **`start-pos.bat`** in this folder:
1. Automatically verifies Node.js and builds production assets if needed.
2. Binds the server to `0.0.0.0:3000` so all devices on your restaurant's Wi-Fi can connect.
3. Automatically opens the **Admin POS Console** (`http://localhost:3000/admin`) in your default browser.

### On macOS / Linux
Open terminal and run:
```bash
chmod +x start-pos.sh
./start-pos.sh
```

---

## 🔒 POS Terminal Access
- **Default 4-Digit Security PIN:** `1234`
- You can change this PIN anytime in **Admin → Operations & Backup → Change 4-Digit PIN**. The PIN is stored in your local SQLite database.

---

## 📶 Wi-Fi Router & Firewall Setup (Essential for Customer Phones)

To allow customer phones connected to your restaurant's Wi-Fi to scan Table QRs and order food, follow these two simple one-time steps:

### 1. Allow Port 3000 in Windows Firewall
Run PowerShell as Administrator and execute this one-line command:
```powershell
New-NetFirewallRule -DisplayName "Restaurant POS LAN Port 3000" -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow
```
*(Alternatively: Open Windows Defender Firewall → Advanced Settings → Inbound Rules → New Rule → Port → TCP 3000 → Allow Connection).*

### 2. Set a Static Local IP for the Laptop (So QR Codes Never Break)
When you print physical acrylic QR standees for your tables, their QR codes encode your laptop's Wi-Fi IP address (e.g. `http://192.168.1.100:3000/menu?table=1`). To prevent the router from assigning a different IP after a restart:

1. Log into your restaurant's Wi-Fi router admin page (usually `http://192.168.1.1` or `http://192.168.0.1`).
2. Navigate to **DHCP Settings → Address Reservation** (or **Static Leases**).
3. Find your laptop's MAC address and assign it a permanent static IP (e.g., `192.168.1.100`).
4. Save and restart router. Now your laptop will always have the exact same IP, and printed QR standees will work forever without reprints!

---

## 💾 Local SQLite Database (`data/restaurant.db`)

- Powered by **`better-sqlite3`** with **Write-Ahead Logging (WAL)** enabled.
- All dishes, orders, tables, bill calculations, and staff rosters persist locally on the hard drive.
- Resilient against sudden power cuts, system crashes, or app reboots.

### Daily Backup & Excel/Tally Reports
In **`/admin` → Operations & Backup**:
- **Download Daily Backup (JSON):** Generates an offline snapshot of your complete restaurant database.
- **Download Sales Report (CSV):** Exports all settled orders with order ID, table number, itemized quantities, subtotal, and GST for one-click import into Microsoft Excel or Tally ERP.

---

## 📱 Core Features

1. **Customer Digital QR Menu (`/menu?table=<N>`):**
   - Live category tabs: *Starters, Main Course, Breads & Rice, Beverages, Desserts*.
   - Veg-only switch & real-time search.
   - Touch-friendly `[- 1 +]` stepper cart with special cooking notes (*"Less spicy, crispy naan"*).
   - Instant "Call Waiter" and "Request Bill" buttons.
   - Real-time order tracker banner (*Pending → Preparing 🔥 → Served ✨*).

2. **Chef & POS Dashboard (`/admin`):**
   - 10-table visual floor grid with active check totals and waiter alert highlights.
   - Kitchen Order Ticket (KOT) queue with 1-click status progression.
   - Web Audio synthesized chime on new orders (100% offline, zero external audio files).
   - In-stock/out-of-stock switches & inline price editing.
   - Acrylic standee QR generator with auto-detected LAN IP and PNG download.
   - Dynamic UPI payment QR generator (supporting GPay, PhonePe, Paytm, and BHIM).

---

## 🛠️ Developer Commands

```bash
# Install dependencies
npm install

# Run local development server
npm run dev

# Compile optimized offline production build
npm run build

# Start production server on all network interfaces
npm run start
```
