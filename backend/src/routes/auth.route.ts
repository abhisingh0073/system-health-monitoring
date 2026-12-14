import { Router } from "express";
import { getCurrentUserController, userLoginController, userLogout, UserRegisterController } from "../controllers/user.controller";
import { authMiddleWare } from "../middleware/auth.middleware";
import { googleOAuthCallback, startGoogleOAuth } from "../controllers/google-oauth.controller";


const authRouter = Router();
authRouter.post("/register", UserRegisterController);
authRouter.post("/login", userLoginController);
authRouter.post("/logout", authMiddleWare, userLogout);
authRouter.get("/me", authMiddleWare, getCurrentUserController);

authRouter.get("/google", startGoogleOAuth);
authRouter.get("/google/callback", googleOAuthCallback);

export default authRouter;
