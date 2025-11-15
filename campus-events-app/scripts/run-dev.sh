#!/bin/bash

# CampusSync Development Server
# Runs the application in development mode with auto-reload

echo "🚀 Starting CampusSync in development mode..."
echo ""
echo "Access the application at:"
echo "  - Admin UI: http://localhost:8090/_/"
echo "  - API: http://localhost:8090/api/"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

go run main.go serve --http=0.0.0.0:8090 \
  --migrationsDir=./pb_migrations \
  --hooksDir=./pb_hooks \
  --publicDir=./pb_public
