// GET /api/health — public. Says the server is up and which answer engine is active.

const express = require("express");

const router = express.Router();

router.get("/", (req, res) => {
  res.json({
    status: "ok",
    engine: "openrouter",
  });
});

module.exports = router;
