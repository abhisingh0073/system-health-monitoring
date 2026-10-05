import { Router } from "express";
import { completeAgentCommandController, failAgentCommandController, getAgentCommandController, getLatestAgentReleaseController, requestAgentUpdateController } from "../controllers/agentController";
import { authMiddleWare } from "../middleware/auth.middleware";
import { agentMiddleware } from "../middleware/agent.middleware";

const agentRouter = Router();

agentRouter.get("/releases/latest", authMiddleWare, getLatestAgentReleaseController);
agentRouter.post("/releases/update", authMiddleWare, requestAgentUpdateController);
agentRouter.get("/commands", agentMiddleware, getAgentCommandController);
agentRouter.post("/commands/:commandId/completed", agentMiddleware, completeAgentCommandController);
agentRouter.post("/commands/:commandId/failed", agentMiddleware, failAgentCommandController);
export default agentRouter;