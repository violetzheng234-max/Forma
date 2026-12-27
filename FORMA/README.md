# FORMA

**A strength training app that runs in your browser.** Build a weekly plan, check your form with a camera or a saved clip, and track the weight and reps you complete.

<p align="center">
  <img src="docs/images/home.png" alt="Home screen with the latest squat score and today's training plan" width="30%">
  <img src="docs/images/form-lab.png" alt="Form Lab with a barbell squat and options for live video, a photo, or a clip" width="30%">
  <img src="docs/images/train.png" alt="Strength workout with four exercises, sets, reps, and rest intervals" width="30%">
</p>

[Quick start](#quick-start) · [Try a squat check](#try-a-squat-check) · [AI coach](#optional-ai-coach) · [Privacy](#privacy-and-data) · [License](#license)

## Quick start

Use **Node.js 24** and npm. Open a terminal in the project folder and run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite, usually [http://127.0.0.1:5173](http://127.0.0.1:5173). On Windows, you can also double-click **Start-FORMA.cmd** to install dependencies and open the app. Press **Ctrl+C** in the terminal to stop it.

You can get started without an account or an API key. Enter a display name, choose your equipment and training goals, and follow the setup prompts to generate your first plan.

## Try a squat check

1. Open **Form Lab** and select **Barbell Back Squat**.
2. Select **Video** and choose a short clip with your whole body in the frame. You can also use **Photo** or allow camera access in **Live** mode.
3. Review the form score, joint angles, and cues. Until you analyze your own movement, the screen shows a labeled example.
4. Open **Train** to log sets and reps. You can switch between pounds and kilograms in **Settings**.

The first analysis needs internet access to load MediaPipe and its pose model. Camera access requires localhost, a loopback address, or HTTPS. If the camera is unavailable, try a saved photo or video.

## Features

| Area | What you can do |
| --- | --- |
| Movement library | Explore 24 exercises with setup instructions, movement phases, and coaching cues. |
| Training plan | Choose a training schedule, adjust the equipment you have, and track sessions and personal records. |
| Form Lab | Use MediaPipe pose landmarks to estimate joint angles and review movement patterns in the browser. |
| Coach | Review local feedback or use DeepSeek for a detailed report and follow-up questions. |
| Arena | Try a 60-second form challenge. A second tab on the same origin can join through `BroadcastChannel`. |

Arena includes sample opponents and a demo leaderboard. It has no remote matchmaking service. Activity cards can show sample values before a workout or watch reading is available. Form scores and muscle estimates are training aids and should not be used for medical decisions.

## Optional AI coach

Copy [`.env.example`](.env.example) to `.env` in the project root. Set the variable below and restart the dev server.

```dotenv
DEEPSEEK_API_KEY=your_deepseek_api_key
```

Keep the key on the server. Never commit `.env` or prefix the key with `VITE_`. If the AI service is unavailable, the Coach page falls back to local feedback.

## Privacy and data

- **Camera and files.** The browser processes frames locally. The coach request does not include your photos or video.
- **Local storage.** FORMA saves your profile, plan, and training history under `forma.v1` in the current browser. A different browser, host, or port has separate storage. Clearing site data removes these records.
- **AI requests.** Opening Coach with a saved report automatically requests an analysis. When a server key is configured, the server forwards selected profile fields, exercise data, and form metrics to DeepSeek. Follow-up requests include the question and recent conversation context. Provider charges may apply.
- **External resources.** The app loads fonts from Google Fonts, MediaPipe runtime files from jsDelivr, and the pose model from Google Cloud Storage.

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run the local Vite server with the coach endpoint. |
| `npm run lint` | Check the source with Oxlint. |
| `npm run build` | Create a production build in `dist/`. |
| `npm run preview` | Preview the build locally. |

The app uses React 19, React Router, Vite, and MediaPipe Tasks Vision. Start with [the routes](src/App.jsx), [pose detection](src/lib/pose.js), [movement analysis](src/lib/biomechanics.js), or [plan generation](src/lib/plans.js).

### Deployment

The repository includes [Vercel routing](vercel.json) and a [server-side coach endpoint](api/coach.js). A static deployment needs a fallback to `index.html` for client-side routes and a separate server endpoint for AI features.

**Before enabling AI on a public site**, add authentication, request validation, and rate limits to `/api/coach`. The included proxy has no access controls. Anyone who can reach it could use your API quota. Leave the key unset for a public demo unless you have added those controls.

### Contributing

Open an issue with the browser, device, steps to reproduce, and expected behavior. For a pull request, include the result of `npm run build` and `npm run lint`. Use sample data in screenshots and omit personal training records and API keys.

## License

The source code and documentation are available under the [MIT License](LICENSE). The license does not grant rights to the FORMA name, logo, photos, illustrations, or screenshots. Third-party libraries, fonts, and model files retain their respective licenses.
