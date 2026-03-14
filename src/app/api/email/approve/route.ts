import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(req: Request) {
  try {
    const {
      reporterName,
      reporterEmail,
      description,
      latitude,
      longitude,
      municipality,
      reportId,
      imageBase64
    } = await req.json();

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASS,
      },
    });

    console.log(`[Email API] Processing report: ${reportId}`);

    // Prepare attachment for image
    const attachments = [];
    if (imageBase64 && imageBase64.includes(",")) {
      try {
        const parts = imageBase64.split(",");
        const mimeType = parts[0].split(":")[1].split(";")[0];
        const base64Data = parts[1];
        const extension = mimeType.split("/")[1] || "png";

        console.log(`[Email API] Attaching image: type=${mimeType}, size=${(base64Data.length / 1024).toFixed(2)} KB`);

        attachments.push({
          filename: `report-${reportId}.${extension}`,
          content: Buffer.from(base64Data, 'base64'),
          cid: 'evidenceImage'
        });
      } catch (parseErr) {
        console.error("[Email API] Image parsing failed:", parseErr);
      }
    } else {
      console.log("[Email API] No image data found or invalid format");
    }

    const mailOptions = {
      from: process.env.GMAIL_USER,
      to: 'niyaskn65@gmail.com',
      subject: `CleanWatch — Report Approved: ${reportId}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #22c55e;">Report Verified & Approved!</h2>
          <p>A new report has been successfully verified by the CleanWatch Terminal.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
          <div style="background: #f9fafb; padding: 15px; border-radius: 8px;">
            <p><strong>Reporter:</strong> ${reporterName} (${reporterEmail})</p>
            <p><strong>Location:</strong> ${municipality || 'Remote'} [${latitude.toFixed(4)}, ${longitude.toFixed(4)}]</p>
            <p><strong>Description:</strong> ${description || 'No description provided.'}</p>
          </div>
          ${imageBase64 ? `
          <div style="margin-top: 20px; text-align: center;">
            <img src="cid:evidenceImage" style="max-width: 100%; border-radius: 12px; border: 4px solid #f3f4f6;" alt="Evidence" />
          </div>` : ''}
          <p style="margin-top: 20px; color: #6b7280; font-size: 12px;">This is an automated notification from the CleanWatch Civic Oversight System.</p>
        </div>
      `,
      attachments
    };

    await transporter.sendMail(mailOptions);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Email error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
