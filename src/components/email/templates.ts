const BRAND_COLOR = "#5ed29c";

const emailWrapper = (contentHtml: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CareerOS</title>
  <style>
    body {
      font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background-color: #0b100e;
      color: #d1d5db;
      padding: 40px 20px;
      margin: 0;
    }
    .container {
      max-width: 560px;
      margin: 0 auto;
      background-color: rgba(255, 255, 255, 0.01);
      border: 1px solid #1a2522;
      border-radius: 16px;
      padding: 32px;
      box-shadow: 0 4px 30px rgba(0, 0, 0, 0.4);
    }
    .title {
      color: #ffffff;
      font-size: 24px;
      font-weight: bold;
      margin: 0 0 16px 0;
    }
    .text {
      font-size: 14px;
      line-height: 1.6;
      color: #a3a3a3;
      margin: 0 0 20px 0;
    }
    .code-container {
      background-color: rgba(94, 210, 156, 0.05);
      border: 1px dashed rgba(94, 210, 156, 0.2);
      border-radius: 8px;
      padding: 16px;
      text-align: center;
      margin: 24px 0;
    }
    .code-text {
      font-size: 32px;
      font-weight: bold;
      letter-spacing: 4px;
      color: ${BRAND_COLOR};
      margin: 0;
    }
    .button {
      display: inline-block;
      background-color: ${BRAND_COLOR};
      color: #070b0a;
      font-weight: bold;
      font-size: 13px;
      text-decoration: none;
      border-radius: 8px;
      padding: 12px 24px;
      margin: 12px 0 24px 0;
      text-align: center;
    }
    .footer {
      font-size: 11px;
      color: #525252;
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
      CareerOS © 2026 · AI-Powered Candidate Optimization Systems
    </div>
  </div>
</body>
</html>
`;

export function getWelcomeEmailHtml(fullName: string): string {
  return emailWrapper(`
    <h1 class="title">Welcome to CareerOS</h1>
    <p class="text">Hi ${fullName},</p>
    <p class="text">
      We are thrilled to welcome you to CareerOS! You have unlocked your workspace console, placing premium career-matching architectures and automated diagnostic simulations at your command.
    </p>
    <p class="text">
      Here are the core features waiting in your dashboard:
    </p>
    <ul class="text">
      <li><strong>Resume Analyzer:</strong> Score your ATS readiness in real time.</li>
      <li><strong>Job Match Engine:</strong> Instantly map your profile alignment for open listings.</li>
      <li><strong>LinkedIn Optimizer:</strong> Calibrate and polish your professional footprint.</li>
      <li><strong>Application Tracker:</strong> Visualize and organize your pipelines seamlessly.</li>
    </ul>
    <div style="text-align: center;">
      <a href="http://localhost:3000/dashboard" class="button">
        Enter Your Console Workspace
      </a>
    </div>
    <p class="text" style="margin-top: 24px;">
      If you have any questions, our support logs are always open. Let's land that dream offer faster.
    </p>
  `);
}

export function getVerificationEmailHtml(code: string): string {
  return emailWrapper(`
    <h1 class="title">Verify Your Email Address</h1>
    <p class="text">
      Thank you for initiating your registration with CareerOS. Please enter the following 6-digit verification code to validate your account credentials and initialize your console session.
    </p>
    <div class="code-container">
      <h2 class="code-text">${code}</h2>
    </div>
    <p class="text">
      This verification code is valid for 15 minutes. If you did not request this session initialization, you can safely disregard this transmission.
    </p>
  `);
}

export function getResetPasswordEmailHtml(code: string): string {
  return emailWrapper(`
    <h1 class="title">Reset Your Password</h1>
    <p class="text">
      A credentials reset request was initiated for your CareerOS account. Enter the 6-digit verification code below to authorize the password configuration.
    </p>
    <div class="code-container">
      <h2 class="code-text">${code}</h2>
    </div>
    <p class="text">
      This code is valid for 10 minutes. If you did not initiate a password reset, please secure your credentials console immediately.
    </p>
  `);
}
