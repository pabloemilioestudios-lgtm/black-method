const express = require("express");
const cors = require("cors");
const crypto = require("crypto");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// ===============================
// PAÍSES Y PREFIJOS
// ===============================

const countryPrefixes = {
  Venezuela: "58",
  "Estados Unidos": "1",
  Colombia: "57",
  México: "52",
  España: "34",
  Argentina: "54",
  Chile: "56",
  Perú: "51",
  Ecuador: "593",
  Bolivia: "591",
  Brasil: "55",
  Panamá: "507",
  Uruguay: "598",
  Paraguay: "595",
  "Costa Rica": "506",
  Guatemala: "502",
  Honduras: "504",
  Nicaragua: "505",
  "El Salvador": "503",
  Canadá: "1",
  Francia: "33",
  Italia: "39",
  Portugal: "351",
  Alemania: "49",
  "Reino Unido": "44"
};

// ===============================
// BASE TEMPORAL DE USUARIOS
// ===============================

const users = [];

// ===============================
// GENERADOR IDM
// ===============================

function generateIDM(country) {
  const prefix = countryPrefixes[country];

  if (!prefix) {
    throw new Error("País no válido");
  }

  // Black Number
  const blackNumber = Math.floor(Math.random() * 9) + 1;

  // Gray Number
  const grayNumber = Math.floor(Math.random() * 900) + 100;

  // White Number único
  let whiteNumber;

  do {
    whiteNumber = Math.floor(Math.random() * 900000) + 100000;
  } while (users.some(user => user.idm.endsWith(String(whiteNumber))));

  return `_${blackNumber}.${prefix}.${grayNumber}.${whiteNumber}`;
}

// ===============================
// ESTADO DEL SERVIDOR
// ===============================

app.get("/", (req, res) => {
  res.json({
    app: "Black Method",
    status: "online",
    version: "1.0.0"
  });
});

// ===============================
// PAÍSES
// ===============================

app.get("/api/countries", (req, res) => {
  res.json(countryPrefixes);
});

// ===============================
// REGISTRO
// ===============================

app.post("/api/register", (req, res) => {
  try {
    const {
      name,
      school,
      level,
      country,
      gradeScale,
      email,
      password
    } = req.body;

    if (
      !name ||
      !school ||
      !level ||
      !country ||
      !gradeScale ||
      !email ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Completa todos los campos."
      });
    }

    if (!countryPrefixes[country]) {
      return res.status(400).json({
        success: false,
        message: "País no válido."
      });
    }

    if (users.some(user => user.email === email.toLowerCase())) {
      return res.status(409).json({
        success: false,
        message: "Ese correo ya está registrado."
      });
    }

    const idm = generateIDM(country);

    const user = {
      id: crypto.randomUUID(),
      name,
      school,
      level,
      country,
      countryPrefix: `+${countryPrefixes[country]}`,
      gradeScale,
      email: email.toLowerCase(),
      password,
      idm,

      subjects: [],
      notebooks: [],
      focusSessions: [],
      academicHistory: [],

      settings: {
        language: "es",
        theme: "black",
        palette: "Black",
        profilePhoto: null
      }
    };

    users.push(user);

    res.status(201).json({
      success: true,
      message: "Cuenta creada correctamente.",
      user: {
        id: user.id,
        name: user.name,
        school: user.school,
        level: user.level,
        country: user.country,
        countryPrefix: user.countryPrefix,
        gradeScale: user.gradeScale,
        email: user.email,
        idm: user.idm,
        settings: user.settings
      }
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Error interno del servidor."
    });
  }
});

// ===============================
// LOGIN
// ===============================

app.post("/api/login", (req, res) => {
  const { email, password } = req.body;

  const user = users.find(
    user =>
      user.email === String(email).toLowerCase() &&
      user.password === password
  );

  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Correo o contraseña incorrectos."
    });
  }

  res.json({
    success: true,
    message: "Inicio de sesión correcto.",
    user: {
      id: user.id,
      name: user.name,
      school: user.school,
      level: user.level,
      country: user.country,
      countryPrefix: user.countryPrefix,
      gradeScale: user.gradeScale,
      email: user.email,
      idm: user.idm,
      settings: user.settings
    }
  });
});

// ===============================
// PERFIL
// ===============================

app.get("/api/user/:id", (req, res) => {
  const user = users.find(user => user.id === req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "Usuario no encontrado."
    });
  }

  res.json({
    success: true,
    user
  });
});

// ===============================
// HEALTH CHECK
// ===============================

app.get("/api/test", (req, res) => {
  res.json({
    success: true,
    message: "Black Method Backend funciona correctamente 🖤"
  });
});

// ===============================
// SERVIDOR
// ===============================

app.listen(PORT, () => {
  console.log(`Black Method Backend ejecutándose en el puerto ${PORT}`);
});
