const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
dotenv.config();

const connectDB = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

(async () => {
  try {

    const db = await connectDB();
    app.locals.db = db;

    const authRoutes = require("./routes/auth");
    const homeRoutes = require("./routes/home");
    const filmRoutes = require("./routes/film");
    const scheduleRoutes = require("./routes/schedule");
    const seatsRoutes = require("./routes/seats");
    const bookingsRoutes = require("./routes/bookings");

    app.use("/api/auth", authRoutes);
    app.use("/api/home", homeRoutes);
    app.use("/api/film", filmRoutes);
    app.use("/api/schedule", scheduleRoutes);
    app.use("/api/seats", seatsRoutes);
    app.use("/api/bookings", bookingsRoutes);

    app.get("/", (req, res) => {
      res.send("Backend berjalan dengan baik 🚀");
    });

    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => console.log("Server running on port", PORT));

  } catch (error) {
    console.error("Gagal menghubungkan database:", error);
    process.exit(1);
  }
})();
