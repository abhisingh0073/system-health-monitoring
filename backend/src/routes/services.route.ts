import { Router } from "express";
import { getServerAllServicesController, postServicesController, updateServiceMonitoringController } from "../controllers/services.conroller";
import { authMiddleWare } from "../middleware/auth.middleware";
import { agentMiddleware } from "../middleware/agent.middleware";

const servicesRouter = Router();

servicesRouter.post("/", agentMiddleware, postServicesController);
servicesRouter.get("/:serverId/getAllServices", authMiddleWare, getServerAllServicesController);
servicesRouter.patch( "/:serverId/services/:serviceId/monitoring", authMiddleWare, updateServiceMonitoringController);

export default servicesRouter;