import { OAuth2Client } from "google-auth-library";

const clientId = process.env.GOOGLE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
const redirectUrl = process.env.GOOGLE_CALLBACK_URL;


if(!clientId || !clientSecret || !redirectUrl){
    throw new Error(
        "Missing Google OAuth environment variables"
    );
}


export const googleOAuthClient = new OAuth2Client(clientId, clientSecret, redirectUrl);


export const googleOAuthScopes = ["openid", "email", "profile"];
