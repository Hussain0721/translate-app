# Mithu Reply Coach — unga sondha app 💛

Idhu Muse ulla lock aana app illa. Idhu **unga own PWA**: neenga GitHub Pages-la host panni, iPhone home screen-la app madhuri add panni, **unga own API key** vechu use pannalam. Mithu pay service aanaalum, indha app unga kitta dhaan irukkum.

## Enna enna irukku?

- **Conversation label** — ovvoru conversation-kum separate label (example: "Client conversation", "Hindi chat", "Work discussion"). Saved lines andha label-keezha dhaan irukkum, context mix aagadhu.
- **Me / She** — unga draft line + maruvar reply. Type pannalam, illa 🎙️ voice-la Tanglish pesalam (ta-IN / en-IN / hi-IN select pannalam, text vandhadhum edit pannikalam).
- **Mode** — 😎 Playboy / 🌙 Poetic / 🔥 Attitude / 😊 Friendly.
- **Language** — Hindi (Hinglish) / English / Tanglish. Hindi illa English select panna, keezha **Tanglish meaning**-um varum.
- **Score + corrected line + Mithu oda 10/10 version** keezha, 📋 one-tap copy, 🔊 Kelunga voice button.
- **📸 Pic attachment** — chat screenshot illa photo. Andha oru request-ku mattum use aagum, save aagadhu. Pic phone-laye resize/compress aagum.
- **Saved lines + favourites ⭐** — unga phone browser-laye (localStorage) save aagum.
- **Offline shell** — app offline-um open aagum, saved lines paakkalam. Aana **AI reply generate panna internet must**.

Playboy mode use panna munaadi maruvar **18+** dhaan nu confirm pannanum. Maruvar no / no thanks sonna, Attitude mode classy self-respect closure dhaan tharum — insult illa, pressure illa, double text vendaam.

## Step 1: GitHub Pages-la host pannunga

1. Indha zip-a unzip pannunga. Ulla irukkura files ellame oru folder-la vechukonga: `index.html`, `styles.css`, `app.js`, `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png`, `.nojekyll`, `README.md`.
2. GitHub-la oru **pudhu public repository** create pannunga (example peru: `translate-app`).
3. Andha files ellathayum repo-oda **root**-la upload pannunga (zip-a upload pannaadhinga, unzip panna files-a upload pannunga). `.nojekyll` file-um serthu upload pannunga.
4. Repo-la **Settings → Pages** ponga. **Build and deployment**-la Source: **Deploy from a branch**, Branch: **main**, folder: **/ (root)** select panni Save pannunga.
5. Konja nerathula Pages unga app URL-a kaattum. Andha URL-a open panni app varudha nu check pannunga.

> ⚠️ **API key-a repo-la podaadhinga, commit pannaadhinga, yaarkittayum share pannaadhinga.** Key app-oda Settings-la mattum podanum.

## Step 2: iPhone-la app madhuri add pannunga

1. Unga GitHub Pages URL-a iPhone **Safari**-la open pannunga.
2. Keezha irukkura **Share** button-a tap pannunga.
3. **Add to Home Screen** select panni, **Add** tap pannunga.
4. Home screen-la **Mithu Coach** icon varum. Ini app madhuri open pannalam.

## Step 3: Unga own API key set pannunga

App-la **⚙️ Settings** open pannunga. Rendu provider irukku, edhu venalum use pannalam — oru company-kum lock illa:

- **Google Gemini** (default) — Google AI Studio-la API key create pannunga. Default model: `gemini-3.8-flash` (Settings-la change pannalam).
- **Groq** — Groq console-la API key create pannunga. Default vision model: `qwen/qwen3.8-27b` (Settings-la change pannalam). Pic attachment work aaga vision model dhaan thevai.

Key paste panni **💾 Save** pannunga, apram **🧪 Key test pannu** tap panni work aagudha nu check pannunga. Key-a **👁️ Show / 🙈 Hide** panni paakkalam, **🗑️ Key delete** panni eppo venalum remove pannalam.

### Key safety — idhu mukkiyam ⚠️

- Key **indha browser-oda localStorage-la mattum** save aagum. Code-layo, zip-layo, GitHub-layo key illa.
- **Free tier / quota eppo venalum maaralam.** Innaiku free irukkura alavu naalaiku maaralam; app adha nambi illa, unga key dhaan selavu decide pannum.
- Provider allow panna, key-a **restrict** panni vechukonga (example: unga app URL / referrer mattum, thevaiyaana API mattum).
- **Key-a yaarkittayum share pannaadhinga, GitHub-la commit pannaadhinga.** Screenshot-layum kaattaadhinga.
- Phone unlock panni indha browser/app open panna yaarukkum saved key access kidaikkalam. Phone lock strong-a vechukonga.
- Key leak aayiduchu nu sandhegam vandha, provider site-la andha key-a udane delete panni pudhu key create pannunga.

## Problem vandha?

App error-a Tanglish-laye sollum. Podhuva:

- **Key accept aagala** — Settings-la key correct-a, extra space illama paste pannirukeengala nu paarunga.
- **Quota mudinjiduchu** — konja neram wait pannunga, illa **vera provider** (Gemini ↔ Groq) try pannunga.
- **Network / CORS problem** — internet check pannunga; app-a GitHub Pages https URL-la irundhu open pannunga. Appayum varalana vera provider try pannunga.
- **Model name problem** — Settings-la model name provider site-la irukkura exact peru dhaana nu check pannunga, illa vera provider use pannunga.
- **Voice work aagala** — mic permission allow pannunga. iPhone-la Safari-la open panna voice nalla work aagum; illana type panniye kudunga.
- **Pic reply varala** — select panna model vision support pannudha nu paarunga; illana vera provider/model try pannunga.

## Privacy notes

- Me / She message-um pic-um neenga select panna provider (Gemini illa Groq) kitta dhaan reply generate panna pogum. Vera engayum pogadhu.
- Pic save aagadhu; saved lines-la pic illa.
- Saved lines, favourites, settings ellame unga browser-laye. Browser data clear panna adhu ellame delete aayidum.
- Aval photo pathi app respectful visible details mattum dhaan pesum (dress, pose, background, caption, work). Yaaru nu identify pannaadhu, sensitive vishayam guess pannaadhu.

## Files

| File | Enna |
|---|---|
| `index.html` | App screen |
| `styles.css` | Modern mobile design |
| `app.js` | Full logic (voice, pic, Gemini + Groq, saved lines) |
| `manifest.webmanifest` | Installable app details |
| `sw.js` | Offline app shell |
| `icon-192.png`, `icon-512.png` | App icon |
| `.nojekyll` | GitHub Pages correct-a serve panna |
| `README.md` | Indha guide |

V2-la edhavadhu change venumna, indha files-a edit panni marupadiyum GitHub-la upload pannina podhum. App unga sondham, Hussain 😎
