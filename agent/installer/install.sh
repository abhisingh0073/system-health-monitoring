#!/bin/bash

set -e

INSTALL_DIR="/opt/system-monitor-agent"
CONFIG_DIR="/etc/system-monitor-agent"
CONFIG_FILE="$CONFIG_DIR/config.env"
DATA_DIR="/var/lib/system-monitor-agent"

AGENT_URL="http://localhost:3456/downloads/system-monitor-agent.tar.gz"
# AGENT_URL="http://192.168.x.x:3456/downloads/system-monitor-agent.tar.gz"

SERVICE_NAME="system-monitor-agent"
SERVICE_FILE="/etc/systemd/system/$SERVICE_NAME.service"

TEMP_ARCHIVE="/tmp/system_monitor-agent.tar.gz"


echo "======================================"
echo " System Health Monitor Agent Installer"
echo "======================================"


#========================================
# Enrollment token
#========================================

ENROLLMENT_TOKEN="${1:-}"

if [ -z "$ENROLLMENT_TOKEN" ]; then
    echo "Error: Enrollment token is required."
    echo ""
    echo "Usage:"
    echo " ./install.sh <ENROLLMENT_TOKEN>"
    echo ""
    exit 1
fi


echo "[1/8] Enrollment token received."


#========================================
# Check operating system
#========================================

if [ "$(uname -s)" != "Linux" ]; then
    echo "Error: This intaller only supports Linux."
    exit 1
fi

echo "[2/8] Linux detected."


#========================================
# Check Node.js
#========================================

echo "[3/8] Checking Node.js..."

REQUIRED_NODE_MAJOR=20

if command -v node >/dev/null 2>&1; then
    NODE_VERSION=$(node -v)
    NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")

    echo "Node.js detected: $NODE_VERSION"

    if [ "$NODE_MAJOR" -lt "$REQUIRED_NODE_MAJOR" ]; then
        echo "Node.js $NODE_VERSION is too old."
        echo "Node.js $REQUIRED_NODE_MAJOR+ is required."
        echo "Installing newer Node.js..."

        curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
        sudo apt-get install -y nodejs

        NODE_VERSION=$(node -v)
        echo "Node.js updated to: $NODE_VERSION"
    fi
else
    echo "Node.js is not installed."
    echo "Installing Node.js..."

    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt-get install -y nodejs

    NODE_VERSION=$(node -v)
    echo "Node.js installed: $NODE_VERSION"
fi


# NODE_VERSION=$(node -v)

# echo "[3/8] Node.js detected: $NODE_VERSION"




#---------------------------
# Create directories
#---------------------------

echo "[4/8] Creating directories..."

sudo mkdir -p "$INSTALL_DIR"
sudo mkdir -p "$CONFIG_DIR"
sudo mkdir -p "$DATA_DIR"

# Removing previous agent credentials
sudo rm -f "$DATA_DIR/credentials.json"

# "Removing previous configuration..."
sudo rm -f "$CONFIG_FILE"





#--------------------------
# Download agent
#--------------------------

echo "[5/8] Downloading agent..."

sudo rm -f "$TEMP_ARCHIVE"
curl -fL "$AGENT_URL" -o "$TEMP_ARCHIVE"

echo "Agent downloaded successfully."


#------------------------------
# Extract agent
#------------------------------

echo "[6/8] Installing agent..."

sudo rm -rf "$INSTALL_DIR"/*
sudo tar -xzf "$TEMP_ARCHIVE" -C "$INSTALL_DIR"

echo "Agent extracted to $INSTALL_DIR"


#------------------------------
# Install production dependencies
#------------------------------

echo "Intalling production dependencies..."

cd "$INSTALL_DIR"

sudo npm ci --omit=dev

echo " Production dependencies installed"



#-------------------------------
# Configuration
#-------------------------------

echo "[7/8] Configuration...."

sudo tee "$CONFIG_FILE" > /dev/null <<EOF
ENROLLMENT_TOKEN=$ENROLLMENT_TOKEN
EOF

sudo chmod 600 "$CONFIG_FILE"

echo "Configuration created."



#---------------------------
# Create systemd service
#---------------------------

echo "[8/8] Creating systemd service..."

sudo tee "$SERVICE_FILE" > /dev/null <<EOF
[Unit]
Description-System Health Monitor Agent
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=$INSTALL_DIR
EnvironmentFile=$CONFIG_FILE
ExecStart=/usr/bin/node $INSTALL_DIR/dist/main.js
Restart=always
RrestartSec=5

[Install]
WantedBy=multi-user.target
EOF



#---------------------------
# Enable and start service
#---------------------------

sudo systemctl daemon-reload

sudo systemctl enable "$SERVICE_NAME"

sudo systemctl restart "$SERVICE_NAME"


if ! sudo systemctl is-active --quiet "$SERVICE_NAME"; then
    echo ""
    echo "======================================"
    echo " Installation failed"
    echo "======================================"
    echo ""
    echo "The agent service failed to start."
    echo ""
    echo "Recent logs:"
    sudo journalctl -u "$SERVICE_NAME" -n 50 --no-pager
    exit 1
fi





#---------------------------
# Cleanup
#---------------------------

sudo rm -f "$TEMP_ARCHIVE"

echo ""
echo "======================================"
echo " Installation completed successfull"
echo "======================================"
echo ""

echo "Service status:"
sudo systemctl --no-pager --full status "$SERVICE_NAME" || true

echo ""
echo "Useful commands:"
echo " sudo systemctl status $SERVICE_NAME"
echo " sudo systemctl restart $SERVICE_NAME"
echo " sudo journalctl -u $SERVICE_NAME -f"


