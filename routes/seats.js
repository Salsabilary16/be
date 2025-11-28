const express = require("express");
const router = express.Router();

router.get("/:schedule_id", async (req, res) => {
  const db = req.app.locals.db;
  try {
    const [rows] = await db.query(
      "SELECT id, schedule_id, seat_number, is_booked, booked_by FROM seats WHERE schedule_id = ? ORDER BY seat_number ASC",
      [req.params.schedule_id]
    );
    res.json({ success: true, seats: rows });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to get seats" });
  }
});

module.exports = router;
