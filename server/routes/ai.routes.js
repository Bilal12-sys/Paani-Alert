import { Router } from "express";
import { analyzePhoto } from "../controllers/ai.controller.js";
import { uploadPhoto } from "../middlewares/upload.middleware.js";

const Airouter = Router();

Airouter.post("/analyze", uploadPhoto.single("photo"), analyzePhoto);

export default Airouter
