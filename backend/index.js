const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const MAX_INPUT_CHARS = 12000;
const MIN_INPUT_CHARS = 50;

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '1mb' }));
app.get('/health', (req, res) => res.json({ ok: true }));

function buildPrompt(text) {
    return `Summarize this webpage content in the exact format below.

SUMMARY:
- point 1
- point 2
- point 3

KEY INSIGHTS:
- insight 1
- insight 2

READING TIME: X min

Page content:
${text}`;
}

app.post('/summarize', async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';

    if (text.length < MIN_INPUT_CHARS) {
        return res.status(400).json({ error: 'Not enough content to summarize.' });
    }

    if (text.length > MAX_INPUT_CHARS) {
        return res.status(400).json({ error: `Content too large. Max ${MAX_INPUT_CHARS} characters.` });
    }

    if (!process.env.GROQ_API_KEY) {
        return res.status(500).json({ error: 'Backend API key is not configured.' });
    }

    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
            },
            body: JSON.stringify({
                model: 'llama-3.1-8b-instant',
                temperature: 0.3,
                messages: [
                    {
                        role: 'user',
                        content: buildPrompt(text)
                    }
                ]
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error?.message || `Groq API error (${response.status})`);
        }

        const summary = data?.choices?.[0]?.message?.content;
        if (!summary || typeof summary !== 'string') {
            throw new Error('Invalid summary payload from Groq.');
        }
        res.json({ summary });

    } catch (error) {
        const msg = (error?.message || '').toLowerCase();
        let clientError = error.message || 'AI failed to process';
        if (msg.includes('fetch failed')) {
            clientError = 'Backend could not reach Groq API. Check internet/firewall and try again.';
        } else if (msg.includes('timed out')) {
            clientError = 'Groq request timed out. Try again.';
        } else if (msg.includes('unauthorized') || msg.includes('401')) {
            clientError = 'Invalid GROQ_API_KEY. Update backend .env and restart server.';
        }
        console.error('Summarization error:', error.message);
        res.status(500).json({ error: clientError });
    }
});

app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
