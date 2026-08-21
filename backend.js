const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    app: "Black Method",
    status: "online"
  });
});

app.get("/api/test", (req, res) => {
  res.json({
    success: true,
    message: "Black Method Backend funciona correctamente"
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Black Method Backend ejecutándose en el puerto ${PORT}`);
});
