const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json({ limit: "5mb" }));

const PORT = process.env.PORT || 3000;

// ============================================================
// BASE DE DATOS LOCAL
// ============================================================

const DATA_FILE = path.join(__dirname, "black-method-data.json");

let db = {
  users: []
};

function loadDatabase() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, "utf8");
      db = JSON.parse(data);

      if (!db.users) {
        db.users = [];
      }
    }
  } catch (error) {
    console.error("Error cargando base de datos:", error);
    db = { users: [] };
  }
}

function saveDatabase() {
  try {
    fs.writeFileSync(
      DATA_FILE,
      JSON.stringify(db, null, 2),
      "utf8"
    );
  } catch (error) {
    console.error("Error guardando base de datos:", error);
  }
}

loadDatabase();

// ============================================================
// PAÍSES
// ============================================================

const countryPrefixes = {
  "Venezuela": "58",
  "Estados Unidos": "1",
  "Colombia": "57",
  "México": "52",
  "España": "34",
  "Argentina": "54",
  "Chile": "56",
  "Perú": "51",
  "Ecuador": "593",
  "Bolivia": "591",
  "Brasil": "55",
  "Panamá": "507",
  "Uruguay": "598",
  "Paraguay": "595",
  "Costa Rica": "506",
  "Guatemala": "502",
  "Honduras": "504",
  "Nicaragua": "505",
  "El Salvador": "503",
  "Canadá": "1",
  "Francia": "33",
  "Italia": "39",
  "Portugal": "351",
  "Alemania": "49",
  "Reino Unido": "44",
  "Japón": "81",
  "China": "86",
  "Australia": "61",
  "India": "91",
  "Rusia": "7",
  "Corea del Sur": "82",
  "Turquía": "90",
  "Países Bajos": "31",
  "Bélgica": "32",
  "Suiza": "41",
  "Suecia": "46",
  "Noruega": "47",
  "Dinamarca": "45",
  "Finlandia": "358",
  "Irlanda": "353",
  "Nueva Zelanda": "64",
  "Sudáfrica": "27",
  "Marruecos": "212",
  "Egipto": "20",
  "Israel": "972"
};

// ============================================================
// PALETAS
// ============================================================

