// Next.js API route: Send team invitation email
import type { NextApiRequest, NextApiResponse } from "next";

type EmailRequest = {
  to: string;
  name: string;
  companyName: string;
  inviteUrl: string;
  adminName: string;
};

type EmailResponse = {
  success: boolean;
  message: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<EmailResponse>
) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method not allowed" });
  }

  const { to, name, companyName, inviteUrl, adminName } = req.body as EmailRequest;

  // Validate required fields
  if (!to || !name || !companyName || !inviteUrl) {
    return res.status(400).json({ success: false, message: "Missing required fields" });
  }

  try {
    // Check if Resend API key is configured
    const resendApiKey = process.env.RESEND_API_KEY;

    if (!resendApiKey) {
      // Email service not configured - return graceful message
      return res.status(200).json({
        success: false,
        message: "Email service not configured. Share the invitation link manually.",
      });
    }

    // Send email using Resend
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || "W&W Tracklit <onboarding@resend.dev>",
        to: [to],
        subject: `You're invited to join ${companyName} on W&W Tracklit`,
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                <h1 style="color: white; margin: 0; font-size: 28px;">W&W Tracklit</h1>
                <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Team Invitation</p>
              </div>
              
              <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
                <h2 style="color: #1f2937; margin-top: 0;">Hi ${name}! 👋</h2>
                
                <p style="font-size: 16px; color: #4b5563;">
                  ${adminName || "Your admin"} has invited you to join <strong>${companyName}</strong> on W&W Tracklit.
                </p>
                
                <p style="font-size: 16px; color: #4b5563;">
                  W&W Tracklit is a comprehensive geo-tagging and timesheet tracking application for managing team attendance, time tracking, and location-based check-ins.
                </p>
                
                <div style="text-align: center; margin: 35px 0;">
                  <a href="${inviteUrl}" 
                     style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                            color: white; 
                            padding: 14px 32px; 
                            text-decoration: none; 
                            border-radius: 8px; 
                            font-weight: 600; 
                            font-size: 16px;
                            display: inline-block;
                            box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                    Accept Invitation & Join Team
                  </a>
                </div>
                
                <div style="background: #f9fafb; border-left: 4px solid #667eea; padding: 15px; margin: 25px 0; border-radius: 4px;">
                  <p style="margin: 0; font-size: 14px; color: #6b7280;">
                    <strong>What you can do with W&W Tracklit:</strong>
                  </p>
                  <ul style="margin: 10px 0; padding-left: 20px; font-size: 14px; color: #6b7280;">
                    <li>Punch in/out with GPS location verification</li>
                    <li>Track timesheets and tasks</li>
                    <li>View attendance history and reports</li>
                    <li>Manage vendor and customer visits</li>
                  </ul>
                </div>
                
                <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">
                  If you have trouble clicking the button above, copy and paste this link into your browser:
                </p>
                <p style="font-size: 13px; color: #9ca3af; word-break: break-all; background: #f3f4f6; padding: 10px; border-radius: 4px;">
                  ${inviteUrl}
                </p>
                
                <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
                
                <p style="font-size: 13px; color: #9ca3af; margin: 0;">
                  This invitation was sent to <strong>${to}</strong>. If you weren't expecting this email, you can safely ignore it.
                </p>
              </div>
              
              <div style="text-align: center; padding: 20px; color: #9ca3af; font-size: 12px;">
                <p style="margin: 0;">© ${new Date().getFullYear()} W&W Tracklit. All rights reserved.</p>
              </div>
            </body>
          </html>
        `,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Resend API error:", data);
      return res.status(500).json({
        success: false,
        message: "Failed to send email. Please try again or share the link manually.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Invitation email sent successfully to ${to}`,
    });
  } catch (error) {
    console.error("Email sending error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to send email. Please share the invitation link manually.",
    });
  }
}