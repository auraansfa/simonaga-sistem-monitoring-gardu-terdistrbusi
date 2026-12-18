const express = require("express");
const router = express.Router();
const controller = require("./pengukuranSiang.controller");
const { validateCreate } = require("./pengukuranSiang.validation");

router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.post("/", validateCreate, controller.create);
router.put("/:id", controller.update);
router.delete("/:id", controller.remove);

module.exports = router;