const palettes = [
  {
    id: "purple",
    name: "Épico Púrpura",
    primary: "#8b5cf6",
    secondary: "#6366f1"
  },
  {
    id: "ocean",
    name: "Océano Profundo",
    primary: "#3b82f6",
    secondary: "#06b6d4"
  },
  {
    id: "emerald",
    name: "Bosque Esmeralda",
    primary: "#22c55e",
    secondary: "#14b8a6"
  },
  {
    id: "gold",
    name: "Amanecer Dorado",
    primary: "#f59e0b",
    secondary: "#f97316"
  },
  {
    id: "pink",
    name: "Rosa Neón",
    primary: "#ec4899",
    secondary: "#f43f5e"
  },
  {
    id: "minimal",
    name: "Minimalista Oscuro",
    primary: "#94a3b8",
    secondary: "#64748b"
  },
  {
    id: "red",
    name: "Rojo Intenso",
    primary: "#ef4444",
    secondary: "#dc2626"
  },
  {
    id: "cyan",
    name: "Cian Digital",
    primary: "#06b6d4",
    secondary: "#3b82f6"
  },
  {
    id: "violet",
    name: "Violeta",
    primary: "#7c3aed",
    secondary: "#a855f7"
  },
  {
    id: "indigo",
    name: "Índigo",
    primary: "#4f46e5",
    secondary: "#6366f1"
  },
  {
    id: "lime",
    name: "Lima",
    primary: "#84cc16",
    secondary: "#22c55e"
  },
  {
    id: "teal",
    name: "Turquesa",
    primary: "#14b8a6",
    secondary: "#06b6d4"
  },
  {
    id: "orange",
    name: "Naranja",
    primary: "#f97316",
    secondary: "#f59e0b"
  },
  {
    id: "magenta",
    name: "Magenta",
    primary: "#d946ef",
    secondary: "#ec4899"
  },
  {
    id: "sky",
    name: "Cielo",
    primary: "#0ea5e9",
    secondary: "#38bdf8"
  },
  {
    id: "blue",
    name: "Azul",
    primary: "#2563eb",
    secondary: "#3b82f6"
  },
  {
    id: "green",
    name: "Verde",
    primary: "#16a34a",
    secondary: "#22c55e"
  },
  {
    id: "yellow",
    name: "Amarillo",
    primary: "#eab308",
    secondary: "#f59e0b"
  },
  {
    id: "rose",
    name: "Rosa",
    primary: "#f43f5e",
    secondary: "#fb7185"
  },
  {
    id: "lavender",
    name: "Lavanda",
    primary: "#a78bfa",
    secondary: "#c4b5fd"
  },
  {
    id: "aqua",
    name: "Aqua",
    primary: "#22d3ee",
    secondary: "#06b6d4"
  },
  {
    id: "forest",
    name: "Bosque",
    primary: "#15803d",
    secondary: "#166534"
  },
  {
    id: "midnight",
    name: "Medianoche",
    primary: "#334155",
    secondary: "#475569"
  },
  {
    id: "electric",
    name: "Eléctrico",
    primary: "#2563eb",
    secondary: "#7c3aed"
  },
  {
    id: "sunset",
    name: "Atardecer",
    primary: "#f97316",
    secondary: "#ec4899"
  },
  {
    id: "ice",
    name: "Hielo",
    primary: "#67e8f9",
    secondary: "#60a5fa"
  },
  {
    id: "ruby",
    name: "Rubí",
    primary: "#be123c",
    secondary: "#e11d48"
  },
  {
    id: "sapphire",
    name: "Zafiro",
    primary: "#1d4ed8",
    secondary: "#2563eb"
  },
  {
    id: "amethyst",
    name: "Amatista",
    primary: "#9333ea",
    secondary: "#7e22ce"
  },
  {
    id: "neon",
    name: "Neón",
    primary: "#a3e635",
    secondary: "#22d3ee"
  },
  {
    id: "monochrome",
    name: "Monocromático",
    primary: "#ffffff",
    secondary: "#a3a3a3"
  }
];

// ============================================================
// FUNCIONES AUXILIARES
// ============================================================

function createId() {
  return crypto.randomUUID();
}

function now() {
  return new Date().toISOString();
}

function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");

  const hash = crypto
    .scryptSync(password, salt, 64)
    .toString("hex");

  return `${salt}:${hash}`;
}

function verifyPassword(password, storedPassword) {
  try {
    const parts = String(storedPassword).split(":");

    if (parts.length !== 2) {
      return password === storedPassword;
    }

    const salt = parts[0];
    const originalHash = parts[1];

    const hash = crypto
      .scryptSync(password, salt, 64)
      .toString("hex");

    return crypto.timingSafeEqual(
      Buffer.from(hash, "hex"),
      Buffer.from(originalHash, "hex")
    );
  } catch {
    return false;
  }
}

function generateIDM(country) {
  const prefix = countryPrefixes[country];

  if (!prefix) {
    throw new Error("País no válido");
  }

  const blackNumber =
    Math.floor(Math.random() * 9) + 1;

  const grayNumber =
    Math.floor(Math.random() * 900) + 100;

  const characters =
    "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  let whiteNumber = "";

  do {
    whiteNumber = "";

    for (let i = 0; i < 5; i++) {
      whiteNumber +=
        characters[
          Math.floor(
            Math.random() * characters.length
          )
        ];
    }

  } while (
    db.users.some(
      user =>
        user.idm &&
        user.idm.endsWith(whiteNumber)
    )
  );

  return `_${blackNumber}.${prefix}.${grayNumber}.${whiteNumber}`;
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    school: user.school,
    level: user.level,
    country: user.country,
    countryPrefix: user.countryPrefix,
    gradeScale: user.gradeScale,
    email: user.email,
    idm: user.idm,
    settings: user.settings,
    subjects: user.subjects || [],
    notebooks: user.notebooks || [],
    focusSessions: user.focusSessions || [],
    academicHistory: user.academicHistory || []
  };
}

