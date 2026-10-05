#!/bin/bash

set -e

INSTALL_DIR="/opt/system-monitor-agent"
CONFIG_DIR="/etc/system-monitor-agent"
DATA_DIR="/var/lib/system-monitor-agent"

SERVICE_NAME="system-monitor-agent"
SERVICE_FILE="/etc/systemd/system/$SERVICE_NAME.service"

echo "======================================"
echo " System Health Monitor Agent Uninstaller"
echo "======================================"
echo ""

echo "[1/5] Stopping agent..."

if systemctl is-active --quiet "$SERVICE_NAME"; then
    sudo systemctl stop "$SERVICE_NAME"
    echo "Agent stopped."
else
    echo "Agent is not running."
fi

echo "[2/5] Disabling systemd service..."

if systemctl is-enabled --quiet "$SERVICE_NAME" 2>/dev/null; then
    sudo systemctl disable "$SERVICE_NAME"
    echo "Service disabled."
else
    echo "Service is not enabled."
fi

echo "[3/5] Removing systemd service..."

sudo rm -f "$SERVICE_FILE"
sudo systemctl daemon-reload

echo "[4/5] Removing agent files..."

sudo rm -rf "$INSTALL_DIR"
sudo rm -rf "$CONFIG_DIR"
sudo rm -rf "$DATA_DIR"

echo "[5/5] Cleaning temporary files..."

sudo rm -f /tmp/system-monitor-agent.tar.gz

echo ""
echo "======================================"
echo " Uninstallation completed successfully"
echo "======================================"