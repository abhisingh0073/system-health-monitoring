import { Request, Response } from "express";
import { randomBytes } from "node:crypto";
import { googleOAuthClient, googleOAuthScopes } from "../config/google-oauth";
import { createGoogleUser, getUserByEmail, getUserByGoogleId } from "../services/user.service";
import { generateAccessToken } from "../lib/jwt";
import { resourceLimits } from "node:worker_threads";

const STATE_COOKIE = "google_oauth_state";
const STAET_MAX_AGE = 10*60*1000;

export function startGoogleOAuth(req: Request, res: Response): void{
    const state = randomBytes(32).toString("hex");

    res.cookie(STATE_COOKIE, state, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: STAET_MAX_AGE,
        path: "/api/auth/google",
    });


    const authorizationUrl = googleOAuthClient.generateAuthUrl({
        access_type: "online",
        scope: googleOAuthScopes,
        state,
        prompt: "select_account",
    });

    res.redirect(authorizationUrl);
}



function clearGoogleStateCookie(res: Response){
    res.clearCookie(STATE_COOKIE, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api/auth/google",
    });
}


function redirectToLogin(res: Response, error: string){
    const frontendUrl = process.env.FRONTEND_URL;

    if(!frontendUrl){
        res.status(500).send("Frontend URL is not configured");
        return;
    }

    res.redirect(`${frontendUrl}/login?oauth_error=${encodeURIComponent(error)}`);
}




export async function googleOAuthCallback(req: Request, res: Response): Promise<void>{
    const returnedState = typeof req.query.state === "string" ? req.query.state : null;

    const storedState = req.cookies?.[STATE_COOKIE];

    clearGoogleStateCookie(res);

    if(!returnedState || !storedState || returnedState !== storedState){
        redirectToLogin(res, "invalid_oauth_state");
        return;
    }


    if(req.query.error){
        redirectToLogin(res, "google_authorization_failed");
        return;
    }


    const code = typeof req.query.code === "string" ? req.query.code : null;

    if(!code){
        redirectToLogin(res, "missing_authorization_code");
        return;
    }

    try{
        const {tokens} = await googleOAuthClient.getToken(code);

        if(!tokens.id_token){
            redirectToLogin(res, "missing_google_id_token");
            return;
        }


        const ticket = await googleOAuthClient.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();

        if(!payload || !payload.sub || !payload.email || payload.email_verified !== true){
            redirectToLogin(res, "invalid_google_accont");
            return;
        }


        const googleId = payload.sub;
        const email = payload.email.trim().toLowerCase();
        const name = payload.name?.trim() || email;

        let user = await getUserByGoogleId(googleId);

        if(!user){
            const existingUser = await getUserByEmail(email);

            if(existingUser){

                redirectToLogin(res, "account_already_exists");
                return;
            }

                user = await createGoogleUser(name, email, googleId);


        }


        const accessToken = generateAccessToken(user.id);

        res.cookie("access_token", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000,
            path: "/",
        });

        const frontendUrl = process.env.FRONTEND_URL;

        if (!frontendUrl) {
            res.status(500).send("Frontend URL is not configured");
            return;
        }

        res.redirect(`${frontendUrl}/overview`);

    } catch (error) {
            console.error("Google OAuth callback error:", error);

            redirectToLogin(res, "google_authentication_failed");
        }
}