function findUser(userId) {
  return db.users.find(
    user => user.id === userId
  );
}

// ============================================================
// DATOS POR DEFECTO DE USUARIO
// ============================================================

function defaultSettings() {
  return {
    language: "es",
    theme: "dark",
    palette: "purple",

    timezone: "America/Caracas",

    dateFormat: "DD/MM/YYYY",
    timeFormat: "12",
    unitSystem: "metric",

    notifications: {
      general: true,
      tasks: true,
      focus: true,
      academic: true
    },

    profilePhoto: null,

    twoFactor: false
  };
}

// ============================================================
// SERVIDOR
// ============================================================

app.get("/", (req, res) => {
  res.json({
    app: "Black Method",
    status: "online",
    version: "2.0.0",
    message: "Black Method Backend funciona correctamente 🖤"
  });
});

// ============================================================
// HEALTH CHECK
// ============================================================

app.get("/api/test", (req, res) => {
  res.json({
    success: true,
    message: "Black Method Backend funciona correctamente 🖤",
    users: db.users.length
  });
});

// ============================================================
// PAÍSES
// ============================================================

app.get("/api/countries", (req, res) => {
  res.json(countryPrefixes);
});

// ============================================================
// PALETAS
// ============================================================

app.get("/api/palettes", (req, res) => {
  res.json({
    success: true,
    palettes
  });
});

// ============================================================
// REGISTRO
// ============================================================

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

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message:
          "La contraseña debe tener al menos 6 caracteres."
      });
    }

    const normalizedEmail =
      normalizeEmail(email);

    if (
      db.users.some(
        user =>
          user.email === normalizedEmail
      )
    ) {
      return res.status(409).json({
        success: false,
        message:
          "Ese correo ya está registrado."
      });
    }

    const user = {
      id: createId(),

      name: String(name).trim(),
      school: String(school).trim(),
      level: String(level).trim(),

      country,
      countryPrefix:
        `+${countryPrefixes[country]}`,

      gradeScale,

      email: normalizedEmail,

      password:
        hashPassword(String(password)),

      idm: generateIDM(country),

      createdAt: now(),
      updatedAt: now(),

      subjects: [],
      notebooks: [],
      focusSessions: [],
      academicHistory: [],

      settings: defaultSettings()
    };

    db.users.push(user);

    saveDatabase();

    res.status(201).json({
      success: true,
      message:
        "Cuenta creada correctamente.",
      user: publicUser(user)
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message:
        "Error interno del servidor."
    });
  }
});

// ============================================================
// LOGIN
// ============================================================

app.post("/api/login", (req, res) => {
  const {
    email,
    password
  } = req.body;

  const normalizedEmail =
    normalizeEmail(email);

  const user =
    db.users.find(
      user =>
        user.email ===
        normalizedEmail
    );

  if (
    !user ||
    !verifyPassword(
      String(password || ""),
      user.password
    )
  ) {
    return res.status(401).json({
      success: false,
      message:
        "Correo o contraseña incorrectos."
    });
  }

  res.json({
    success: true,
    message:
      "Inicio de sesión correcto.",
    user: publicUser(user)
  });
});

// ============================================================
// OBTENER USUARIO
// ============================================================

app.get("/api/user/:id", (req, res) => {
  const user =
    findUser(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message:
        "Usuario no encontrado."
    });
  }

  res.json({
    success: true,
    user: publicUser(user)
  });
});

// ============================================================
// ACTUALIZAR PERFIL
// ============================================================

