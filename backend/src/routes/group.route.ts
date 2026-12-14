import { Router } from "express"
import { authMiddleWare } from "../middleware/auth.middleware";
import { addServerToGroupController, createGroupController, createGroupControllerForAddServer, deleteGroupController, getAvailableServerController, getGroupControllerDetail, getGroupsListController, removeServerFromGroupController, updateGroupDetailsController } from "../controllers/groups.controller";

const groupRouter = Router();

groupRouter.post("/create-server-group", authMiddleWare, createGroupController)
groupRouter.post("/create-server-group-for-addserver", authMiddleWare, createGroupControllerForAddServer);
groupRouter.get("/server-groups", authMiddleWare, getGroupsListController);
groupRouter.delete("/group-delete", authMiddleWare, deleteGroupController)
groupRouter.get("/:groupId/group-detail", authMiddleWare, getGroupControllerDetail);
groupRouter.put("/:groupId/update-group", authMiddleWare, updateGroupDetailsController);
groupRouter.get("/get-available-server", authMiddleWare, getAvailableServerController);
groupRouter.put("/:groupId/add-server", authMiddleWare, addServerToGroupController);
groupRouter.delete("/:groupId/remove-server", authMiddleWare, removeServerFromGroupController);

export default groupRouter;
