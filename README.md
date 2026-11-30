# ArogyaVoice OP Registration Kiosk

ArogyaVoice is a voice-first outpatient registration kiosk prototype. It guides a patient through language selection, name and age capture, symptom clarification, review, and generation of a visit token. The interface supports English, Hindi, and Telugu, with on-screen transcript and confirmation steps so patients can correct captured information.

> **Project scope:** This is a registration workflow prototype. Symptom prompts and urgent-symptom flags are for intake and routing only; they are not a diagnosis or a substitute for clinical assessment. Token and doctor assignment are generated in the browser and are not connected to a hospital registration system.

## Highlights

- Six-step voice-assisted intake flow with a visible progress indicator.
- English, Hindi, and Telugu language selection, including speech-based language detection.
- Browser speech recognition and speech synthesis, with translated audio fallback for Hindi and Telugu.
- Confirmation, correction, retry, and clarification steps for patient details and symptoms.
- Urgent-symptom prompts for selected safety-related phrases.
- Responsive kiosk interface with microphone status and transcript feedback.
- Local token and department/doctor assignment for demonstration purposes.

## Technology

- React 19 and TypeScript
- Vite 8 with Tailwind CSS 4
- Express server for the production app and the `/api/tts` audio endpoint
- Vercel deployment config with a serverless `/api/tts` function
- Docker Compose for containerized production startup

## Deploy to Vercel

The repository includes [`vercel.json`](vercel.json) for the Vite production build and static output, plus [`api/tts.ts`](api/tts.ts) to serve the Hindi and Telugu text-to-speech fallback as a Vercel Function. The SPA rewrite sends client-side routes to `index.html` while Vercel serves the API function from `/api/tts`.

To deploy from GitHub:

1. Import the repository in Vercel and select the repository root as the project root.
2. Leave the build settings on their detected values, or use the included values: build command `npm run build`, output directory `dist`, install command `npm install`.
3. Deploy. No environment variables or API keys are required.

The root `.npmrc` enables `legacy-peer-deps` because the current dependency tree fails npm's strict peer dependency resolution in the reported Vercel build. This is a compatibility workaround; the log excerpt does not include the full peer conflict, so update dependencies to compatible peer ranges when the complete `ERESOLVE` details are available. The `npm warn Unknown env config "cache-dir"` line is separate from the dependency resolution failure and is not set by this repository's `.npmrc`.

## Run with Docker Compose

### Prerequisites

- Docker Engine or Docker Desktop
- Docker Compose v2 (`docker compose`)

From the project root:

```sh
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). Stop the foreground process with `Ctrl+C`. Run in the background with `docker compose up --build -d`, and stop it with `docker compose down`.

The Compose service builds the Vite production assets and serves them through Express. Rebuild the image after changing application source code.

### Configuration

No API key or `.env` file is required to start the application.

| Variable | Default | Description |
| --- | --- | --- |
| `HOST_PORT` | `3000` | Host machine port mapped to the app's container port. |
| `PORT` | `3000` | Port used by the Express server inside the container. |
| `NODE_ENV` | `production` | Compose sets this to production so Express serves the built app. |

If port 3000 is already in use, choose another host port:

```sh
HOST_PORT=8080 docker compose up --build
```

On PowerShell:

```powershell
$env:HOST_PORT = "8080"
docker compose up --build
```

Then open [http://localhost:8080](http://localhost:8080).

### API and browser permissions

The app does not currently use a Gemini API key or `APP_URL`; those settings were part of the original AI Studio starter template. Speech recognition and speech synthesis rely on browser capabilities. Browser support varies, and microphone access generally requires a secure context (`localhost` qualifies) and user permission. When a suitable Hindi or Telugu speech voice is unavailable, audio playback may call Google's public Translate TTS endpoint. That fallback has no key configured by this project and requires internet access.

## Run locally

### Prerequisites

- Node.js 22 or newer
- npm

Install dependencies and start the development server:

```sh
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The development server serves the app through Vite middleware. To start the Express server in production mode after building:

```sh
npm run build
npm start
```

## Intake flow

1. Select English, Hindi, Telugu, or start speech-based language detection.
2. Capture and confirm the patient's name.
3. Capture and confirm age.
4. Capture symptoms, ask limited clarifying questions when needed, and confirm the summary.
5. Review the registration details and confirm or correct them.
6. Generate a demonstration token and show the assigned department and doctor.

The application also supports text transcript entry through the interface for environments where browser speech recognition is unavailable.

## Project layout

```text
.
├── compose.yaml              # Docker Compose service
├── Dockerfile                # Production image build
├── server.ts                 # Express server and /api/tts endpoint
├── src/
│   ├── App.tsx               # Kiosk flow and state coordination
│   ├── components/           # Kiosk screens and reusable UI
│   ├── types/                # Shared TypeScript types
│   └── utils/                # Intake logic, translations, and speech
└── vite.config.ts            # Vite, React, and Tailwind configuration
```

## Available npm scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Build the client assets into `dist/`. |
| `npm start` | Start the Express server. Set `NODE_ENV=production` after building to serve the production assets. |
| `npm run lint` | Run the TypeScript compiler without emitting files. |

## Data and deployment notes

Patient details and token state are held in the current browser session; the project does not implement durable storage, authentication, or integration with a clinical system. Treat this repository as a prototype until those requirements are implemented and reviewed for the intended deployment environment.
