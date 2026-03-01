# JanSetu SUVIDHA - Unified Intelligent Civic Service Kiosk

JanSetu SUVIDHA is a production-ready MVP prototype developed for the CDAC 2026 Hackathon. It is a highly accessible, multi-lingual, Edge-native digital kiosk system designed to automate civil services for citizens, acting as an interactive digital assistant.

## Features

*   **Offline-First Architecture**: Features a persistent localized memory queue (`localStorage`) to queue civic requests when network connectivity drops, automatically syncing to the cloud when restored.
*   **Accessibility & High-Contrast Mode (WCAG)**: UI can dynamically shift to Deep Blacks and Yellows with massive touch targets, specifically designed for visually impaired and elderly users.
*   **Conversational Task Navigation**: Replaces rigid department lists (e.g., "Electricity Department") with intent-based actions ("I want to Pay my Bills").
*   **Bhashini AI Simulation**: Native microphone integration allows citizens to speak their issues holding a push-to-talk button.
*   **AI Intent Routing**: The Express.js backend parses the complaint text to automatically route it to the correct department (Water, Electricity, Sanitation).
*   **Multi-Media Attachments**: Citizens can attach Photos, Videos, and Audio to their incident reports.
*   **Admin Telemetry Dashboard**: A real-time command center monitoring network status, BBPS revenue, DigiLocker scans, and live citizen complaints.

## Tech Stack

*   **Frontend Kiosk**: React 18, Vite, TypeScript, Tailwind CSS v4, Lucide Icons.
*   **Admin Dashboard**: React 18, Vite, TypeScript, Tailwind CSS v4.
*   **Backend Application**: Node.js, Express.js, TypeScript, SQLite3 (for simple edge deployment), JSON Web Tokens (OTP simulation).

## Getting Started

To run the entire suite locally:

1.  Make sure you have Node.js installed.
2.  Clone the repository.
3.  Set the start script permissions: `chmod +x ./start.sh`
4.  Run the suite: `./start.sh`

This script will install all dependencies concurrently and start:
*   Backend API on `http://localhost:3000`
*   Citizen Kiosk on `http://localhost:5173`
*   Admin Telemetry on `http://localhost:5174`

## Project Structure

*   `/backend` - Node/Express APIs, SQLite Database generation, and AI Intent routing engine.
*   `/frontend-kiosk` - The primary citizen-facing touchscreen application.
*   `/admin-dashboard` - The dashboard for city administrators to track request streams.