app.put("/api/user/:id/profile", (req, res) => {
  const user =
    findUser(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message:
        "Usuario no encontrado."
    });
  }

  const {
    name,
    school,
    level
  } = req.body;

  if (name !== undefined) {
    user.name =
      String(name).trim();
  }

  if (school !== undefined) {
    user.school =
      String(school).trim();
  }

  if (level !== undefined) {
    user.level =
      String(level).trim();
  }

  user.updatedAt = now();

  saveDatabase();

  res.json({
    success: true,
    message:
      "Perfil actualizado.",
    user: publicUser(user)
  });
});

// ============================================================
// CONFIGURACIÓN
// ============================================================

app.get(
  "/api/user/:id/settings",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    res.json({
      success: true,
      settings:
        user.settings
    });
  }
);

app.put(
  "/api/user/:id/settings",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const allowedFields = [
      "language",
      "theme",
      "palette",
      "timezone",
      "dateFormat",
      "timeFormat",
      "unitSystem"
    ];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        user.settings[field] =
          req.body[field];
      }
    });

    if (
      req.body.notifications !==
      undefined
    ) {
      user.settings.notifications = {
        ...user.settings.notifications,
        ...req.body.notifications
      };
    }

    user.updatedAt = now();

    saveDatabase();

    res.json({
      success: true,
      message:
        "Configuración actualizada.",
      settings:
        user.settings
    });
  }
);

// ============================================================
// FOTO DE PERFIL
// ============================================================

app.put(
  "/api/user/:id/profile-photo",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const {
      photo
    } = req.body;

    if (!photo) {
      return res.status(400).json({
        success: false,
        message:
          "No se recibió ninguna fotografía."
      });
    }

    if (
      !String(photo).startsWith(
        "data:image/"
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "El archivo debe ser una imagen."
      });
    }

    if (
      String(photo).length >
      4_000_000
    ) {
      return res.status(413).json({
        success: false,
        message:
          "La fotografía es demasiado grande."
      });
    }

    user.settings.profilePhoto =
      photo;

    user.updatedAt = now();

    saveDatabase();

    res.json({
      success: true,
      message:
        "Foto de perfil actualizada.",
      profilePhoto:
        photo
    });
  }
);

// ============================================================
// ELIMINAR FOTO
// ============================================================

app.delete(
  "/api/user/:id/profile-photo",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    user.settings.profilePhoto =
      null;

    user.updatedAt = now();

    saveDatabase();

    res.json({
      success: true,
      message:
        "Foto de perfil eliminada."
    });
  }
);

// ============================================================
// CAMBIAR CONTRASEÑA
// ============================================================

app.put(
  "/api/user/:id/password",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const {
      currentPassword,
      newPassword
    } = req.body;

    if (
      !currentPassword ||
      !newPassword
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Completa todos los campos."
      });
    }

    if (
      !verifyPassword(
        String(currentPassword),
        user.password
      )
    ) {
      return res.status(401).json({
        success: false,
        message:
          "La contraseña actual es incorrecta."
      });
    }

    if (
      String(newPassword).length < 6
    ) {
      return res.status(400).json({
        success: false,
        message:
          "La nueva contraseña debe tener al menos 6 caracteres."
      });
    }

    user.password =
      hashPassword(
        String(newPassword)
      );

    user.updatedAt = now();

    saveDatabase();

    res.json({
      success: true,
      message:
        "Contraseña actualizada correctamente."
    });
  }
);

// ============================================================
// MATERIAS
// ============================================================

// Obtener materias
app.get(
  "/api/user/:id/subjects",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    res.json({
      success: true,
      subjects:
        user.subjects
    });
  }
);

// Crear materia
app.post(
  "/api/user/:id/subjects",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const {
      name,
      color,
      mode,
      description
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message:
          "La materia necesita un nombre."
      });
    }

    const subject = {
      id: createId(),

      name:
        String(name).trim(),

      color:
        color || "#8b5cf6",

      mode:
        mode || "normal",

      description:
        description || "",

      progress: 0,

      tasks: [],

      units: [],

      createdAt: now(),
      updatedAt: now()
    };

    user.subjects.push(subject);

    user.updatedAt = now();

    saveDatabase();

    res.status(201).json({
      success: true,
      message:
        "Materia creada correctamente.",
      subject
    });
  }
);

