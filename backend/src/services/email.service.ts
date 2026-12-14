import { FROM_EMAIL, resend } from "../config/resend";

interface SendEmailInput{
    to: string;
    subject: string;
    message: string;
}

export async function sendEmail({to, subject, message}: SendEmailInput){
    const {data, error} = await resend.emails.send(
        {
            from: FROM_EMAIL,
            to,
            subject,
            text: message,
        }
    );

    if(error){
        console.error("Resend email error:", error);
        throw new Error(error.message);
    }

    console.log("Email sent successfully:", data?.id);

    return data;
}
