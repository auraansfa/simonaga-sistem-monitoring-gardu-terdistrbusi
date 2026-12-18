const express = require("express");
const router = express.Router();
const controller = require("./pengukuran.controller");
const { validateCreate, validateUpdate } = require("./pengukuran.validation");

router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.post("/", validateCreate, controller.create);
router.put("/:id", validateUpdate, controller.update);
router.delete("/:id", controller.remove);

module.exports = router;
