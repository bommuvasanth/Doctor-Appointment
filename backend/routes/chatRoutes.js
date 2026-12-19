import express from 'express';

const router = express.Router();

const SYSTEM_INSTRUCTION = `You are a helpful AI assistant for the HealthCare Doctor Appointment System.
Answer user questions concisely and politely about:
- How to register/login as a Patient (User) or Doctor
- Finding approved doctors, viewing consultation fees (doctor fee + admin commission)
- Booking appointments from available slots (no double booking)
- Viewing prescriptions and notifications (booking + 1 day, 1 hour, 15 min reminders + completion)
- Cancellation & rescheduling rules: no cancel/reschedule within 24 hours of booking or less than 24 hours before the appointment start time
- Missed/unavailable slots: after the slot end time passes, users can click "Move to next available slot" and confirm to reschedule
- Doctor approval process and certificate uploads
Do not diagnose medical conditions; advise users to consult a qualified doctor for medical advice.`;

router.post('/', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      success: false,
      message: 'AI chatbot is not configured. Add GEMINI_API_KEY to the root .env file.',
    });
  }

  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!message) {
    return res.status(400).json({ success: false, message: 'Message is required.' });
  }
  if (message.length > 2000) {
    return res.status(400).json({ success: false, message: 'Message is too long (max 2000 characters).' });
  }

  const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
  const contents = rawHistory
    .filter((item) => item && typeof item.text === 'string' && (item.role === 'user' || item.role === 'model'))
    .map((item) => ({
      role: item.role,
      parts: [{ text: item.text.slice(0, 2000) }],
    }));

  contents.push({
    role: 'user',
    parts: [{ text: message }],
  });

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      const errorMsg = data?.error?.message || 'Failed to get response from Gemini API.';
      console.error('Gemini API error:', errorMsg);
      return res.status(502).json({ success: false, message: errorMsg });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text)
        .filter(Boolean)
        .join('\n') || 'Sorry, I could not generate a response.';

    return res.json({ success: true, data: { reply } });
  } catch (error) {
    console.error('Chat route error:', error);
    return res.status(500).json({ success: false, message: 'Unable to reach AI service right now.' });
  }
});

export default router;