// Editar materia
app.put(
  "/api/user/:id/subjects/:subjectId",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const subject =
      user.subjects.find(
        item =>
          item.id ===
          req.params.subjectId
      );

    if (!subject) {
      return res.status(404).json({
        success: false,
        message:
          "Materia no encontrada."
      });
    }

    const {
      name,
      color,
      mode,
      description,
      progress
    } = req.body;

    if (name !== undefined) {
      subject.name =
        String(name).trim();
    }

    if (color !== undefined) {
      subject.color = color;
    }

    if (mode !== undefined) {
      subject.mode = mode;
    }

    if (description !== undefined) {
      subject.description =
        description;
    }

    if (progress !== undefined) {
      subject.progress =
        Math.max(
          0,
          Math.min(
            100,
            Number(progress)
          )
        );
    }

    subject.updatedAt = now();

    user.updatedAt = now();

    saveDatabase();

    res.json({
      success: true,
      message:
        "Materia actualizada.",
      subject
    });
  }
);

// Eliminar materia
app.delete(
  "/api/user/:id/subjects/:subjectId",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const index =
      user.subjects.findIndex(
        item =>
          item.id ===
          req.params.subjectId
      );

    if (index === -1) {
      return res.status(404).json({
        success: false,
        message:
          "Materia no encontrada."
      });
    }

    user.subjects.splice(
      index,
      1
    );

    user.updatedAt = now();

    saveDatabase();

    res.json({
      success: true,
      message:
        "Materia eliminada."
    });
  }
);

// ============================================================
// TAREAS
// ============================================================

// Crear tarea
app.post(
  "/api/user/:id/subjects/:subjectId/tasks",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const subject =
      user.subjects.find(
        item =>
          item.id ===
          req.params.subjectId
      );

    if (!subject) {
      return res.status(404).json({
        success: false,
        message:
          "Materia no encontrada."
      });
    }

    const {
      title,
      description,
      grade,
      dueDate
    } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        message:
          "La tarea necesita un nombre."
      });
    }

    const task = {
      id: createId(),

      title:
        String(title).trim(),

      description:
        description || "",

      grade:
        grade !== undefined
          ? Number(grade)
          : null,

      dueDate:
        dueDate || null,

      completed: false,

      createdAt: now(),
      updatedAt: now()
    };

    subject.tasks.push(task);

    user.updatedAt = now();

    saveDatabase();

    res.status(201).json({
      success: true,
      message:
        "Tarea creada.",
      task
    });
  }
);

// Actualizar tarea
app.put(
  "/api/user/:id/subjects/:subjectId/tasks/:taskId",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const subject =
      user.subjects.find(
        item =>
          item.id ===
          req.params.subjectId
      );

    if (!subject) {
      return res.status(404).json({
        success: false,
        message:
          "Materia no encontrada."
      });
    }

    const task =
      subject.tasks.find(
        item =>
          item.id ===
          req.params.taskId
      );

    if (!task) {
      return res.status(404).json({
        success: false,
        message:
          "Tarea no encontrada."
      });
    }

    const {
      title,
      description,
      grade,
      dueDate,
      completed
    } = req.body;

    if (title !== undefined) {
      task.title =
        String(title).trim();
    }

    if (description !== undefined) {
      task.description =
        description;
    }

    if (grade !== undefined) {
      task.grade =
        grade === null
          ? null
          : Number(grade);
    }

    if (dueDate !== undefined) {
      task.dueDate =
        dueDate;
    }

    if (completed !== undefined) {
      task.completed =
        Boolean(completed);
    }

    task.updatedAt = now();

    user.updatedAt = now();

    saveDatabase();

    res.json({
      success: true,
      message:
        "Tarea actualizada.",
      task
    });
  }
);

