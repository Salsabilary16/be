const express = require("express");
const router = express.Router();

router.get("/", async (req, res) => {
  const db = req.app.locals.db;
  try {
    const [rows] = await db.query(`
      SELECT schedules.*, films.title 
      FROM schedules 
      JOIN films ON schedules.film_id = films.id
      ORDER BY schedules.date, schedules.time
    `);
    res.json({ success: true, schedules: rows });
  } catch (err) {
    console.log("GET ALL SCHEDULE ERROR:", err.sqlMessage || err);
    res.status(500).json({ error: err.sqlMessage || "Database error" });
  }
});

router.get("/film/:film_id", async (req, res) => {
  const db = req.app.locals.db;
  try {
    const [rows] = await db.query(`
      SELECT schedules.*, films.title 
      FROM schedules 
      JOIN films ON schedules.film_id = films.id
      WHERE film_id = ?
      ORDER BY schedules.date, schedules.time
    `, [req.params.film_id]);

    res.json({ success: true, schedules: rows });
  } catch (err) {
    console.log("GET SCHEDULE BY FILM ERROR:", err.sqlMessage || err);
    res.status(500).json({ error: err.sqlMessage || "Database error" });
  }
});

router.get("/:id", async (req, res) => {
  const db = req.app.locals.db;
  try {
    const [rows] = await db.query(
      "SELECT * FROM schedules WHERE id = ?", 
      [req.params.id]
    );

    if (rows.length === 0)
      return res.status(404).json({ error: "Schedule not found" });

    res.json({ success: true, schedule: rows[0] });
  } catch (err) {
    console.log("GET SCHEDULE ERROR:", err.sqlMessage || err);
    res.status(500).json({ error: err.sqlMessage || "Database error" });
  }
});

router.post("/", async (req, res) => {
  const db = req.app.locals.db;

  const {
    film_id,
    studio_id = null,
    date,
    time,
    price = 0,
    rows = ["A", "B", "C", "D"],
    seatsPerRow = 10
  } = req.body;

  if (!film_id || !date || !time) {
    return res.status(400).json({ error: "film_id, date, time required" });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO schedules (film_id, studio_id, date, time, price)
       VALUES (?, ?, ?, ?, ?)`,
      [film_id, studio_id, date, time, price]
    );

    const scheduleId = result.insertId;

    const seatValues = [];
    rows.forEach(row => {
      for (let i = 1; i <= seatsPerRow; i++) {
        seatValues.push([scheduleId, `${row}${i}`]);
      }
    });

    if (seatValues.length > 0) {
      await db.query(
        "INSERT INTO seats (schedule_id, seat_number) VALUES ?",
        [seatValues]
      );
    }

    res.json({
      success: true,
      message: "Schedule created and seats generated",
      schedule_id: scheduleId
    });

  } catch (err) {
    console.log("CREATE SCHEDULE ERROR:", err.sqlMessage || err);
    res.status(500).json({
      error: err.sqlMessage || "Failed to create schedule"
    });
  }
});

router.put("/:id", async (req, res) => {
  const db = req.app.locals.db;
  const { film_id, studio_id = null, date, time, price = 0 } = req.body;

  try {
    await db.query(
      `UPDATE schedules 
       SET film_id=?, studio_id=?, date=?, time=?, price=? 
       WHERE id=?`,
      [film_id, studio_id, date, time, price, req.params.id]
    );

    res.json({ success: true, message: "Schedule updated" });

  } catch (err) {
    console.log("UPDATE SCHEDULE ERROR:", err.sqlMessage || err);
    res.status(500).json({
      error: err.sqlMessage || "Failed to update schedule"
    });
  }
});

router.delete("/:id", async (req, res) => {
  const db = req.app.locals.db;

  try {
    await db.query("DELETE FROM schedules WHERE id=?", [req.params.id]);

    res.json({ success: true, message: "Schedule deleted" });

  } catch (err) {
    console.log("DELETE SCHEDULE ERROR:", err.sqlMessage || err);
    res.status(500).json({
      error: err.sqlMessage || "Failed to delete schedule"
    });
  }
});

module.exports = router;
