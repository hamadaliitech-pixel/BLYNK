const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const folderRouter = require("./routes/App.routes.js");
const AuthRouter = require("./routes/auth.routes.js");
const categoryRoutes = require("./routes/Category.routes.js");
const bookmarkRoutes = require("./routes/Bookmark.routes.js");
const checkRoutes = require("./routes/check.routes.js");
const profileRoutes = require("./routes/profile.routes.js");
const searchRoutes = require("./routes/Search.routes.js");

require("dotenv").config();

const app = express();

app.get("/api/status", (req, res) => {
  res.json({
    status: "online",
    message: "LYNK backend is reachable",
    port: process.env.PORT
  });
});

const allowedOrigins = [
  "http://localhost:5173",
  "https://lynk20.vercel.app",
  "https://lynk2.vercel.app",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/api/auth", AuthRouter);
app.use("/api/folder", folderRouter);
app.use("/api/folder/category", categoryRoutes);
app.use("/api/bookmarks", bookmarkRoutes);
app.use("/api/check", checkRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/search", searchRoutes);

module.exports = app;
