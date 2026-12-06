import "./config/env.js";
import express from "express";
import cookieParser from "cookie-parser";
import { corsMiddleware } from "./config/cors.js";

import authRoute from "./routes/auth.route.js";
import testRoute from "./routes/test.route.js";
import userRoute from "./routes/user.route.js";
import postRoute from "./routes/post.route.js";
import savedPostsRoute from "./routes/savedPosts.route.js";
import contactRoute from "./routes/contact.route.js";
import chatRoute from "./routes/chat.route.js";
import messageRoute from "./routes/message.route.js";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.use(corsMiddleware);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRoute);
app.use("/api/users", userRoute);
app.use("/api/test", testRoute);
app.use("/api/posts", postRoute);
app.use("/api/saved-posts", savedPostsRoute);
app.use("/api/contact", contactRoute);
app.use("/api/chats", chatRoute);
app.use("/api/messages", messageRoute);

app.use(notFound);
app.use(errorHandler);

export default app;
