const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");

router.post("/register", async (req, res) => {
  const db = req.app.locals.db;

  try {
    const { name, email, password } = req.body;

    const [exist] = await db.query(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (exist.length > 0) {
      return res.status(409).json({ message: "Email sudah dipakai" });
    }

    const hash = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email, hash]
    );

    res.json({
      message: "Registrasi berhasil",
      userId: result.insertId,
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server Error" });
  }
});

router.post("/login", async (req, res) => {
  const db = req.app.locals.db;

  try {
    const { email, password } = req.body;

    const [rows] = await db.query(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: "Email atau password salah" });
    }

    const user = rows[0];

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ message: "Email atau password salah" });
    }

    res.json({
      message: "Login sukses",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server Error" });
  }
});

router.get("/users", async (req, res) => {
  const db = req.app.locals.db;

  try {
    const [rows] = await db.query(
      "SELECT id, name, email, role FROM users"
    );

    res.json(rows);

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server Error" });
  }
});

router.get("/users/:id", async (req, res) => {
  const db = req.app.locals.db;

  try {
    const [rows] = await db.query(
      "SELECT id, name, email, role FROM users WHERE id = ?",
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }

    res.json(rows[0]);

  } catch (err) {
    res.status(500).json({ message: "Server Error" });
  }
});

router.put("/users/:id", async (req, res) => {
  const db = req.app.locals.db;

  try {
    const { name, email, password, role } = req.body;

    let hash = null;
    let sql = "";
    let params = [];

    if (password) {
      hash = await bcrypt.hash(password, 10);
      sql = `
        UPDATE users 
        SET name=?, email=?, password_hash=?, role=?
        WHERE id=?
      `;
      params = [name, email, hash, role, req.params.id];
    } else {
      sql = `
        UPDATE users 
        SET name=?, email=?, role=?
        WHERE id=?
      `;
      params = [name, email, role, req.params.id];
    }

    await db.query(sql, params);

    res.json({ message: "User diperbarui" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server Error" });
  }
});

router.delete("/users/:id", async (req, res) => {
  const db = req.app.locals.db;

  try {
    await db.query("DELETE FROM users WHERE id=?", [req.params.id]);

    res.json({ message: "User dihapus" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server Error" });
  }
});

module.exports = router;
