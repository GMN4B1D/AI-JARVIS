require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY; 

// 1. Chat using Pollinations (Free, No Key needed)
app.post('/api/chat', async (req, res) => {
    try {
        const response = await fetch('https://text.pollinations.ai/openai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'openai',
                messages: [{ role: 'user', content: req.body.message }]
            })
        });
        const data = await response.json();
        if (data.error) return res.status(500).json({ reply: "API Error." });
        res.json({ reply: data.choices[0].message.content });
    } catch (error) {
        res.status(500).json({ reply: "Server error." });
    }
});

// 2. Image Generation using Pollinations (Free, No Key needed)
app.post('/api/generate-image', async (req, res) => {
    const { prompt } = req.body;
    const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=512&height=512&nologo=true`;
    
    try {
        const response = await fetch(imageUrl);
        const buffer = await response.arrayBuffer();
        res.set('Content-Type', 'image/jpeg');
        res.send(Buffer.from(buffer));
    } catch (error) {
        res.status(500).send('Image generation failed.');
    }
});

// 3. Voice (TTS) using ELEVENLABS
app.post('/api/tts', async (req, res) => {
    const { text } = req.body;
    // Voice ID for 'Adam' (Deep Male Voice - Perfect for Jarvis)
    const voiceId = 'pNInz6obpgDQGcFmaJgB'; 
    
    try {
        const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
            method: 'POST',
            headers: {
                'Accept': 'audio/mpeg',
                'xi-api-key': ELEVENLABS_API_KEY,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                text: text,
                model_id: "eleven_multilingual_v2", // Supports Bengali and English
                voice_settings: { stability: 0.5, similarity_boost: 0.75 }
            })
        });

        if (!response.ok) throw new Error("ElevenLabs Error");
        
        const audioBuffer = await response.arrayBuffer();
        res.set('Content-Type', 'audio/mpeg');
        res.send(Buffer.from(audioBuffer));
    } catch (error) {
        console.error(error);
        res.status(500).send('TTS error.');
    }
});

// 4. Send Email
app.post('/api/send-email', async (req, res) => {
    const { senderEmail, senderPassword, to, subject, text } = req.body;
    try {
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: { user: senderEmail, pass: senderPassword },
        });
        await transporter.sendMail({ from: senderEmail, to, subject, text });
        res.json({ success: true, message: 'Email sent successfully!' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to send email.' });
    }
});

app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
