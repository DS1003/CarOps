import nodemailer from "nodemailer";
import { Resend } from "resend";

interface SendResetCodeParams {
    to: string;
    name: string;
    code: string;
}

export async function sendPasswordResetCode({
    to,
    name,
    code,
}: SendResetCodeParams): Promise<{ sentViaSmtp: boolean }> {
    const htmlContent = `
        <div style="font-family: Inter, Arial, sans-serif; background:#f7f8fa; padding:32px 16px;">
            <div style="max-width:480px; margin:0 auto; background:#ffffff; border-radius:16px; padding:32px; border:1px solid #e5e7eb;">
                <div style="margin-bottom:24px;">
                    <span style="font-size:20px; font-weight:900; color:#111827;">RV <span style="color:#E31B23;">69</span></span>
                </div>
                <h2 style="margin:0 0 8px; font-size:20px; color:#111827;">Réinitialisation du mot de passe</h2>
                <p style="margin:0 0 24px; font-size:14px; color:#6b7280; line-height:1.5;">
                    Bonjour <strong>${name}</strong>, utilisez le code ci-dessous pour définir un nouveau mot de passe :
                </p>
                <div style="background:#f3f4f6; border-radius:12px; padding:20px; text-align:center; margin-bottom:24px;">
                    <span style="font-size:32px; font-weight:800; letter-spacing:8px; color:#111827;">${code}</span>
                </div>
                <p style="margin:0; font-size:12px; color:#9ca3af; line-height:1.5;">
                    Ce code expire dans <strong>10 minutes</strong>. Si vous n'avez pas demandé cette réinitialisation, vous pouvez ignorer cet email en toute sécurité.
                </p>
            </div>
        </div>
    `;

    // 1. Utiliser Resend en priorité si configuré
    if (process.env.RESEND_API_KEY) {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
        const { error } = await resend.emails.send({
            from: `RV 69 <${fromEmail}>`,
            to: [to],
            subject: "RV 69 — Code de réinitialisation de mot de passe",
            html: htmlContent,
        });
        if (!error) {
            return { sentViaSmtp: true };
        }
        console.error("[Resend] Erreur lors de l'envoi du code de réinitialisation :", error);
    }

    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.SMTP_FROM || `"RV 69" <${user || "no-reply@rv69.sn"}>`;

    // 2. Fallback dev si ni Resend ni SMTP configuré dans .env
    if (!host || !user || !pass) {
        console.warn(
            `\n[MAIL DEV FALLBACK] Resend / SMTP non configuré dans .env.\n` +
            `→ Destinataire : ${to}\n` +
            `→ Code de réinitialisation : ${code} (valide 10 minutes)\n`
        );
        return { sentViaSmtp: false };
    }

    const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
    });

    await transporter.sendMail({
        from,
        to,
        subject: "RV 69 — Code de réinitialisation de mot de passe",
        text: `Bonjour ${name},\n\nVotre code de vérification RV 69 est : ${code}\n\nCe code est valable pendant 10 minutes.\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet email.`,
        html: htmlContent,
    });

    return { sentViaSmtp: true };
}
