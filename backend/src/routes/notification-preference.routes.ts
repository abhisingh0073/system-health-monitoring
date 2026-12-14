
import { Router } from "express";
import { getNotificationPreferencesController, updateNotificationPreferenceController } from "../controllers/notification-preference.controller";
import { authMiddleWare } from "../middleware/auth.middleware";


const notificationRouter = Router();


notificationRouter.get( "/preferences", authMiddleWare, getNotificationPreferencesController);
notificationRouter.put( "/preferences", authMiddleWare, updateNotificationPreferenceController);

export default notificationRouter;