// Eliminar tarea
app.delete(
  "/api/user/:id/subjects/:subjectId/tasks/:taskId",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const subject =
      user.subjects.find(
        item =>
          item.id ===
          req.params.subjectId
      );

    if (!subject) {
      return res.status(404).json({
        success: false,
        message:
          "Materia no encontrada."
      });
    }

    const index =
      subject.tasks.findIndex(
        item =>
          item.id ===
          req.params.taskId
      );

    if (index === -1) {
      return res.status(404).json({
        success: false,
        message:
          "Tarea no encontrada."
      });
    }

    subject.tasks.splice(
      index,
      1
    );

    user.updatedAt = now();

    saveDatabase();

    res.json({
      success: true,
      message:
        "Tarea eliminada."
    });
  }
);

// ============================================================
// CUADERNOS
// ============================================================

// Obtener cuadernos
app.get(
  "/api/user/:id/notebooks",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    res.json({
      success: true,
      notebooks:
        user.notebooks
    });
  }
);

// Crear cuaderno
app.post(
  "/api/user/:id/notebooks",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const {
      name,
      subjectId
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message:
          "El cuaderno necesita un nombre."
      });
    }

    const notebook = {
      id: createId(),

      name:
        String(name).trim(),

      subjectId:
        subjectId || null,

      pages: [],

      createdAt: now(),
      updatedAt: now()
    };

    user.notebooks.push(
      notebook
    );

    user.updatedAt = now();

    saveDatabase();

    res.status(201).json({
      success: true,
      message:
        "Cuaderno creado.",
      notebook
    });
  }
);

// Actualizar cuaderno
app.put(
  "/api/user/:id/notebooks/:notebookId",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const notebook =
      user.notebooks.find(
        item =>
          item.id ===
          req.params.notebookId
      );

    if (!notebook) {
      return res.status(404).json({
        success: false,
        message:
          "Cuaderno no encontrado."
      });
    }

    if (req.body.name !== undefined) {
      notebook.name =
        String(req.body.name).trim();
    }

    if (
      req.body.subjectId !==
      undefined
    ) {
      notebook.subjectId =
        req.body.subjectId;
    }

    notebook.updatedAt = now();

    user.updatedAt = now();

    saveDatabase();

    res.json({
      success: true,
      message:
        "Cuaderno actualizado.",
      notebook
    });
  }
);

// Eliminar cuaderno
app.delete(
  "/api/user/:id/notebooks/:notebookId",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const index =
      user.notebooks.findIndex(
        item =>
          item.id ===
          req.params.notebookId
      );

    if (index === -1) {
      return res.status(404).json({
        success: false,
        message:
          "Cuaderno no encontrado."
      });
    }

    user.notebooks.splice(
      index,
      1
    );

    user.updatedAt = now();

    saveDatabase();

    res.json({
      success: true,
      message:
        "Cuaderno eliminado."
    });
  }
);

// ============================================================
// PÁGINAS DE CUADERNO
// ============================================================

// Crear página
app.post(
  "/api/user/:id/notebooks/:notebookId/pages",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const notebook =
      user.notebooks.find(
        item =>
          item.id ===
          req.params.notebookId
      );

    if (!notebook) {
      return res.status(404).json({
        success: false,
        message:
          "Cuaderno no encontrado."
      });
    }

    const page = {
      id: createId(),

      number:
        notebook.pages.length + 1,

      content:
        req.body.content || "",

      title:
        req.body.title || "",

      createdAt: now(),
      updatedAt: now()
    };

    notebook.pages.push(page);

    notebook.updatedAt = now();

    user.updatedAt = now();

    saveDatabase();

    res.status(201).json({
      success: true,
      message:
        "Página creada.",
      page
    });
  }
);

