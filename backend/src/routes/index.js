const express = require("express");
const router = express.Router();
const garduRoutes = require("../modules/gardu/gardu.routes");

router.use("/gardu", garduRoutes);

module.exports = router;
