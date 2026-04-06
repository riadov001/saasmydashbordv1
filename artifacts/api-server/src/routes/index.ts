import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import dashboardRouter from "./dashboard";
import appsRouter from "./apps";
import tasksRouter from "./tasks";
import financeRouter from "./finance";
import resourcesRouter from "./resources";
import monitoringRouter from "./monitoring";
import risksRouter from "./risks";
import notificationsRouter from "./notifications";
import usersRouter from "./users";
import auditRouter from "./audit";
import emailSettingsRouter from "./email-settings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(dashboardRouter);
router.use(appsRouter);
router.use(tasksRouter);
router.use(financeRouter);
router.use(resourcesRouter);
router.use(monitoringRouter);
router.use(risksRouter);
router.use(notificationsRouter);
router.use(usersRouter);
router.use(auditRouter);
router.use('/email-settings', emailSettingsRouter);

export default router;