// Editar página
app.put(
  "/api/user/:id/notebooks/:notebookId/pages/:pageId",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const notebook =
      user.notebooks.find(
        item =>
          item.id ===
          req.params.notebookId
      );

    if (!notebook) {
      return res.status(404).json({
        success: false,
        message:
          "Cuaderno no encontrado."
      });
    }

    const page =
      notebook.pages.find(
        item =>
          item.id ===
          req.params.pageId
      );

    if (!page) {
      return res.status(404).json({
        success: false,
        message:
          "Página no encontrada."
      });
    }

    if (
      req.body.content !==
      undefined
    ) {
      page.content =
        req.body.content;
    }

    if (
      req.body.title !==
      undefined
    ) {
      page.title =
        req.body.title;
    }

    page.updatedAt = now();

    notebook.updatedAt = now();

    user.updatedAt = now();

    saveDatabase();

    res.json({
      success: true,
      message:
        "Página guardada.",
      page
    });
  }
);

// ============================================================
// FOCUS MODE
// ============================================================

// Obtener sesiones
app.get(
  "/api/user/:id/focus",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    res.json({
      success: true,
      sessions:
        user.focusSessions
    });
  }
);

// Crear sesión
app.post(
  "/api/user/:id/focus",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const {
      subjectId,
      minutes,
      completed,
      abandoned
    } = req.body;

    const session = {
      id: createId(),

      subjectId:
        subjectId || null,

      minutes:
        Number(minutes || 0),

      completed:
        Boolean(completed),

      abandoned:
        Boolean(abandoned),

      startedAt:
        req.body.startedAt ||
        now(),

      endedAt:
        req.body.endedAt ||
        now(),

      createdAt: now()
    };

    user.focusSessions.push(
      session
    );

    user.updatedAt = now();

    saveDatabase();

    res.status(201).json({
      success: true,
      message:
        "Sesión de Focus Mode guardada.",
      session
    });
  }
);

// ============================================================
// HISTORIAL ACADÉMICO
// ============================================================

// Obtener historial
app.get(
  "/api/user/:id/academic-history",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    res.json({
      success: true,
      history:
        user.academicHistory
    });
  }
);

// Crear año académico
app.post(
  "/api/user/:id/academic-history",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const {
      year,
      grade,
      institution,
      gpa,
      subjects
    } = req.body;

    const record = {
      id: createId(),

      year:
        year || "",

      grade:
        grade || "",

      institution:
        institution || "",

      gpa:
        gpa || "",

      subjects:
        Array.isArray(subjects)
          ? subjects
          : [],

      createdAt: now(),
      updatedAt: now()
    };

    user.academicHistory.push(
      record
    );

    user.updatedAt = now();

    saveDatabase();

    res.status(201).json({
      success: true,
      message:
        "Historial académico guardado.",
      record
    });
  }
);

// Actualizar año académico
app.put(
  "/api/user/:id/academic-history/:recordId",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const record =
      user.academicHistory.find(
        item =>
          item.id ===
          req.params.recordId
      );

    if (!record) {
      return res.status(404).json({
        success: false,
        message:
          "Registro no encontrado."
      });
    }

    const fields = [
      "year",
      "grade",
      "institution",
      "gpa",
      "subjects"
    ];

    fields.forEach(field => {
      if (
        req.body[field] !==
        undefined
      ) {
        record[field] =
          req.body[field];
      }
    });

    record.updatedAt = now();

    user.updatedAt = now();

    saveDatabase();

    res.json({
      success: true,
      message:
        "Historial actualizado.",
      record
    });
  }
);

// ============================================================
// DASHBOARD
// ============================================================

