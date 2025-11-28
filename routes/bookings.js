const express = require("express");
const router = express.Router();

router.post("/", async (req, res) => {
  const db = req.app.locals.db;
  const { user_id, schedule_id, seats } = req.body;

  if (!user_id || !schedule_id || !Array.isArray(seats) || seats.length === 0) {
    return res.status(400).json({ error: "user_id, schedule_id and seats[] required" });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [schedRows] = await conn.query("SELECT price FROM schedules WHERE id = ? FOR UPDATE", [schedule_id]);
    if (schedRows.length === 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({ error: "Schedule not found" });
    }
    const seatPrice = schedRows[0].price || 0;

    const placeholders = seats.map(() => "?").join(",");
    const [existingSeats] = await conn.query(
      `SELECT id, seat_number, is_booked FROM seats WHERE schedule_id = ? AND seat_number IN (${placeholders}) FOR UPDATE`,
      [schedule_id, ...seats]
    );

    if (existingSeats.length !== seats.length) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({ error: "One or more seats not found" });
    }

    const already = existingSeats.find(s => s.is_booked);
    if (already) {
      await conn.rollback();
      conn.release();
      return res.status(409).json({ error: `Seat ${already.seat_number} already booked` });
    }

    const totalPrice = seatPrice * seats.length;
    const [bookingResult] = await conn.query(
      "INSERT INTO bookings (user_id, schedule_id, total_price) VALUES (?, ?, ?)",
      [user_id, schedule_id, totalPrice]
    );
    const bookingId = bookingResult.insertId;

    const seatUpdatePromises = [];
    const bookingSeatValues = [];

    for (const seatNum of seats) {
      seatUpdatePromises.push(conn.query(
        "UPDATE seats SET is_booked=TRUE, booked_by=? WHERE schedule_id=? AND seat_number=?",
        [user_id, schedule_id, seatNum]
      ));
      bookingSeatValues.push([bookingId, seatNum, seatPrice]);
    }

    if (bookingSeatValues.length > 0) {
      await conn.query("INSERT INTO booking_seats (booking_id, seat_number, price) VALUES ?", [bookingSeatValues]);
    }

    await Promise.all(seatUpdatePromises);

    await conn.commit();
    conn.release();

    res.json({ success: true, message: "Booking successful", booking_id: bookingId, total_price: totalPrice });
  } catch (err) {
    console.log(err);
    try { await conn.rollback(); } catch (e) {}
    conn.release();
    res.status(500).json({ error: "Failed to create booking" });
  }
});

router.post("/cancel", async (req, res) => {
  const db = req.app.locals.db;
  const { booking_id, user_id } = req.body;

  if (!booking_id || !user_id) return res.status(400).json({ error: "booking_id and user_id required" });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [bkRows] = await conn.query("SELECT id, user_id, schedule_id FROM bookings WHERE id = ? FOR UPDATE", [booking_id]);
    if (bkRows.length === 0) {
      await conn.rollback(); conn.release();
      return res.status(404).json({ error: "Booking not found" });
    }
    if (bkRows[0].user_id !== user_id) {
      await conn.rollback(); conn.release();
      return res.status(403).json({ error: "Not booking owner" });
    }

    const schedule_id = bkRows[0].schedule_id;

    const [seatRows] = await conn.query("SELECT seat_number FROM booking_seats WHERE booking_id = ?", [booking_id]);
    const seatNumbers = seatRows.map(r => r.seat_number);
    if (seatNumbers.length === 0) {
      await conn.query("DELETE FROM bookings WHERE id = ?", [booking_id]);
      await conn.commit(); conn.release();
      return res.json({ success: true, message: "Booking cancelled" });
    }

    const placeholders = seatNumbers.map(() => "?").join(",");
    await conn.query(`UPDATE seats SET is_booked=FALSE, booked_by=NULL WHERE schedule_id=? AND seat_number IN (${placeholders})`, [schedule_id, ...seatNumbers]);

    await conn.query("DELETE FROM booking_seats WHERE booking_id = ?", [booking_id]);
    await conn.query("DELETE FROM bookings WHERE id = ?", [booking_id]);

    await conn.commit(); conn.release();

    res.json({ success: true, message: "Booking cancelled and seats released" });
  } catch (err) {
    console.log(err);
    try { await conn.rollback(); } catch(e) {}
    conn.release();
    res.status(500).json({ error: "Failed to cancel booking" });
  }
});

router.get("/user/:user_id", async (req, res) => {
  const db = req.app.locals.db;
  try {
    const [rows] = await db.query(`
      SELECT b.id as booking_id, b.user_id, b.schedule_id, b.total_price, b.created_at,
             s.title as film_title, sch.date, sch.time
      FROM bookings b
      JOIN schedules sch ON b.schedule_id = sch.id
      JOIN films s ON sch.film_id = s.id
      WHERE b.user_id = ?
      ORDER BY b.created_at DESC
    `, [req.params.user_id]);

    res.json({ success: true, bookings: rows });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

router.get("/:booking_id", async (req, res) => {
  const db = req.app.locals.db;
  try {
    const [brows] = await db.query("SELECT * FROM bookings WHERE id = ?", [req.params.booking_id]);
    if (brows.length === 0) return res.status(404).json({ error: "Booking not found" });

    const [seatRows] = await db.query("SELECT seat_number, price FROM booking_seats WHERE booking_id = ?", [req.params.booking_id]);

    res.json({ success: true, booking: brows[0], seats: seatRows });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to fetch booking" });
  }
});

module.exports = router;
