# 🚀 CampusSync Deployment Guide

## Deploying on College PC/Local Server

This guide covers deployment for Indian college campuses with low bandwidth and basic infrastructure.

---

## 📋 Prerequisites

### **Minimum Requirements:**
- Linux server (Ubuntu 20.04+ recommended) OR Windows Server
- 1 GB RAM (2 GB recommended)
- 500 MB disk space (+ storage for attachments)
- Static IP address or local domain name
- Port 8090 open (or configure custom port)

### **For Production:**
- Nginx/Apache (reverse proxy)
- SSL certificate (Let's Encrypt)
- Backup solution
- Email SMTP server (optional)
- SMS gateway account (MSG91, Twilio, etc.)

---

## 🛠️ Deployment Methods

### **Method 1: Quick Deployment (College PC)**

Perfect for testing or small-scale deployment within campus network.

#### Step 1: Download Pre-built Binary

```bash
# Download from GitHub Releases or build yourself
wget https://github.com/your-org/campus-sync/releases/download/v1.0.0/campus-sync-linux-amd64

# Make executable
chmod +x campus-sync-linux-amd64

# Run the server
./campus-sync-linux-amd64 serve --http=0.0.0.0:8090
```

#### Step 2: Access the Application

- Admin Dashboard: `http://<server-ip>:8090/_/`
- API: `http://<server-ip>:8090/api/`
- Web App: `http://<server-ip>:8090/`

#### Step 3: Create Admin User

1. Visit `http://<server-ip>:8090/_/`
2. Create first admin account
3. Email: `admin@yourcollege.edu`
4. Password: (choose strong password)

---

### **Method 2: Systemd Service (Recommended for Linux)**

Automatically start on boot and restart on crashes.

#### Step 1: Create Service File

```bash
sudo nano /etc/systemd/system/campussync.service
```

Add the following:

```ini
[Unit]
Description=CampusSync Event Organizer
After=network.target

[Service]
Type=simple
User=campussync
Group=campussync
WorkingDirectory=/opt/campussync
ExecStart=/opt/campussync/campus-sync-linux-amd64 serve --http=0.0.0.0:8090
Restart=always
RestartSec=5
StandardOutput=append:/var/log/campussync/stdout.log
StandardError=append:/var/log/campussync/stderr.log

# Security
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/opt/campussync/pb_data /var/log/campussync

[Install]
WantedBy=multi-user.target
```

#### Step 2: Set Up Directories

```bash
# Create user for service
sudo useradd -r -s /bin/false campussync

# Create directories
sudo mkdir -p /opt/campussync
sudo mkdir -p /var/log/campussync

# Copy application files
sudo cp campus-sync-linux-amd64 /opt/campussync/
sudo cp -r pb_migrations /opt/campussync/
sudo cp -r pb_hooks /opt/campussync/
sudo cp -r pb_public /opt/campussync/

# Set permissions
sudo chown -R campussync:campussync /opt/campussync
sudo chown -R campussync:campussync /var/log/campussync
sudo chmod +x /opt/campussync/campus-sync-linux-amd64
```

#### Step 3: Enable and Start Service

```bash
# Reload systemd
sudo systemctl daemon-reload

# Enable auto-start
sudo systemctl enable campussync

# Start service
sudo systemctl start campussync

# Check status
sudo systemctl status campussync

# View logs
sudo journalctl -u campussync -f
```

---

### **Method 3: Nginx Reverse Proxy (Production)**

Use Nginx for SSL, caching, and better performance.

#### Step 1: Install Nginx

```bash
sudo apt update
sudo apt install nginx certbot python3-certbot-nginx
```

#### Step 2: Configure Nginx

```bash
sudo nano /etc/nginx/sites-available/campussync
```

Add the following:

```nginx
# Redirect HTTP to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name events.yourcollege.edu;

    return 301 https://$server_name$request_uri;
}

# HTTPS Server
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name events.yourcollege.edu;

    # SSL certificates (managed by Certbot)
    ssl_certificate /etc/letsencrypt/live/events.yourcollege.edu/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/events.yourcollege.edu/privkey.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Client upload limit (for event banners)
    client_max_body_size 10M;

    # Proxy to PocketBase
    location / {
        proxy_pass http://127.0.0.1:8090;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # WebSocket support (for realtime)
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Cache static assets
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2)$ {
        proxy_pass http://127.0.0.1:8090;
        proxy_cache_valid 200 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

#### Step 3: Enable Site and Get SSL

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/campussync /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Get SSL certificate
sudo certbot --nginx -d events.yourcollege.edu

# Reload Nginx
sudo systemctl reload nginx
```

---

## 🌐 Network Configuration for Campus

### **Option 1: Campus LAN Access**

If your college has a local network:

```bash
# Find server IP
ip addr show

# Students access via:
http://<server-local-ip>:8090
# Example: http://192.168.1.100:8090
```

### **Option 2: WiFi Hotspot (for events)**

Turn the server PC into a WiFi hotspot for offline events:

```bash
# Install hostapd
sudo apt install hostapd dnsmasq

# Configure as hotspot
# Students connect to WiFi: "CampusSync-Event"
# Access app: http://192.168.4.1:8090
```

### **Option 3: Public Domain**

For internet-accessible deployment:

1. Get a domain: `events.yourcollege.edu`
2. Point DNS to server IP
3. Configure Nginx with SSL (see above)

---

## 📱 SMS Gateway Integration

For OTP-based authentication:

### **MSG91 (Popular in India)**

```javascript
// Add to pb_hooks/otp_auth.pb.js

function sendSMS(mobile, message) {
  const apiKey = "YOUR_MSG91_API_KEY";
  const senderId = "CAMPUS"; // 6 chars
  const route = "4"; // Transactional

  const url = `https://api.msg91.com/api/v5/flow/`;

  const payload = {
    sender: senderId,
    route: route,
    country: "91",
    recipients: [{
      mobiles: mobile,
      var1: message // OTP code
    }]
  };

  const response = $http.send({
    url: url,
    method: "POST",
    headers: {
      "authkey": apiKey,
      "content-type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  return response.statusCode === 200;
}
```

### **Twilio (Alternative)**

```javascript
function sendSMSTwilio(mobile, message) {
  const accountSid = "YOUR_ACCOUNT_SID";
  const authToken = "YOUR_AUTH_TOKEN";
  const fromNumber = "+1234567890"; // Twilio number

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

  const response = $http.send({
    url: url,
    method: "POST",
    headers: {
      "Authorization": "Basic " + btoa(accountSid + ":" + authToken),
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: `From=${fromNumber}&To=+91${mobile}&Body=${message}`
  });

  return response.statusCode === 201;
}
```

---

## 🔔 Push Notification Setup (Firebase)

### Step 1: Create Firebase Project

1. Go to https://console.firebase.google.com
2. Create new project: "CampusSync"
3. Add Android/iOS app
4. Download `google-services.json` (Android) or `GoogleService-Info.plist` (iOS)

### Step 2: Get Server Key

1. Project Settings → Cloud Messaging
2. Copy "Server key"
3. Add to environment variables

### Step 3: Integrate in Hooks

```javascript
// Add to pb_hooks/notifications.pb.js

function sendFCM(token, title, message) {
  const serverKey = "YOUR_FCM_SERVER_KEY";

  const url = "https://fcm.googleapis.com/fcm/send";

  const payload = {
    to: token,
    notification: {
      title: title,
      body: message,
      sound: "default"
    },
    data: {
      click_action: "FLUTTER_NOTIFICATION_CLICK"
    }
  };

  const response = $http.send({
    url: url,
    method: "POST",
    headers: {
      "Authorization": "key=" + serverKey,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  return response.statusCode === 200;
}
```

---

## 💾 Backup Strategy

### **Automatic Daily Backups**

Create a backup script:

```bash
#!/bin/bash
# /opt/campussync/backup.sh

BACKUP_DIR="/backup/campussync"
DATE=$(date +%Y%m%d_%H%M%S)
DB_PATH="/opt/campussync/pb_data/data.db"

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup database
cp $DB_PATH $BACKUP_DIR/data_$DATE.db

# Backup uploaded files
tar -czf $BACKUP_DIR/files_$DATE.tar.gz /opt/campussync/pb_data/storage

# Keep only last 7 days
find $BACKUP_DIR -name "data_*.db" -mtime +7 -delete
find $BACKUP_DIR -name "files_*.tar.gz" -mtime +7 -delete

echo "Backup completed: $DATE"
```

Add to crontab:

```bash
sudo crontab -e

# Add this line (runs daily at 2 AM)
0 2 * * * /opt/campussync/backup.sh >> /var/log/campussync/backup.log 2>&1
```

### **Manual Backup**

```bash
# Stop service
sudo systemctl stop campussync

# Backup
sudo cp -r /opt/campussync/pb_data /backup/pb_data_$(date +%Y%m%d)

# Start service
sudo systemctl start campussync
```

---

## 🔧 Environment Variables

Create `.env` file in `/opt/campussync/`:

```env
# SMS Gateway
MSG91_API_KEY=your_api_key_here
MSG91_SENDER_ID=CAMPUS

# Firebase Cloud Messaging
FCM_SERVER_KEY=your_fcm_server_key

# Email SMTP (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=events@yourcollege.edu
SMTP_PASS=your_app_password

# App Settings
APP_URL=https://events.yourcollege.edu
ADMIN_EMAIL=admin@yourcollege.edu
```

Modify service to load env vars:

```ini
# In /etc/systemd/system/campussync.service
[Service]
EnvironmentFile=/opt/campussync/.env
```

---

## 📊 Monitoring & Logs

### **View Logs**

```bash
# Live logs
sudo journalctl -u campussync -f

# Last 100 lines
sudo journalctl -u campussync -n 100

# Logs for specific date
sudo journalctl -u campussync --since "2025-01-15"
```

### **Monitor Performance**

```bash
# Check service status
sudo systemctl status campussync

# Check disk usage
df -h /opt/campussync

# Check memory usage
free -h

# Check open connections
sudo netstat -tulpn | grep 8090
```

---

## 🚨 Troubleshooting

### **Service won't start**

```bash
# Check logs
sudo journalctl -u campussync -n 50

# Check permissions
ls -la /opt/campussync/

# Check port availability
sudo netstat -tulpn | grep 8090
```

### **Can't access from other devices**

```bash
# Check firewall
sudo ufw status
sudo ufw allow 8090

# Check if listening on all interfaces
netstat -tulpn | grep 8090
# Should show 0.0.0.0:8090, not 127.0.0.1:8090
```

### **Database locked error**

```bash
# Stop service
sudo systemctl stop campussync

# Wait 5 seconds
sleep 5

# Start service
sudo systemctl start campussync
```

---

## 🎓 Campus-Specific Tips

1. **Low Bandwidth:** Enable Nginx gzip compression
2. **Frequent Power Cuts:** Add UPS, enable journaling
3. **Multiple Events:** Use load balancing with multiple instances
4. **No Internet:** Set up local DNS server for domain names
5. **Student Access:** Create WiFi QR codes for easy connection

---

## 📞 Support

For issues:
1. Check logs: `sudo journalctl -u campussync -f`
2. Review documentation
3. Open GitHub issue with logs and error details

---

**Your campus event management system is now live! 🎉**

Next: Set up the frontend app (see FRONTEND_GUIDE.md)
