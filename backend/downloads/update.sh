#!/bin/bash
set -euo pipefail

INSTALL_DIR="/opt/system-monitor-agent"
DATA_DIR="/var/lib/system-monitor-agent"
SERVICE_NAME="system-monitor-agent"

AGENT_URL="http://localhost:3456/downloads/system-monitor-agent.tar.gz"

TEMP_DIR=$(mktemp -d)
BACKUP_DIR=$(mktemp -d)

cleanup() {
    rm -rf "$TEMP_DIR" "$BACKUP_DIR"
}
trap cleanup EXIT


# Require root privileges.
if [ "$(id -u)" -ne 0 ]; then
    echo "Run with sudo."
    exit 1
fi


echo "Checking existing installation..."

if [ ! -f "$DATA_DIR/credentials.json" ]; then
    echo "Agent credentials not found. Run install.sh first."
    exit 1
fi


if [ ! -f "$INSTALL_DIR/package.json" ]; then
    echo "Agent installation not found."
    exit 1
fi


echo "Downloading update..."

curl -fL "$AGENT_URL" -o "$TEMP_DIR/agent.tar.gz"

mkdir -p "$TEMP_DIR/new"
tar -xzf "$TEMP_DIR/agent.tar.gz" -C "$TEMP_DIR/new"

echo "Installing dependencies..."

cd "$TEMP_DIR/new"
npm ci --omit=dev

echo "Backing up current installation..."

cp -a "$INSTALL_DIR/." "$BACKUP_DIR/"

echo "Stopping agent..."
systemctl stop "$SERVICE_NAME"

echo "Applying update..."

# Replace application files, not persistent credentials.
find "$INSTALL_DIR" -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +
cp -a "$TEMP_DIR/new/." "$INSTALL_DIR/"

echo "Starting updated agent..."

if ! systemctl start "$SERVICE_NAME"; then
    echo "Update failed. Restoring previous installation..."

    find "$INSTALL_DIR" -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +
    cp -a "$BACKUP_DIR/." "$INSTALL_DIR/"

    systemctl restart "$SERVICE_NAME"
    exit 1
fi


sleep 3


if ! systemctl is-active --quiet "$SERVICE_NAME"; then
    echo "Updated agent failed to stay running. Rolling back..."

    systemctl stop "$SERVICE_NAME" || true

    find "$INSTALL_DIR" -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +
    cp -a "$BACKUP_DIR/." "$INSTALL_DIR/"

    systemctl restart "$SERVICE_NAME"
    exit 1
fi

echo "Agent update completed."