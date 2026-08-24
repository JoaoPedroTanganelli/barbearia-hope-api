require("dotenv").config();

const express = require("express");
const cors = require("cors");
const routes = require("./routes");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    app: "Barbearia Hope API",
    version: "2.0.0",
    status: "online",
    database: "disabled",
    message: "API running in Thunder Client test mode."
  });
});

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    database: "disabled",
    message: "Database connection is commented out for tests."
  });
});

app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT || 3000);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Barbearia Hope API running at http://localhost:${PORT}`);
  });
}

module.exports = app;
