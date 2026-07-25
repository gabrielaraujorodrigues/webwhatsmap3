import { Router } from "express";
import { usersRouter } from "./users";
import { roomsRouter } from "./rooms";
import { messagesRouter } from "./messages";
import { marriagesRouter } from "./marriages";
import { invitesRouter } from "./invites";
import { statsRouter } from "./stats";
import { musicRouter } from "./music";
import { entryRouter } from "./entry";
import { gossipRouter } from "./gossip";
import healthRouter from "./health";

export const router = Router();

router.use(healthRouter);
router.use(usersRouter);
router.use(roomsRouter);
router.use(messagesRouter);
router.use(marriagesRouter);
router.use(invitesRouter);
router.use(statsRouter);
router.use(musicRouter);
router.use(entryRouter);
router.use(gossipRouter);
