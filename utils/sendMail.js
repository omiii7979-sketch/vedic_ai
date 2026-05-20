const nodemailer = require("nodemailer");



const sendMail = async (email, subject, text, resetUrl = null, otp = null, name = "User") => {
  try {
    if (!process.env.SMTP_MAIL || !process.env.SMTP_PASSWORD) {
      console.warn("SMTP credentials missing");
      return;
    }

    // ✅ Create transporter (use either service OR host config)
    const transporter = nodemailer.createTransport({
      service: process.env.SMTP_SERVICE || "gmrrrq1   1`sail", // fallback gmail
      auth: {
        user: process.env.SMTP_MAIL,
        pass: process.env.SMTP_PASSWORD,
      },
    });

    // ✅ Dynamic Email HTML
    const html = `
    <div style="margin:0; padding:0; background-color:#0f172a; font-family: 'Segoe UI', Roboto, Arial, sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0"
              style="background:#111827; border-radius:24px; padding:40px; border:1px solid rgba(255,255,255,0.08);">

              <!-- Header -->
              <tr>
                <td align="center" style="padding-bottom:30px;">
                  <h2 style="color:#ffffff; margin:0; font-size:22px;">
                    🔐 ${otp ? "Verification Code" : "Password Reset"}
                  </h2>
                </td>
              </tr>

              <!-- Body -->
              <tr>
                <td>
                  <p style="color:#e5e7eb; font-size:16px; margin-bottom:10px;">
                    Hello ${name},
                  </p>

                  <p style="color:#9ca3af; font-size:15px; line-height:1.6; margin-bottom:25px;">
                    ${text}
                  </p>
                </td>
              </tr>

              <!-- OTP Section -->
              ${otp ? `
              <tr>
                <td align="center">
                  <div style="margin:25px 0; padding:20px; background:rgba(255,255,255,0.03); border-radius:16px;">
                    <p style="color:#9ca3af; font-size:12px; margin-bottom:10px; letter-spacing:1px;">
                      YOUR OTP CODE
                    </p>
                    <div style="font-size:36px; font-weight:700; color:#ffffff; letter-spacing:8px;">
                      ${otp}
                    </div>
                  </div>
                </td>
              </tr>
              ` : ""}

              <!-- Button Section -->
              ${resetUrl ? `
              <tr>
                <td align="center" style="padding:20px 0;">
                  <a href="${resetUrl}"
                    style="background:#6366f1;
                           color:#ffffff;
                           text-decoration:none;
                           padding:14px 32px;
                           border-radius:12px;
                           font-size:15px;
                           font-weight:600;
                           display:inline-block;">
                    Reset Password
                  </a>
                </td>
              </tr>

              <!-- Fallback link -->
              <tr>
                <td>
                  <p style="color:#6b7280; font-size:13px; text-align:center;">
                    If the button doesn’t work, use this link:
                  </p>
                  <p style="color:#a5b4fc; font-size:13px; word-break:break-all; text-align:center;">
                    ${resetUrl}
                  </p>
                </td>
              </tr>
              ` : ""}

              <!-- Footer -->
              <tr>
                <td>
                  <p style="color:#6b7280; font-size:12px; text-align:center; margin-top:30px;">
                    ${otp
        ? "This OTP is valid for 10–15 minutes."
        : "This link will expire in 60 minutes."}
                  </p>

                  <p style="color:#6b7280; font-size:12px; text-align:center;">
                    If you didn’t request this, you can safely ignore this email.
                  </p>

                  <hr style="border:none; border-top:1px solid rgba(255,255,255,0.05); margin:25px 0;" />

                  <p style="color:#4b5563; font-size:12px; text-align:center;">
                    © 2026 Ai Jotish. All rights reserved.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </div>
    `;

    // ✅ Mail options
    const mailOptions = {
      from: `"Ai Jotish" <${process.env.SMTP_MAIL}>`,
      to: email,
      subject: subject || (otp ? "Your OTP Code - Ai Jotish" : "Reset Your Password - Ai Jotish"),
      html,
    };

    // ✅ Send mail
    await transporter.sendMail(mailOptions);

    console.log("Email sent successfully to:", email);

  } catch (error) {
    console.error("Error sending mail:", error.message);
  }
};

module.exports = sendMail;