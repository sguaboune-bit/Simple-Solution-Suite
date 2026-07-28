import { Router } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import clientsRouter from "./clients";
import invoicesRouter from "./invoices";
import lineItemsRouter from "./lineItems";
import dashboardRouter from "./dashboard";

const router = Router();

router.use(healthRouter);
router.use(usersRouter);
router.use(clientsRouter);
router.use(invoicesRouter);
router.use(lineItemsRouter);
router.use(dashboardRouter);

export default router;
