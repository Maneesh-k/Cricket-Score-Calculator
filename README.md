# Cricket Live Score Calculator

A premium, real-time cricket scoring application built with React, TypeScript, and Firebase.

## Features
- **Firebase Auth**: Secure login/signup with Email & Google.
- **Team Management**: Create teams and add players.
- **Live Scoring**: Easy-to-use scoring interface for mobile and web.
- **Real-time Sync**: Live score updates via Firestore listeners.
- **Sharing**: Share a unique live link for others to view the score in real-time (ReadOnly).
- **Sound Effects**: Automated sounds for 4s, 6s, and wickets.
- **Push Notifications**: FCM integration for match updates.
- **Aesthetic Design**: Glassmorphic dark theme with premium animations.

## Setup Instructions

1. **Firebase Project**:
   - Create a project at [Firebase Console](https://console.firebase.google.com/).
   - Enable **Authentication** (Email/Password and Google).
   - Enable **Cloud Firestore** in test mode or with rules.
   - Enable **Cloud Messaging**.

2. **Environment Variables**:
   - Copy `.env.example` to `.env`.
   - Fill in your Firebase configuration keys.

3. **Install Dependencies**:
   ```bash
   npm install
   ```

4. **Run Dev Server**:
   ```bash
   npm run dev
   ```

5. **Generate VAPID Key**:
   - In Firebase Console > Project Settings > Cloud Messaging, generate a Web Push certificate.
   - Add the key to `VITE_FIREBASE_VAPID_KEY` in `.env`.

## Architecture
This project follows a **Layered Architecture**:
- **Services**: Low-level Firebase interaction logic.
- **Hooks**: Business logic and state management (e.g., `useMatch`).
- **Context**: Global state management (Auth).
- **Components**: Presentational layer (UI).
- **Utils**: Helper functions and static assets.
