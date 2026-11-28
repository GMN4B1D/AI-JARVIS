// server.js
require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Get API Key from Render Environment Variables
const GROQ_API_KEY = process.env.GROQ_API_KEY;

// 1. Function to communicate with Groq AI
async function askGroq(prompt) {
    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${GROQ_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'llama-3.1-8b-instant',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7,
            })
        });
        const data = await response.json();
        
        if (data.error) {
            console.error("Groq API Error:", data.error);
            return "Sorry, there is an issue with the API Key.";
        }
        
        return data.choices[0].message.content;
    } catch (error) {
        console.error("Groq Fetch Error:", error);
        return "Sorry, I cannot answer right now.";
    }
}

// 2. Chat Endpoint
app.post('/api/chat', async (req, res) => {
    try {
        const userMessage = req.body.message;
        const aiReply = await askGroq(userMessage);
        res.json({ reply: aiReply });
    } catch (error) {
        console.error(error);
        res.status(500).json({ reply: 'Server error occurred.' });
    }
});

// 3. Send Email Endpoint
app.post('/api/send-email', async (req, res) => {
    const { senderEmail, senderPassword, to, subject, text } = req.body;
    try {
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: senderEmail,
                pass: senderPassword,
            },
        });
        
        await transporter.sendMail({
            from: senderEmail,
            to: to,
            subject: subject,
            text: text,
        });
        
        res.json({ success: true, message: 'Email sent successfully!' });
    } catch (error) {
        console.error("Email Error:", error);
        res.status(500).json({ success: false, message: 'Failed to send email. Please check your App Password.' });
    }
});

// 4. Serve Frontend (index.html)
app.use(express.static(path.join(__dirname, 'public')));

// 5. Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port: ${PORT}`);
});
