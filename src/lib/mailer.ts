import { Resend } from "resend";

interface ReminderEmailInput {
    to: string;
    clientName: string;
    vehicleBrand: string;
    vehicleModel: string;
    vehiclePlate: string;
    reminderType: string;
    dueDate: string;
    garageName: string;
    garagePhone: string;
    garageEmail: string;
}

export async function sendReminderEmail(input: ReminderEmailInput): Promise<{ success: boolean; error?: string }> {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
        return {
            success: false,
            error: "Clé API Resend manquante. Ajoutez RESEND_API_KEY dans votre fichier .env",
        };
    }

    const resend = new Resend(apiKey);
    const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
    const fromHeader = `${input.garageName} <${fromEmail}>`;

    const subject = `🔧 Rappel d'entretien — ${input.reminderType} pour votre ${input.vehicleBrand} ${input.vehicleModel}`;

    const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
        <div style="background: #1a1a1a; padding: 24px 32px; border-radius: 12px 12px 0 0;">
            <h1 style="color: #ffffff; margin: 0; font-size: 20px; font-weight: 700;">
                🚗 ${input.garageName}
            </h1>
            <p style="color: #9ca3af; margin: 4px 0 0; font-size: 12px;">Rappel d'entretien automobile</p>
        </div>

        <div style="padding: 32px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
            <p style="color: #374151; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
                Bonjour <strong>${input.clientName}</strong>,
            </p>

            <p style="color: #374151; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
                Nous vous rappelons qu'un entretien est prévu pour votre véhicule :
            </p>

            <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 10px; padding: 20px; margin-bottom: 24px;">
                <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td style="color: #6b7280; font-size: 13px; padding: 6px 0;">Véhicule</td>
                        <td style="color: #111827; font-size: 14px; font-weight: 600; padding: 6px 0; text-align: right;">
                            ${input.vehicleBrand} ${input.vehicleModel}
                        </td>
                    </tr>
                    <tr>
                        <td style="color: #6b7280; font-size: 13px; padding: 6px 0;">Immatriculation</td>
                        <td style="color: #111827; font-size: 14px; font-weight: 600; padding: 6px 0; text-align: right;">
                            ${input.vehiclePlate}
                        </td>
                    </tr>
                    <tr>
                        <td style="color: #6b7280; font-size: 13px; padding: 6px 0;">Type d'entretien</td>
                        <td style="color: #dc2626; font-size: 14px; font-weight: 700; padding: 6px 0; text-align: right;">
                            ${input.reminderType}
                        </td>
                    </tr>
                    <tr>
                        <td style="color: #6b7280; font-size: 13px; padding: 6px 0;">Date prévue</td>
                        <td style="color: #111827; font-size: 14px; font-weight: 600; padding: 6px 0; text-align: right;">
                            📅 ${input.dueDate}
                        </td>
                    </tr>
                </table>
            </div>

            <p style="color: #374151; font-size: 14px; line-height: 1.6; margin: 0 0 24px;">
                N'hésitez pas à nous contacter pour prendre rendez-vous ou pour toute question.
            </p>

            <div style="text-align: center; margin-bottom: 24px;">
                <a href="tel:${input.garagePhone}" style="display: inline-block; background: #111827; color: #fff; padding: 12px 28px; border-radius: 10px; text-decoration: none; font-size: 14px; font-weight: 600;">
                    📞 Appeler le garage
                </a>
            </div>

            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />

            <p style="color: #9ca3af; font-size: 11px; text-align: center; margin: 0;">
                ${input.garageName} — Tél : ${input.garagePhone} — ${input.garageEmail}<br/>
                Cet email est un rappel automatique envoyé par le système RV 69 CarOps.
            </p>
        </div>
    </div>
    `;

    try {
        const { error } = await resend.emails.send({
            from: fromHeader,
            to: [input.to],
            subject,
            html,
        });

        if (error) {
            console.error("[Resend] Erreur d'envoi :", error);

            // Handle Resend test mode (no verified domain)
            const msg = error.message || "";
            if (msg.includes("testing emails") || msg.includes("verify a domain")) {
                console.log("[Resend] Mode test détecté — email simulé dans la console.");
                console.log(`[Resend] Destinataire : ${input.to}`);
                console.log(`[Resend] Sujet : ${subject}`);
                return {
                    success: false,
                    error: `Mode test Resend : vous ne pouvez envoyer qu'à votre propre email. Vérifiez un domaine sur resend.com/domains pour envoyer à ${input.to}.`,
                };
            }

            return { success: false, error: msg || "Erreur Resend lors de l'envoi" };
        }

        return { success: true };
    } catch (error: any) {
        console.error("[Resend] Exception :", error?.message);
        return { success: false, error: error?.message || "Erreur inconnue lors de l'envoi avec Resend" };
    }
}