app.get(
  "/api/user/:id/dashboard",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const subjects =
      user.subjects || [];

    let totalTasks = 0;
    let completedTasks = 0;

    subjects.forEach(subject => {

      const tasks =
        subject.tasks || [];

      totalTasks +=
        tasks.length;

      completedTasks +=
        tasks.filter(
          task =>
            task.completed
        ).length;
    });

    let totalFocusMinutes = 0;

    (user.focusSessions || [])
      .forEach(session => {

        totalFocusMinutes +=
          Number(
            session.minutes || 0
          );
      });

    const averageProgress =
      subjects.length
        ? Math.round(
            subjects.reduce(
              (sum, subject) =>
                sum +
                Number(
                  subject.progress || 0
                ),
              0
            ) /
            subjects.length
          )
        : 0;

    res.json({
      success: true,

      dashboard: {
        progress:
          averageProgress,

        activeSubjects:
          subjects.length,

        pendingTasks:
          totalTasks -
          completedTasks,

        completedTasks,

        totalTasks,

        focusMinutes:
          totalFocusMinutes,

        focusHours:
          Math.floor(
            totalFocusMinutes / 60
          ),

        focusRemainingMinutes:
          totalFocusMinutes % 60,

        subjects
      }
    });
  }
);

// ============================================================
// ACTIVIDAD RECIENTE
// ============================================================

app.get(
  "/api/user/:id/activity",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    const activities = [];

    user.subjects.forEach(
      subject => {

        subject.tasks.forEach(
          task => {

            activities.push({
              id: task.id,
              type:
                task.completed
                  ? "task_completed"
                  : "task",
              title:
                task.title,
              subject:
                subject.name,
              date:
                task.updatedAt
            });
          }
        );
      }
    );

    user.focusSessions.forEach(
      session => {

        activities.push({
          id: session.id,
          type:
            "focus",
          title:
            "Sesión de Focus Mode",
          subject:
            session.subjectId,
          date:
            session.createdAt,
          minutes:
            session.minutes
        });
      }
    );

    activities.sort(
      (a, b) =>
        new Date(b.date) -
        new Date(a.date)
    );

    res.json({
      success: true,
      activities:
        activities.slice(0, 20)
    });
  }
);

// ============================================================
// EXPORTAR DATOS
// ============================================================

app.get(
  "/api/user/:id/export",
  (req, res) => {

    const user =
      findUser(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    res.json({
      success: true,

      data: {
        id: user.id,
        name: user.name,
        school: user.school,
        level: user.level,
        country: user.country,
        gradeScale:
          user.gradeScale,
        email: user.email,
        idm: user.idm,

        subjects:
          user.subjects,

        notebooks:
          user.notebooks,

        focusSessions:
          user.focusSessions,

        academicHistory:
          user.academicHistory,

        settings:
          user.settings,

        exportedAt:
          now()
      }
    });
  }
);

// ============================================================
// ELIMINAR CUENTA
// ============================================================

app.delete(
  "/api/user/:id",
  (req, res) => {

    const index =
      db.users.findIndex(
        user =>
          user.id ===
          req.params.id
      );

    if (index === -1) {
      return res.status(404).json({
        success: false,
        message:
          "Usuario no encontrado."
      });
    }

    db.users.splice(
      index,
      1
    );

    saveDatabase();

    res.json({
      success: true,
      message:
        "Cuenta eliminada correctamente."
    });
  }
);

// ============================================================
// ERROR 404
// ============================================================

app.use(
  (req, res) => {

    res.status(404).json({
      success: false,
      message:
        "Ruta no encontrada.",
      path:
        req.originalUrl
    });
  }
);

// ============================================================
// ERRORES GENERALES
// ============================================================

app.use(
  (error, req, res, next) => {

    console.error(
      "Error:",
      error
    );

    res.status(500).json({
      success: false,
      message:
        "Error interno del servidor."
    });
  }
);

// ============================================================
// INICIAR SERVIDOR
// ============================================================

app.listen(
  PORT,
  "0.0.0.0",
  () => {

    console.log(
      "=========================================="
    );

    console.log(
      "      BLACK METHOD BACKEND"
    );

    console.log(
      "=========================================="
    );

    console.log(
      `Servidor ejecutándose en puerto ${PORT}`
    );

    console.log(
      `Usuarios registrados: ${db.users.length}`
    );

    console.log(
      "Backend listo 🖤"
    );

    console.log(
      "=========================================="
    );
  }
);
