const express = require("express");
const router = express.Router();

const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: "./uploads/posters",
  filename: (req, file, cb) => {
    cb(null, "poster_" + Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

router.post("/upload", upload.single("poster"), (req, res) => {
  if (!req.file) {
    return res.json({
      status: "error",
      message: "No file uploaded",
    });
  }

  const url = `http://192.168.0.110:3000/uploads/posters/${req.file.filename}`;

  res.json({
    status: "ok",
    url: url,
  });
});

router.get("/", async (req, res) => {
  const db = req.app.locals.db;
  const { query } = req.query;

  try {
    let sql = "SELECT id, title, description AS sinopsis, poster, genre FROM films";
    let params = [];

    if (query) {
      sql = "SELECT id, title, description AS sinopsis, poster, genre FROM films WHERE title LIKE ?";
      params = [`%${query}%`];
    }

    const [rows] = await db.query(sql, params);
    res.json({
      success: true,
      count: rows.length,
      films: rows
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Database error" });
  }
});

router.get("/:id", async (req, res) => {
  const db = req.app.locals.db;

  try {
    const [rows] = await db.query(
      "SELECT id, title, description AS sinopsis, poster, genre FROM films WHERE id = ?",
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Film tidak ditemukan" });
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Database error" });
  }
});

router.post("/", async (req, res) => {
  const db = req.app.locals.db;
  const { title, sinopsis, poster, genre } = req.body;

  try {
    const [result] = await db.query(
      "INSERT INTO films (title, description, poster, genre) VALUES (?, ?, ?, ?)",
      [title, sinopsis, poster, genre]
    );

    res.json({
      message: "Film berhasil ditambahkan",
      filmId: result.insertId
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Gagal menambah film" });
  }
});

router.put("/:id", async (req, res) => {
  const db = req.app.locals.db;
  const { title, sinopsis, poster, genre } = req.body;

  try {
    await db.query(
      "UPDATE films SET title=?, description=?, poster=?, genre=? WHERE id=?",
      [title, sinopsis, poster, genre, req.params.id]
    );

    res.json({ message: "Film berhasil diperbarui" });
  } catch (err) {
    res.status(500).json({ error: "Gagal update film" });
  }
});

router.delete("/:id", async (req, res) => {
  const db = req.app.locals.db;

  try {
    await db.query("DELETE FROM films WHERE id=?", [req.params.id]);
    res.json({ message: "Film berhasil dihapus" });
  } catch (err) {
    res.status(500).json({ error: "Gagal menghapus film" });
  }
});

module.exports = router;
