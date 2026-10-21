import { Router } from "express";
import { getCurrentUserController, userLoginController, userLogout, UserRegisterController } from "../controllers/user.controller";
import { authMiddleWare } from "../middleware/auth.middleware";


const authRouter = Router();
authRouter.post("/register", UserRegisterController);
authRouter.post("/login", userLoginController);
authRouter.post("/logout", authMiddleWare, userLogout);
authRouter.get("/me", authMiddleWare, getCurrentUserController);

export default authRouter;