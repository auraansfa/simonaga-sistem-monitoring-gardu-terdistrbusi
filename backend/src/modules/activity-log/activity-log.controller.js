const prisma = require("../../config/prisma");

async function getActivityLog(req, res, next) {
  try {
    const limit = Number(req.query.limit) || 50;

    const logs = await prisma.activity_log.findMany({
      orderBy: { created_at: "desc" },
      take: limit,
    });

    res.json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
}

module.exports = { getActivityLog };
