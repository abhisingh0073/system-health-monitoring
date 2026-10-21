import {Router} from 'express';
import { decommissionServerController, deleteServerController, getAllServersController, getServerAlertController, getServerByIdController, getServerMetricsController, registerServerController, updateDisplayNameController } from '../controllers/server.controller';
import { getServerServicesController } from '../controllers/services.conroller';
import { authMiddleWare } from '../middleware/auth.middleware';

const serverRouter = Router();
// serverRouter.post('/register', authMiddleWare, registerServerController);
serverRouter.get("/", authMiddleWare,  getAllServersController);
serverRouter.get("/:id/metrics", authMiddleWare,  getServerMetricsController);
serverRouter.get("/:id/services", authMiddleWare,  getServerServicesController);
serverRouter.get("/:id/alerts", authMiddleWare, getServerAlertController)
serverRouter.get("/:id", authMiddleWare,  getServerByIdController);

serverRouter.put("/update/:id", authMiddleWare, updateDisplayNameController);
serverRouter.delete("/:serverId", authMiddleWare, deleteServerController);
serverRouter.put("/:serverId/decommission", authMiddleWare, decommissionServerController)


export default serverRouter;