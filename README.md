# NordTranslate

NordTranslate is a browser-based English-to-Swedish PDF translator. The Gemini API key is kept on the server and is never sent to the browser.

## Features

- Y-coordinate-based PDF paragraph reconstruction with cross-line de-hyphenation
- A generated two-page Swedish sustainability sample document
- Standard, formal, casual, technical, and academic tones
- Terminology/glossary constraints
- Page-by-page translation with progress, page tabs, re-translation, and sync scrolling
- Inline retry controls for transient translation errors
- Native print / Save PDF view with Swedish-friendly typography

## Run locally

1. Set a Gemini API key in a `.env` file:

   ```bash
   cp .env.example .env
   ```

   Then replace `GEMINI_API_KEY=replace-with-your-key` with your key.

   Alternatively, set the key in the shell:

   ```bash
   export GEMINI_API_KEY="your-api-key"
   ```

2. Start the app:

   ```bash
   npm start
   ```

3. Open `http://127.0.0.1:3000/`.

Optional environment variables:

- `PORT`: HTTP port (default: `3000`)
- `HOST`: listening host (default: `127.0.0.1`)
- `GEMINI_MODEL`: Gemini model ID (default: `gemini-3.5-flash-lite`)