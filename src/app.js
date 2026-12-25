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

// CORS CONFIGURATION
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Other middleware
app.use(express.json());
app.use(cookieParser());

// Parse Cookie headers and expose cookies on req.cookies.

app.use("/api/auth", AuthRouter);

app.use("/api/folder", folderRouter);

app.use('/api/folder/category', categoryRoutes);

app.use('/api/bookmarks', bookmarkRoutes);

app.use("/api/check", checkRoutes);

app.use("/api/profile", profileRoutes);

app.use("/api/search", searchRoutes);
module.exports = app;
