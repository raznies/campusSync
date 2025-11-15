#!/bin/bash

# CampusSync Build Script
# Builds the application for Linux (suitable for college server deployment)

set -e

echo "🔨 Building CampusSync Event Organizer..."

# Build for Linux (common for college servers)
echo "Building for Linux AMD64..."
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -o campus-sync-linux-amd64

# Build for Linux ARM64 (for Raspberry Pi deployments)
echo "Building for Linux ARM64..."
GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -o campus-sync-linux-arm64

# Build for Windows (for testing on Windows PCs)
echo "Building for Windows AMD64..."
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -o campus-sync-windows-amd64.exe

echo "✅ Build complete!"
echo ""
echo "Executables created:"
echo "  - campus-sync-linux-amd64 (for Linux servers)"
echo "  - campus-sync-linux-arm64 (for Raspberry Pi)"
echo "  - campus-sync-windows-amd64.exe (for Windows)"
echo ""
echo "To run the application:"
echo "  ./campus-sync-linux-amd64 serve --http=0.0.0.0:8090"
