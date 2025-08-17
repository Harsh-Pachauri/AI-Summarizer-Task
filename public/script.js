const $ = (id) => document.getElementById(id);
const statusEl = $("status");
const modelEl = $("modelUsed");
const emailStatusEl = $("emailStatus");

const transcriptEl = document.getElementById("transcript");
const charCountEl = document.getElementById("charCount");
const MAX_CHARS = 40000;

transcriptEl.addEventListener("input", () => {
  let val = transcriptEl.value;

  if (val.length > MAX_CHARS) {
    // cut off anything beyond 40k
    val = val.slice(0, MAX_CHARS);
    transcriptEl.value = val;
  }

  charCountEl.textContent = `${val.length} / ${MAX_CHARS}`;
});



$("file").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const text = await file.text();
  $("transcript").value = text;
});

$("btnSummarize").addEventListener("click", async () => {
  const prompt = $("prompt").value.trim();
  const transcript = $("transcript").value.trim();
  if (!prompt || !transcript) {
    statusEl.textContent = "Please provide both a prompt and transcript.";
    statusEl.className = "muted error";
    return;
  }
  statusEl.textContent = "Summarizing...";
  statusEl.className = "muted";

  try {
    const resp = await fetch("/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, transcript })
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data?.error || "Failed to summarize");

    $("summary").value = data.summary || "";
    modelEl.textContent = data.model ? `Model used: ${data.model}` : "";
    statusEl.textContent = "Done.";
    statusEl.className = "muted success";
  } catch (err) {
    statusEl.textContent = err?.message || "Something went wrong.";
    statusEl.className = "muted error";
  }
});

$("btnSend").addEventListener("click", async () => {
  const emails = $("emails").value.split(",").map(s => s.trim()).filter(Boolean);
  const summary = $("summary").value.trim();
  const subject = $("subject").value.trim() || "Meeting Summary";

  if (emails.length === 0) {
    emailStatusEl.textContent = "Enter at least one recipient email.";
    emailStatusEl.className = "muted error";
    return;
  }
  if (!summary) {
    emailStatusEl.textContent = "Summary is empty — generate or write one first.";
    emailStatusEl.className = "muted error";
    return;
  }

  emailStatusEl.textContent = "Sending...";
  emailStatusEl.className = "muted";

  // ✅ Demo mode (no backend)
  setTimeout(() => {
    emailStatusEl.textContent = `✅ Email would have been sent to: ${emails.join(", ")} (email sending disabled in demo).
    Right now, the app is already wired to use the Resend email service for actually sending emails. To send to anyone, a verified domain needs to be added in Resend.

In the current demo build, the backend endpoint (/api/send-email) is present in the repo but commented out. That’s why instead of actually sending, the demo just shows:



This way, the front-end logic and backend integration are already in place, and when the domain is verified with Resend, real emails can be sent immediately without changing the code much.`;
    emailStatusEl.className = "muted success";
  }, 800);

});


// $("btnSend").addEventListener("click", async () => {
//   const emails = $("emails").value.split(",").map(s => s.trim()).filter(Boolean);
//   const summary = $("summary").value.trim();
//   const subject = $("subject").value.trim() || "Meeting Summary";

//   if (emails.length === 0) {
//     emailStatusEl.textContent = "Enter at least one recipient email.";
//     emailStatusEl.className = "muted error";
//     return;
//   }
//   if (!summary) {
//     emailStatusEl.textContent = "Summary is empty — generate or write one first.";
//     emailStatusEl.className = "muted error";
//     return;
//   }

//   emailStatusEl.textContent = "Sending...";
//   emailStatusEl.className = "muted";

//   // naive HTML wrappper
//   const html = `
//     <div style="font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; line-height:1.5;">
//       <h2 style="margin-bottom:8px;">Meeting Summary</h2>
//       <pre style="white-space: pre-wrap;">${summary.replace(/[&<>]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]))}</pre>
//       <hr/>
//       <p style="font-size:12px;color:#555;">Sent via AI Meeting Summarizer</p>
//     </div>
//   `;

//   try {
//     const resp = await fetch("/api/send-email", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ to: emails, subject, html, text: summary })
//     });
//     const data = await resp.json();
//     if (!resp.ok) throw new Error(data?.error || "Failed to send email");

//     emailStatusEl.textContent = "Email sent successfully.";
//     emailStatusEl.className = "muted success";
//   } catch (err) {
//     emailStatusEl.textContent = err?.message || "Email failed.";
//     emailStatusEl.className = "muted error";
//   }
// });
