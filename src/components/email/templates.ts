const BRAND_COLOR = "#5ed29c";

const emailWrapper = (contentHtml: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Proxima</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background-color: #070b0a;
      color: #d1d5db;
      padding: 40px 20px;
      margin: 0;
    }
    .container {
      max-width: 560px;
      margin: 0 auto;
      background-color: #0c1311;
      border: 1px solid #1a2522;
      border-radius: 16px;
      padding: 32px;
    }
    .title {
      color: #ffffff;
      font-size: 22px;
      font-weight: 600;
      margin: 0 0 16px 0;
    }
    .text {
      font-size: 14px;
      line-height: 1.6;
      color: #a3a3a3;
      margin: 0 0 20px 0;
    }
    .code-container {
      background-color: rgba(94, 210, 156, 0.06);
      border: 1px solid rgba(94, 210, 156, 0.25);
      border-radius: 10px;
      padding: 16px;
      text-align: center;
      margin: 24px 0;
    }
    .code-text {
      font-size: 30px;
      font-weight: 600;
      letter-spacing: 5px;
      color: ${BRAND_COLOR};
      margin: 0;
    }
    .button {
      display: inline-block;
      background-color: ${BRAND_COLOR};
      color: #070b0a;
      font-weight: 600;
      font-size: 13px;
      text-decoration: none;
      border-radius: 8px;
      padding: 12px 24px;
      margin: 12px 0 24px 0;
    }
    .footer {
      font-size: 11px;
      color: #6b7280;
      text-align: center;
      margin-top: 32px;
      border-top: 1px solid #1a2522;
      padding-top: 20px;
    }
    ul {
      padding-left: 20px;
      margin: 0 0 20px 0;
    }
    li {
      margin-bottom: 8px;
    }
  </style>
</head>
<body>
  <div class="container">
    ${contentHtml}
    <div class="footer">
      Proxima © ${new Date().getFullYear()} · Career Intelligence Workspace
    </div>
  </div>
</body>
</html>
`;

export function getWelcomeEmailHtml(fullName: string): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return emailWrapper(`
    <h1 class="title">Welcome to Proxima</h1>
    <p class="text">Hi ${fullName},</p>
    <p class="text">
      Your Proxima workspace is ready. Here is what you can jump into right away:
    </p>
    <ul class="text">
      <li><strong>Resume Analyzer:</strong> Check ATS compatibility and improve bullet points.</li>
      <li><strong>Job Match:</strong> Compare your profile directly against target roles.</li>
      <li><strong>Interview Prep:</strong> Practice spoken answers, coding challenges, and system design.</li>
      <li><strong>Orbit Pipeline:</strong> Track every application, task, and hiring contact in one place.</li>
    </ul>
    <div style="text-align: center;">
      <a href="${appUrl}/dashboard" class="button">
        Open Workspace
      </a>
    </div>
    <p class="text" style="margin-top: 24px;">
      Good luck with your search.
    </p>
  `);
}

export function getVerificationEmailHtml(code: string): string {
  return emailWrapper(`
    <h1 class="title">Verify your email</h1>
    <p class="text">
      Enter this 6-digit code to finish setting up your Proxima account.
    </p>
    <div class="code-container">
      <h2 class="code-text">${code}</h2>
    </div>
    <p class="text">
      This code expires in 15 minutes. If you didn't request it, you can ignore this email.
    </p>
  `);
}

export function getResetPasswordEmailHtml(code: string): string {
  return emailWrapper(`
    <h1 class="title">Reset your password</h1>
    <p class="text">
      Enter this 6-digit code to reset your Proxima password.
    </p>
    <div class="code-container">
      <h2 class="code-text">${code}</h2>
    </div>
    <p class="text">
      This code expires in 10 minutes. If you didn't request a reset, you can safely ignore this message.
    </p>
  `);
}
