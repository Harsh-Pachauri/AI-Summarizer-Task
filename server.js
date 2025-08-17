import express from "express";
import fetch from "node-fetch";
import { Resend } from "resend";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// --- Basic middleware ---
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

// --- Health check ---
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

/**
 * POST /api/summarize
 * Body: { transcript: string, prompt: string }
 * Returns: { summary: string, model: string }
 */
app.post("/api/summarize", async (req, res) => {
  try {
    const { transcript, prompt } = req.body || {};
    if (!transcript || !prompt) {
      return res.status(400).json({ error: "Missing transcript or prompt" });
    }

    const GROQ_API_KEY = process.env.GROQ_API_KEY;
    if (!GROQ_API_KEY) {
      return res.status(500).json({ error: "Server missing GROQ_API_KEY" });
    }

    // You can swap models if you prefer a different one.
    const model = process.env.GROQ_MODEL || "llama-3.1-70b-versatile";

    const systemInstruction = `
You are an assistant that summarizes meeting transcripts according to a user-specified instruction.
- Follow the user's instruction PROMPT strictly.
- Ensure clear structure, headings, bullet points, and sections when appropriate.
- Extract action items (owner, task, due date if present), decisions, risks, and open questions when relevant.
- Keep names, dates, numbers accurate.
- Avoid inventing details not present in the transcript.
- Keep it concise and scannable.
`;

    const messages = [
      { role: "system", content: systemInstruction },
      { role: "user", content: `PROMPT:\n${prompt}\n\nTRANSCRIPT:\n${transcript}` }
    ];

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.2,
        max_tokens: 1200,
        stream: false
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Groq API error:", errText);
      return res.status(response.status).json({ error: "Groq API error", details: errText });
    }

    const data = await response.json();
    const summary = data?.choices?.[0]?.message?.content?.trim() || "";
    return res.json({ summary, model });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Unexpected server error" });
  }
});

/**
 * POST /api/send-email
 * Body: { to: string[], subject: string, html: string, text?: string }
 * Returns: { id: string }
 */

// app.post("/api/send-email", async (req, res) => {
//   try {
//     const { to, subject, html, text } = req.body || {};
//     if (!to || !Array.isArray(to) || to.length === 0) {
//       return res.status(400).json({ error: "Missing recipients (to[])" });
//     }
//     if (!subject || !html) {
//       return res.status(400).json({ error: "Missing subject or html" });
//     }

//     const RESEND_API_KEY = process.env.RESEND_API_KEY;
//     const FROM_EMAIL = process.env.FROM_EMAIL || "no-reply@example.com";

//     if (!RESEND_API_KEY) {
//       return res.status(500).json({ error: "Server missing RESEND_API_KEY" });
//     }

//     const resend = new Resend(RESEND_API_KEY);
//     const sendResp = await resend.emails.send({
//       from: FROM_EMAIL,
//       to,
//       subject,
//       html,
//       text: text ?? undefined
//     });

//     if (sendResp?.error) {
//       console.error("Resend error:", sendResp.error);
//       return res.status(500).json({ error: "Email send failed", details: sendResp.error });
//     }

//     return res.json({ id: sendResp?.data?.id || "ok" });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ error: "Unexpected server error" });
//   }
// });

app.post("/api/send-email", (req, res) => {
  const { recipients, subject, body } = req.body;

  console.log("📧 Mock Email Attempt:");
  console.log("To:", recipients);
  console.log("Subject:", subject);
  console.log("Body:", body);

  res.json({
    success: true,
    message: `✅ Email would have been sent to: recipient@example.com (email sending disabled in demo).
    Right now, the app is already wired to use the Resend email service for actually sending emails. To send to anyone, a verified domain needs to be added in Resend.

In the current demo build, the backend endpoint (/api/send-email) is present in the repo but commented out. That’s why instead of actually sending, the demo just shows:



This way, the front-end logic and backend integration are already in place, and when the domain is verified with Resend, real emails can be sent immediately without changing the code much.`,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server listening on http://localhost:${PORT}`);
});
