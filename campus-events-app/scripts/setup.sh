#!/bin/bash

# CampusSync Setup Script
# Initializes the application for first-time deployment

set -e

echo "🎓 CampusSync - College Event Organizer Setup"
echo "=============================================="
echo ""

# Check if Go is installed
if ! command -v go &> /dev/null; then
    echo "❌ Go is not installed. Please install Go 1.23 or higher."
    echo "Visit: https://go.dev/doc/install"
    exit 1
fi

echo "✅ Go $(go version | awk '{print $3}') detected"
echo ""

# Initialize Go modules
echo "📦 Initializing Go modules..."
go mod download
go mod tidy

echo "✅ Dependencies installed"
echo ""

# Create necessary directories
echo "📁 Creating directory structure..."
mkdir -p pb_data
mkdir -p pb_public
mkdir -p logs

echo "✅ Directory structure created"
echo ""

# Create a simple index.html for pb_public
echo "📄 Creating default landing page..."
cat > pb_public/index.html << 'EOF'
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CampusSync - College Event Organizer</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            max-width: 800px;
            margin: 50px auto;
            padding: 20px;
            text-align: center;
        }
        h1 { color: #2563eb; }
        .links { margin-top: 30px; }
        .links a {
            display: inline-block;
            margin: 10px;
            padding: 12px 24px;
            background: #2563eb;
            color: white;
            text-decoration: none;
            border-radius: 6px;
        }
        .links a:hover { background: #1d4ed8; }
    </style>
</head>
<body>
    <h1>🎓 CampusSync</h1>
    <p>Offline-First College Event Organizer</p>
    <div class="links">
        <a href="/_/">Admin Dashboard</a>
        <a href="/api/health">API Health</a>
    </div>
    <p style="margin-top: 50px; color: #666;">
        Frontend app coming soon...<br>
        For now, use the Admin Dashboard to manage events
    </p>
</body>
</html>
EOF

echo "✅ Landing page created"
echo ""

echo "✨ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Run the development server: ./scripts/run-dev.sh"
echo "2. Access admin UI: http://localhost:8090/_/"
echo "3. Create your first admin user"
echo "4. Start creating events!"
echo ""
echo "For production deployment, see docs/DEPLOYMENT.md"
