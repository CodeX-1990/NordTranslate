'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

function loadEnvFile() {
    const envPath = path.join(__dirname, '.env');
    if (!fs.existsSync(envPath)) return;

    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
        const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
        if (!match || process.env[match[1]] !== undefined) continue;

        let value = match[2].trim();
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
        }
        process.env[match[1]] = value;
    }
}

loadEnvFile();

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const root = __dirname;

const htmlPath = path.join(root, 'main.html');

function sendJson(response, statusCode, value) {
    const body = JSON.stringify(value);
    response.writeHead(statusCode, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
    });
    response.end(body);
}

async function readJson(request) {
    let body = '';
    for await (const chunk of request) {
        body += chunk;
        if (body.length > 300000) {
            throw new Error('Request is too large.');
        }
    }
    return JSON.parse(body || '{}');
}

function sleep(milliseconds) {
    return new Promise(resolve => setTimeout(resolve, milliseconds));
}

async function translate(text, tone, keepStructure) {
    if (!apiKey) {
        const error = new Error('GEMINI_API_KEY is not configured on the server.');
        error.statusCode = 503;
        throw error;
    }

    const toneInstructions = {
        standard: 'Use clear, natural, modern Swedish suitable for general readers.',
        formal: 'Use formal business Swedish (myndighetssvenska/formellt affärsspråk). Maintain a professional, authoritative tone.',
        casual: 'Use friendly, approachable, conversational Swedish.'
    };
    const structureInstruction = keepStructure
        ? 'Strictly preserve all original paragraph breaks, bullet points, numbering, and line breaks.'
        : 'You may adjust paragraph breaks for smoother Swedish readability.';
    const systemPrompt = `You are an expert English-to-Swedish translator. Translate the user's text accurately into idiomatic Swedish using proper Swedish characters (å, ä, ö, Å, Ä, Ö). ${toneInstructions[tone] || toneInstructions.standard} ${structureInstruction} Return ONLY the translated Swedish text with no introductory remarks, explanations, or quotes.`;

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const payload = {
        contents: [{ parts: [{ text }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] },
        generationConfig: { temperature: 0.2 }
    };

    const delays = [1000, 2000, 4000];
    for (let attempt = 0; attempt <= delays.length; attempt++) {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey
            },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            const result = await response.json();
            const translated = result.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim();
            if (!translated) throw new Error('The translation service returned an empty result.');
            return translated;
        }

        if (attempt < delays.length && (response.status === 429 || response.status >= 500)) {
            await sleep(delays[attempt]);
            continue;
        }

        const errorResult = await response.json().catch(() => ({}));
        const error = new Error(errorResult.error?.message || `Translation API error (${response.status})`);
        error.statusCode = response.status === 400 ? 400 : 502;
        throw error;
    }
}

const server = http.createServer(async (request, response) => {
    const requestUrl = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

    if (request.method === 'GET' && (requestUrl.pathname === '/' || requestUrl.pathname === '/main.html')) {
        fs.readFile(htmlPath, (error, data) => {
            if (error) {
                response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
                response.end('Unable to load main.html');
                return;
            }
            response.writeHead(200, {
                'Content-Type': 'text/html; charset=utf-8',
                'Cache-Control': 'no-cache',
                'X-Content-Type-Options': 'nosniff'
            });
            response.end(data);
        });
        return;
    }

    if (request.method === 'POST' && requestUrl.pathname === '/api/translate') {
        try {
            const { text, tone, keepStructure } = await readJson(request);
            if (typeof text !== 'string' || !text.trim()) {
                sendJson(response, 400, { error: 'Text is required.' });
                return;
            }
            if (text.length > 100000) {
                sendJson(response, 413, { error: 'Text exceeds the 100,000-character limit.' });
                return;
            }

            const allowedTones = ['standard', 'formal', 'casual'];
            const selectedTone = allowedTones.includes(tone) ? tone : 'standard';
            const translation = await translate(text, selectedTone, Boolean(keepStructure));
            sendJson(response, 200, { translation });
        } catch (error) {
            if (error instanceof SyntaxError) {
                sendJson(response, 400, { error: 'Invalid JSON request.' });
                return;
            }
            console.error('Translation error:', error);
            sendJson(response, error.statusCode || 500, {
                error: error.message || 'Unable to translate text.'
            });
        }
        return;
    }

    sendJson(response, 404, { error: 'Not found.' });
});

server.listen(port, host, () => {
    console.log(`NordTrans listening on http://${host}:${port}`);
    console.log(apiKey ? 'Gemini API key loaded.' : 'Warning: GEMINI_API_KEY is not set.');
});
