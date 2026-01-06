const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const postRoutes = require("./routes/postRoutes");
const connectDb = require("./config/db");
const { connectRabbitMq } = require("./config/rabbitmq");
require("dotenv").config()

const app = express();
const port = 8000;

app.use(express.json());
app.use(
  cors({
    origin: "*",
  })
);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

connectDb();
connectRabbitMq().catch('rabbit warn :', console.warn)

app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);

app.listen(port, () => {
  console.log(`App listening at http://localhost:${port}`);
});
