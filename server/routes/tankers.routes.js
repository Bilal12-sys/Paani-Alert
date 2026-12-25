import { Router } from "express";
import {
    createTankerRequest,
    deleteTankerRequest,
    getTankers,
    updateTankerStatus,
} from "../controllers/tankers.controller.js";

const Tankerouter = Router();

Tankerouter.get("/", getTankers);
Tankerouter.post("/", createTankerRequest);
Tankerouter.patch("/:id", updateTankerStatus);
Tankerouter.delete("/:id", deleteTankerRequest);

export default Tankerouter
