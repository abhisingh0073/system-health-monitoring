import {Router} from 'express';
import { decommissionServerController, deleteServerController, exportConfigurationHistoryCsvController, exportConfigurationHistoryExcelController, getAlertSettingsController, getAllServersController, getConfigurationHistoryController, getServerAlertController, getServerByIdController, getServerGeneralSettingsController, getServerMetricsController, getServerStateController, registerServerController, updateAlertSettingsController, updateDisplayNameController, updateServerGeneralSettingsController } from '../controllers/server.controller';
import { getServerServicesController } from '../controllers/services.conroller';
import { authMiddleWare } from '../middleware/auth.middleware';
import { getAgentDiagnosticsController } from '../controllers/agentDiagnostics.controller';
import { cancelMaintenanceController, getMaintenanceController, scheduleMaintenanceController } from '../controllers/maintenanceController';

const serverRouter = Router();
// serverRouter.post('/register', authMiddleWare, registerServerController);
serverRouter.get("/", authMiddleWare,  getAllServersController);
serverRouter.get("/:id/metrics", authMiddleWare,  getServerMetricsController);
serverRouter.get("/:id/services", authMiddleWare,  getServerServicesController);
serverRouter.get("/:id/alerts", authMiddleWare, getServerAlertController)
serverRouter.get("/:id", authMiddleWare,  getServerByIdController);

serverRouter.put("/update/:id", authMiddleWare, updateDisplayNameController);
serverRouter.delete("/:serverId", authMiddleWare, deleteServerController);
serverRouter.put("/:serverId/decommission", authMiddleWare, decommissionServerController);
serverRouter.get("/:serverId/server-state", authMiddleWare, getServerStateController);

serverRouter.get("/:serverId/general-settings-metadata", authMiddleWare, getServerGeneralSettingsController);
serverRouter.put("/:serverId/general-settings-metadata", authMiddleWare, updateServerGeneralSettingsController);

serverRouter.get("/:serverId/alert-settings", authMiddleWare, getAlertSettingsController);
serverRouter.put("/:serverId/alert-settings", authMiddleWare, updateAlertSettingsController);

//getting diagnosticst
serverRouter.get("/:serverId/diagnostics", authMiddleWare, getAgentDiagnosticsController);


//server Maintenance settings
serverRouter.post("/:serverId/maintenance", authMiddleWare, scheduleMaintenanceController);
serverRouter.get("/:serverId/maintenance", authMiddleWare, getMaintenanceController);
serverRouter.delete("/:serverId/maintenance/:maintenanceId", authMiddleWare, cancelMaintenanceController);


//configuration of servers
serverRouter.get( "/:serverId/configuration-history", authMiddleWare, getConfigurationHistoryController);
serverRouter.get( "/:serverId/configuration-history/export/csv", authMiddleWare, exportConfigurationHistoryCsvController);
serverRouter.get( "/:serverId/configuration-history/export/excel", authMiddleWare, exportConfigurationHistoryExcelController);



export default serverRouter;