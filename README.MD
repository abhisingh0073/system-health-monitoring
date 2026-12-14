# System Health Monitor

**A production-inspired Linux server monitoring platform built with Node.js, TypeScript, PostgreSQL, Redis, Socket.IO, and Next.js.**

System Health Monitor is a centralized monitoring platform that allows users to register and monitor Linux servers through a lightweight monitoring agent. It collects system metrics, tracks service health, detects server failures, generates alerts, and delivers real-time updates through a web dashboard.

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Clone Repository](#1-clone-the-repository)
  - [Database Setup](#2-database-setup)
  - [Redis Setup](#3-redis-setup)
  - [Backend Setup](#4-backend-setup)
  - [Dashboard Setup](#5-dashboard-setup)
  - [Monitoring Agent Setup](#6-monitoring-agent-setup)
- [Monitoring Agent Workflow](#monitoring-agent-workflow)
- [Database Overview](#database-overview)
- [API Overview](#api-overview)
- [Real-Time Communication](#real-time-communication)
- [Alert Processing](#alert-processing)
- [Background Jobs and Notifications](#background-jobs-and-notifications)
- [Linux Agent as a systemd Service](#linux-agent-as-a-systemd-service)
- [Environment Configuration](#environment-configuration)
- [Development and Troubleshooting](#development-and-troubleshooting)
- [Security Considerations](#security-considerations)
- [Future Improvements](#future-improvements)
- [License](#license)

---

## Features

### Server Monitoring
- Register and manage multiple Linux servers.
- Monitor CPU, memory, and disk utilization.
- Track server uptime.
- Monitor incoming and outgoing network traffic.
- Track online/offline status.
- Store historical performance metrics.

### Monitoring Agent
- Lightweight Node.js and TypeScript agent.
- Periodic system metrics collection.
- Linux systemd service monitoring.
- Agent heartbeat and diagnostics.
- Agent version reporting and update commands.
- Supports running as a Linux systemd service.

### Authentication and Server Management
- User authentication and protected APIs.
- User-specific server ownership.
- Secure server enrollment using enrollment tokens.
- Server grouping and organization.
- Server configuration history.

### Real-Time Monitoring
- Live metric updates using Socket.IO.
- Real-time server status updates.
- Live dashboard communication.
- User-specific socket rooms.

### Alert Management
- CPU, memory, and disk usage alerts.
- Server offline alerts.
- Configurable alert thresholds.
- Alert resolution and status tracking.
- Server maintenance windows.

### Notifications and Background Processing
- Notification preferences.
- Email notifications.
- Notification outbox.
- Background email worker.
- Background notification dispatcher.
- Redis and BullMQ for asynchronous processing.

### Agent Diagnostics
- Agent heartbeat tracking.
- Agent version and uptime information.
- Last successful metrics timestamp.
- Agent error reporting and error counts.

---

## Architecture

```text
                   Linux Server
                        |
                        v
              Monitoring Agent
                        |
                  Collect Metrics
                        |
                        v
                Express Backend
                        |
          +-------------+-------------+
          |             |             |
          v             v             v
      PostgreSQL      Redis       Socket.IO
          |             |             |
          |             v             |
          |           BullMQ          |
          |             |             |
          |       Background Workers  |
          |             |             |
          +-------------+-------------+
                        |
                        v
                 Next.js Dashboard
                        |
                        v
                   Web Browser
```

### Architecture Components

| Component | Responsibility |
|---|---|
| Monitoring Agent | Collects Linux system metrics and service information. |
| Express Backend | Handles authentication, APIs, and business logic. |
| PostgreSQL | Stores users, servers, metrics, alerts, and configurations. |
| Redis | Supports background job processing. |
| BullMQ | Processes asynchronous jobs. |
| Socket.IO | Sends real-time updates. |
| Next.js | Provides the monitoring dashboard. |

---

## Technology Stack

### Monitoring Agent
- Node.js
- TypeScript
- Axios
- Linux system utilities
- systemd

### Backend
- Node.js
- TypeScript
- Express.js
- PostgreSQL
- node-postgres (`pg`)
- Redis
- BullMQ
- Socket.IO
- JWT
- Zod
- Resend
- dotenv

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Socket.IO Client

### Infrastructure
- Ubuntu Linux
- PostgreSQL
- Redis
- Docker (optional)
- Git and GitHub

---

## Project Structure

```text
system-health-monitor/
│
├── agent/
│   ├── src/
│   │   ├── collectors/
│   │   └── main.ts
│   ├── package.json
│   └── tsconfig.json
│
├── backend/
│   ├── database/
│   │   └── schema.sql
│   ├── src/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── socket/
│   │   ├── workers/
│   │   ├── queues/
│   │   ├── db/
│   │   ├── types/
│   │   └── server.ts
│   ├── package.json
│   └── .env.example
│
├── dashboard/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── services/
│   │   ├── hooks/
│   │   └── context/
│   ├── package.json
│   └── .env.example
│
├── README.md
└── .gitignore
```

---

# Getting Started

## Prerequisites

Install the following software:

| Software | Purpose |
|---|---|
| Node.js 22+ | Application runtime |
| npm | Package management |
| PostgreSQL 16+ | Database |
| Redis | Background job processing |
| Git | Version control |
| Ubuntu/Linux | Monitoring agent execution |

The monitoring agent is designed for Linux servers. Development can be performed using Ubuntu through WSL.

## 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL

cd system-health-monitor
```

## 2. Database Setup

System Health Monitor uses PostgreSQL.

### Create the database

```bash
sudo -u postgres createdb system_health_monitor
```

### Import the database schema

```bash
sudo -u postgres psql \
  -d system_health_monitor \
  -f backend/database/schema.sql
```

### Verify database tables

```bash
sudo -u postgres psql \
  -d system_health_monitor \
  -c '\dt'
```

The schema creates 15 application tables, including users, servers, metrics, alerts, services, agent diagnostics, notification records, server groups, and maintenance configurations.

**Note:** The schema creates the database structure, not sample users or monitoring data.

## 3. Redis Setup

Install Redis on Ubuntu:

```bash
sudo apt update
sudo apt install redis-server
```

Start Redis:

```bash
sudo systemctl enable redis-server
sudo systemctl start redis-server
```

Verify Redis:

```bash
redis-cli ping
```

Expected output:

```text
PONG
```

## 4. Backend Setup

Navigate to the backend:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create the environment file:

```bash
cp .env.example .env
```

Configure PostgreSQL, Redis, authentication, email provider, and other required settings.

Start the backend:

```bash
npm run dev
```

The backend starts:

- Express API server.
- Background email worker.
- Notification outbox dispatcher.

Keep the terminal running.

## 5. Dashboard Setup

Open another terminal:

```bash
cd dashboard
```

Install dependencies:

```bash
npm install
```

Create the environment file:

```bash
cp .env.example .env.local
```

Configure the backend API URL and other required frontend settings.

Start the dashboard:

```bash
npm run dev
```

Open:

[http://localhost:3000](http://localhost:3000)

## 6. Monitoring Agent Setup

The agent runs on the Linux machine you want to monitor.

Navigate to the agent:

```bash
cd agent
```

Install dependencies:

```bash
npm install
```

Create the environment file:

```bash
cp .env.example .env
```

Configure the backend API URL, metrics collection interval, and enrollment credentials required by the agent.

Start the agent:

```bash
npm run dev
```

The agent collects system information and periodically submits metrics to the backend.

---

## Monitoring Agent Workflow

```text
        Start Agent
             |
             v
      Load Configuration
             |
             v
       Server Enrollment
             |
             v
      Collect System Data
             |
       +-----+------+
       |     |      |
       v     v      v
      CPU  Memory  Disk
       |     |      |
       +-----+------+
             |
             v
      Collect Uptime,
      Network & Services
             |
             v
       Send Metrics API
             |
             v
       Update Heartbeat
             |
             v
       Wait for Interval
             |
             v
       Repeat Collection
```

---

## Database Overview

The database schema is available at:

[`backend/database/schema.sql`](backend/database/schema.sql)

### Main Database Tables

| Table | Responsibility |
|---|---|
| users | Registered dashboard users. |
| servers | Registered monitoring servers. |
| metrics | Historical server performance metrics. |
| services | Monitored Linux services. |
| alerts | Generated monitoring alerts. |
| agent_commands | Commands sent to monitoring agents. |
| agent_diagnostics | Agent health and diagnostics. |
| enrollment_tokens | Server enrollment information. |
| notification_outbox | Pending notification events. |
| notification_preferences | User notification preferences. |
| server_alert_settings | Server-specific alert thresholds. |
| server_configuration_history | Configuration change history. |
| server_groups | User-managed server groups. |
| server_group_alert_settings | Group-level alert settings. |
| server_maintenance_windows | Scheduled maintenance windows. |

---

## API Overview

The backend exposes REST APIs for authentication, server management, monitoring, alerts, agent enrollment, configuration, and notifications.

### Server Management
- Register and enroll monitoring servers.
- Retrieve registered servers.
- Retrieve server details.
- Manage server groups and configurations.

### Metrics
- Receive metrics from monitoring agents.
- Retrieve historical metrics.
- Retrieve aggregated monitoring data.

### Agent Management
- Agent enrollment.
- Agent heartbeat and diagnostics.
- Agent command management.
- Agent version reporting.

### Alerts
- Retrieve alerts.
- Manage alert settings.
- Resolve alerts.
- Configure maintenance windows.

### Authentication
- User registration and login.
- Protected API access.
- User-specific resource ownership.

Refer to the backend route and controller implementations for exact endpoint paths, HTTP methods, and request formats.

---

## Real-Time Communication

Socket.IO provides real-time communication between the backend and dashboard.

Supported updates include:

- Metric updates.
- Server status changes.
- Service status changes.
- Alert creation and updates.

User-specific socket rooms ensure that updates are delivered to the appropriate connected users.

---

## Alert Processing

The backend evaluates collected metrics against configured thresholds.

Supported alert categories:

- CPU utilization.
- Memory utilization.
- Disk utilization.
- Server offline detection.

Server maintenance windows allow alert evaluation to be controlled during scheduled maintenance.

Alerts can be tracked and resolved through the backend.

---

## Background Jobs and Notifications

The application uses Redis and BullMQ to process asynchronous jobs.

### Email Worker
- Processes queued email jobs.
- Sends email notifications through the configured email provider.

### Notification Dispatcher
- Processes notification outbox records.
- Dispatches pending notification jobs for background processing.

This architecture separates asynchronous notification processing from the main API request lifecycle.

---

## Linux Agent as a systemd Service

The agent can run as a Linux systemd service for continuous monitoring.

After configuring and building the agent, create a service unit pointing to the installed agent executable and configuration.

### Service commands

Start:

```bash
sudo systemctl start system-monitor-agent.service
```

Check status:

```bash
sudo systemctl status system-monitor-agent.service
```

Restart:

```bash
sudo systemctl restart system-monitor-agent.service
```

View logs:

```bash
sudo journalctl -u system-monitor-agent.service -f
```

Enable automatic startup:

```bash
sudo systemctl enable system-monitor-agent.service
```

Use the installation path and service configuration appropriate to your Linux environment.

---

## Environment Configuration

Configure environment variables using the `.env.example` files provided in the respective project directories.

### Backend

The backend requires configuration for:

- API port.
- PostgreSQL connection.
- Redis connection.
- Authentication secrets.
- CORS and frontend origin.
- Email provider credentials.
- Notification processing.

Example database configuration:

```env
PORT=3456

DB_HOST=localhost
DB_PORT=5432
DB_NAME=system_health_monitor
DB_USER=postgres
DB_PASSWORD=your_database_password
```

### Dashboard

Configure:

- Backend API URL.
- Required public frontend environment variables.

### Agent

Configure:

- Backend API URL.
- Metrics collection interval.
- Server enrollment credentials.

**Security:** Never commit real `.env` files, passwords, API keys, JWT secrets, or enrollment tokens to GitHub.

---

## Development and Troubleshooting

### Check PostgreSQL

```bash
sudo systemctl status postgresql
```

### Check Redis

```bash
sudo systemctl status redis-server
```

### Start Backend

```bash
cd backend
npm run dev
```

### Check Agent Logs

```bash
sudo journalctl -u system-monitor-agent.service \
  -n 100 --no-pager
```

### Check Agent Service

```bash
sudo systemctl status system-monitor-agent.service
```

### Common Issues

| Problem | Things to check |
|---|---|
| Database connection failed | PostgreSQL status and database credentials. |
| Redis connection failed | Redis status and connection URL. |
| Agent metrics rejected | Server enrollment, credentials, and ownership. |
| Dashboard cannot connect | Backend URL, CORS, and API availability. |
| Agent service not starting | systemd configuration and agent logs. |
| Email not delivered | Email provider configuration and worker logs. |

---

## Security Considerations

- Authentication is required for protected application resources.
- Server ownership is validated by the backend.
- Enrollment tokens are used for controlled server registration.
- Environment secrets must remain outside source control.
- Agent communication should use HTTPS in production.
- Database access should use appropriately restricted credentials.

---

## Future Improvements

- Docker Compose deployment.
- Automated agent installation.
- Advanced monitoring and analytics.
- More detailed historical

### Server Monitoring
- Register and manage multiple Linux servers.
- Monitor CPU utilization.
- Monitor memory utilization.
- Monitor disk utilization.
- Track server uptime.
- Monitor incoming and outgoing network traffic.
- Track server online/offline status.
- Store historical performance metrics.
- View server-specific monitoring information.

### Monitoring Agent
- Lightweight Node.js and TypeScript agent.
- Collects system metrics periodically.
- Collects CPU, memory, disk, network, and uptime information.
- Collects hostname and system information.
- Monitors Linux systemd services.
- Reports agent diagnostics and heartbeat information.
- Sends metrics to the backend through HTTP APIs.
- Supports agent version reporting and update commands.
- Can run as a Linux systemd service.

### Authentication and Server Management
- User authentication and protected APIs.
- User-specific server ownership.
- Secure server enrollment using enrollment tokens.
- Server registration and management.
- Server grouping and organization.
- Server configuration history.

### Real-Time Monitoring
- Live metric updates using Socket.IO.
- Real-time server status updates.
- Live dashboard communication.
- User-specific socket rooms.

### Alert Management
- CPU usage alerts.
- Memory usage alerts.
- Disk usage alerts.
- Server offline alerts.
- Configurable server alert thresholds.
- Alert resolution and status tracking.
- Server maintenance windows to control alert evaluation.

### Notifications and Background Processing
- Notification preferences.
- Email notifications.
- Notification outbox for reliable notification processing.
- Background email worker.
- Background notification dispatcher.
- Redis and BullMQ for asynchronous job processing.

### Agent Diagnostics
- Agent heartbeat tracking.
- Agent version tracking.
- Agent uptime information.
- Last successful metrics timestamp.
- Agent error reporting.
- Error count tracking.

---


---

## License

This project is licensed under the MIT License.

See the `LICENSE` file for details.

---

## Author

Built as a major software engineering project to explore backend development, Linux system monitoring, distributed communication, real-time systems, database design, and background job processing.
