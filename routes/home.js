const express = require("express");
const router = express.Router();

router.get("/", async (req, res) => {
    const db = req.app.locals.db;
    const { userId } = req.query;

    if (!userId) {
        return res.status(400).json({ error: "userId diperlukan" });
    }

    try {
        const [result] = await db.query(
            "SELECT id, name, email FROM users WHERE id = ?",
            [userId]
        );

        if (result.length === 0) {
            return res.status(404).json({ error: "User tidak ditemukan" });
        }

        const user = result[0];

        const banners = [
            { id: 1, image: "https://placehold.co/600x200?text=Promo+1" },
            { id: 2, image: "https://placehold.co/600x200?text=Promo+2" }
        ];

        const movies = [
            { id: 1, title: "Screamboat", poster: "https://placehold.co/300x450?text=Screamboat" },
            { id: 2, title: "Ibu Tidak", poster: "https://placehold.co/300x450?text=Ibu+Tidak" },
            { id: 3, title: "Film 3", poster: "https://placehold.co/300x450?text=Film+3" }
        ];

        res.json({
            success: true,
            message: "Beranda berhasil dimuat",
            user,
            banners,
            movies
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Database error" });
    }
});

module.exports = router;
