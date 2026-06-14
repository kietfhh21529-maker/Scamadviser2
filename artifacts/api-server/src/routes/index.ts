import { Router, type IRouter } from "express";
import healthRouter from "./health";
import scamcheckRouter from "./scamcheck";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/scamcheck", scamcheckRouter);

export default router;
