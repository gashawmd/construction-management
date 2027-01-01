import { Router } from "express";
import { router as identity } from "./shared/identity-access/routes";
import { router as projects } from "./modules/projects/routes";
import { router as tasks } from "./modules/tasks-schedule/routes";
import { router as workforce } from "./modules/workforce/routes";
import { router as allocation } from "./modules/workforce-allocation/routes";
import { router as procurement } from "./modules/material-procurement/routes";
import { router as progress } from "./modules/progress-delay-change/routes";
import { router as risks } from "./modules/risks-corrective-actions/routes";
import { router as reports } from "./modules/reports-dashboard/routes";

// Each module owns its full paths inside its own router.
export const routes = Router();
routes.use(identity, projects, tasks, workforce, allocation, procurement, progress, risks, reports);
