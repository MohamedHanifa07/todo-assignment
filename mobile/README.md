# Taskflow Mobile (Expo React Native + TypeScript)

Clean, bilingual (English & العربية) React Native mobile client for Taskflow, connected to Supabase Auth and the existing FastAPI `/api/todos` backend.

## Setup

1. Configure `mobile/.env` (see `mobile/.env.example`):
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - `EXPO_PUBLIC_API_BASE_URL`
     - iOS Simulator: `http://127.0.0.1:8000`
     - Android Emulator: `http://10.0.2.2:8000`
     - Physical Device (Expo Go): `http://<YOUR_LAN_IP>:8000` (run uvicorn with `--host 0.0.0.0`)
     - Vercel Production: `https://your-deployment.vercel.app`

2. Install dependencies:
   ```bash
   cd mobile
   npm install
   ```

3. Start the app:
   ```bash
   npx expo start
   ```

4. Typecheck:
   ```bash
   npx tsc --noEmit
   ```
