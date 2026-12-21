# NordTranslate

NordTranslate is a browser-based English-to-Swedish PDF translator. The Gemini API key is kept on the server and is never sent to the browser.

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
- `GEMINI_MODEL`: Gemini model ID (default: `gemini-2.5-flash`)