const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json({ limit: "5mb" }));

const PORT = process.env.PORT || 3000;

// ======================================================
// BASE DE DATOS
// ======================================================

const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "database.json");

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

let db = {
    users: [],
    subjects: [],
    tasks: [],
    notebooks: [],
    focusSessions: [],
    academicHistory: [],
    activities: []
};

function loadDatabase() {
    try {
        if (fs.existsSync(DB_FILE)) {
            const raw = fs.readFileSync(DB_FILE, "utf8");

            if (raw.trim()) {
                const saved = JSON.parse(raw);

                db = {
                    users: saved.users || [],
                    subjects: saved.subjects || [],
                    tasks: saved.tasks || [],
                    notebooks: saved.notebooks || [],
                    focusSessions: saved.focusSessions || [],
                    academicHistory: saved.academicHistory || [],
                    activities: saved.activities || []
                };
            }
        }
    } catch (error) {
        console.error("Error cargando base de datos:", error);
    }
}

function saveDatabase() {
    try {
        fs.writeFileSync(
            DB_FILE,
            JSON.stringify(db, null, 2),
            "utf8"
        );
    } catch (error) {
        console.error("Error guardando base de datos:", error);
    }
}

loadDatabase();

// ======================================================
// PAÍSES
// ======================================================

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
    "Reino Unido": "44"
};

// ======================================================
// UTILIDADES
// ======================================================

function id() {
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
    return crypto
        .createHash("sha256")
        .update(String(password))
        .digest("hex");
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

    let whiteNumber;

    do {
        whiteNumber =
            Math.floor(Math.random() * 900000) + 100000;
    } while (
        db.users.some(user =>
            user.idm &&
            user.idm.endsWith(String(whiteNumber))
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
        settings: user.settings
    };
}

function getUser(userId) {
    return db.users.find(
        user => user.id === userId
    );
}

function requireUser(req, res) {
    const userId =
        req.headers["x-user-id"] ||
        req.body.userId ||
        req.query.userId;

    if (!userId) {
        res.status(401).json({
            success: false,
            message: "Usuario no identificado."
        });

        return null;
    }

    const user = getUser(userId);

    if (!user) {
        res.status(401).json({
            success: false,
            message: "Usuario no encontrado."
        });

        return null;
    }

    return user;
}

function addActivity(userId, type, title, description = "") {
    const activity = {
        id: id(),
        userId,
        type,
        title,
        description,
        createdAt: now()
    };

    db.activities.unshift(activity);

    // Mantener solo las últimas 100 actividades por usuario
    const userActivities =
        db.activities.filter(
            item => item.userId === userId
        );

    if (userActivities.length > 100) {
        const remove =
            userActivities.slice(100);

        remove.forEach(item => {
            const index =
                db.activities.findIndex(
                    x => x.id === item.id
                );

            if (index !== -1) {
                db.activities.splice(index, 1);
            }
        });
    }

    saveDatabase();

    return activity;
}

// ======================================================
// ROOT
// ======================================================

app.get("/", (req, res) => {
    res.json({
        app: "Black Method",
        status: "online",
        version: "2.0.0",
        database: true,
        message: "Black Method Backend funciona correctamente 🖤"
    });
});

// ======================================================
// HEALTH CHECK
// ======================================================

app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "Black Method Backend funciona correctamente 🖤",
        time: now()
    });
});

// ======================================================
// PAÍSES
// ======================================================

app.get("/api/countries", (req, res) => {
    res.json(countryPrefixes);
});

// ======================================================
// REGISTRO
// ======================================================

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

        if (String(password).length < 4) {
            return res.status(400).json({
                success: false,
                message: "La contraseña debe tener al menos 4 caracteres."
            });
        }

        const normalizedEmail =
            normalizeEmail(email);

        const exists =
            db.users.some(
                user => user.email === normalizedEmail
            );

        if (exists) {
            return res.status(409).json({
                success: false,
                message: "Ese correo ya está registrado."
            });
        }

        const user = {
            id: id(),
            name: String(name).trim(),
            school: String(school).trim(),
            level,
            country,
            countryPrefix:
                `+${countryPrefixes[country]}`,
            gradeScale,
            email: normalizedEmail,

            passwordHash:
                hashPassword(password),

            idm: generateIDM(country),

            createdAt: now(),

            settings: {
                language: "es",
                theme: "black",
                palette: "Aurora",
                profilePhoto: null
            }
        };

        db.users.push(user);

        saveDatabase();

        addActivity(
            user.id,
            "account",
            "Cuenta creada",
            "Bienvenido a Black Method"
        );

        return res.status(201).json({
            success: true,
            message: "Cuenta creada correctamente.",
            user: publicUser(user)
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Error interno del servidor."
        });
    }
});

// ======================================================
// LOGIN
// ======================================================

app.post("/api/login", (req, res) => {
    try {
        const {
            email,
            password
        } = req.body;

        const normalizedEmail =
            normalizeEmail(email);

        const passwordHash =
            hashPassword(password);

        const user =
            db.users.find(
                item =>
                    item.email === normalizedEmail &&
                    item.passwordHash === passwordHash
            );

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Correo o contraseña incorrectos."
            });
        }

        addActivity(
            user.id,
            "login",
            "Inicio de sesión",
            "Se inició sesión en Black Method"
        );

        return res.json({
            success: true,
            message: "Inicio de sesión correcto.",
            user: publicUser(user)
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Error interno del servidor."
        });
    }
});

// ======================================================
// PERFIL
// ======================================================

app.get("/api/user/:id", (req, res) => {
    const user =
        getUser(req.params.id);

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "Usuario no encontrado."
        });
    }

    res.json({
        success: true,
        user: publicUser(user)
    });
});

// ======================================================
// DASHBOARD
// ======================================================

app.get("/api/dashboard", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const subjects =
        db.subjects.filter(
            subject =>
                subject.userId === user.id
        );

    const tasks =
        db.tasks.filter(
            task =>
                task.userId === user.id
        );

    const completedTasks =
        tasks.filter(
            task => task.completed
        );

    const pendingTasks =
        tasks.filter(
            task => !task.completed
        );

    const sessions =
        db.focusSessions.filter(
            session =>
                session.userId === user.id
        );

    const totalFocusSeconds =
        sessions.reduce(
            (total, session) =>
                total + (session.durationSeconds || 0),
            0
        );

    const progress =
        tasks.length === 0
            ? 0
            : Math.round(
                (completedTasks.length /
                    tasks.length) * 100
            );

    const recentActivities =
        db.activities
            .filter(
                activity =>
                    activity.userId === user.id
            )
            .slice(0, 10);

    res.json({
        success: true,

        user: publicUser(user),

        statistics: {
            progress,
            subjects: subjects.length,
            pendingTasks: pendingTasks.length,
            completedTasks: completedTasks.length,
            focusSeconds: totalFocusSeconds
        },

        subjects,

        recentActivities
    });
});

// ======================================================
// MATERIAS
// ======================================================

// OBTENER MATERIAS

app.get("/api/subjects", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const subjects =
        db.subjects.filter(
            subject =>
                subject.userId === user.id
        );

    res.json({
        success: true,
        subjects
    });
});

// CREAR MATERIA

app.post("/api/subjects", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const {
        name,
        color,
        icon,
        mode
    } = req.body;

    if (!name || !String(name).trim()) {
        return res.status(400).json({
            success: false,
            message: "Escribe el nombre de la materia."
        });
    }

    const subject = {
        id: id(),
        userId: user.id,
        name: String(name).trim(),
        color: color || "#6c63ff",
        icon: icon || "📚",
        mode: mode || "normal",

        progress: 0,

        units: [],
        tasksCount: 0,
        completedTasks: 0,

        createdAt: now(),
        updatedAt: now()
    };

    db.subjects.push(subject);

    saveDatabase();

    addActivity(
        user.id,
        "subject",
        "Nueva materia",
        subject.name
    );

    res.status(201).json({
        success: true,
        message: "Materia creada correctamente.",
        subject
    });
});

// ACTUALIZAR MATERIA

app.put("/api/subjects/:id", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const subject =
        db.subjects.find(
            item =>
                item.id === req.params.id &&
                item.userId === user.id
        );

    if (!subject) {
        return res.status(404).json({
            success: false,
            message: "Materia no encontrada."
        });
    }

    const {
        name,
        color,
        icon,
        mode
    } = req.body;

    if (name !== undefined) {
        subject.name =
            String(name).trim();
    }

    if (color !== undefined) {
        subject.color = color;
    }

    if (icon !== undefined) {
        subject.icon = icon;
    }

    if (mode !== undefined) {
        subject.mode = mode;
    }

    subject.updatedAt = now();

    saveDatabase();

    res.json({
        success: true,
        message: "Materia actualizada.",
        subject
    });
});

// ELIMINAR MATERIA

app.delete("/api/subjects/:id", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const index =
        db.subjects.findIndex(
            item =>
                item.id === req.params.id &&
                item.userId === user.id
        );

    if (index === -1) {
        return res.status(404).json({
            success: false,
            message: "Materia no encontrada."
        });
    }

    const subject =
        db.subjects[index];

    db.subjects.splice(index, 1);

    db.tasks =
        db.tasks.filter(
            task =>
                task.subjectId !== subject.id
        );

    db.notebooks =
        db.notebooks.filter(
            notebook =>
                notebook.subjectId !== subject.id
        );

    saveDatabase();

    res.json({
        success: true,
        message: "Materia eliminada."
    });
});

// ======================================================
// TAREAS
// ======================================================

// OBTENER TAREAS

app.get("/api/tasks", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    let tasks =
        db.tasks.filter(
            task =>
                task.userId === user.id
        );

    if (req.query.subjectId) {
        tasks =
            tasks.filter(
                task =>
                    task.subjectId ===
                    req.query.subjectId
            );
    }

    res.json({
        success: true,
        tasks
    });
});

// CREAR TAREA

app.post("/api/tasks", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const {
        subjectId,
        title,
        description,
        unit,
        grade,
        maxGrade
    } = req.body;

    if (!subjectId || !title) {
        return res.status(400).json({
            success: false,
            message: "La materia y el nombre de la tarea son obligatorios."
        });
    }

    const subject =
        db.subjects.find(
            item =>
                item.id === subjectId &&
                item.userId === user.id
        );

    if (!subject) {
        return res.status(404).json({
            success: false,
            message: "Materia no encontrada."
        });
    }

    const task = {
        id: id(),
        userId: user.id,
        subjectId,

        title: String(title).trim(),
        description:
            description || "",

        unit:
            unit || null,

        grade:
            grade !== undefined &&
            grade !== ""
                ? Number(grade)
                : null,

        maxGrade:
            maxGrade !== undefined &&
            maxGrade !== ""
                ? Number(maxGrade)
                : null,

        completed: false,

        createdAt: now(),
        updatedAt: now(),
        completedAt: null
    };

    db.tasks.push(task);

    updateSubjectProgress(
        subject.id,
        user.id
    );

    saveDatabase();

    addActivity(
        user.id,
        "task",
        "Nueva tarea",
        `${task.title} · ${subject.name}`
    );

    res.status(201).json({
        success: true,
        message: "Tarea creada correctamente.",
        task
    });
});

// COMPLETAR / ACTUALIZAR TAREA

app.put("/api/tasks/:id", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const task =
        db.tasks.find(
            item =>
                item.id === req.params.id &&
                item.userId === user.id
        );

    if (!task) {
        return res.status(404).json({
            success: false,
            message: "Tarea no encontrada."
        });
    }

    const {
        title,
        description,
        unit,
        grade,
        maxGrade,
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

    if (unit !== undefined) {
        task.unit = unit;
    }

    if (grade !== undefined) {
        task.grade =
            grade === ""
                ? null
                : Number(grade);
    }

    if (maxGrade !== undefined) {
        task.maxGrade =
            maxGrade === ""
                ? null
                : Number(maxGrade);
    }

    if (completed !== undefined) {
        task.completed =
            Boolean(completed);

        task.completedAt =
            task.completed
                ? now()
                : null;
    }

    task.updatedAt = now();

    updateSubjectProgress(
        task.subjectId,
        user.id
    );

    saveDatabase();

    if (task.completed) {
        addActivity(
            user.id,
            "task",
            "Tarea completada",
            task.title
        );
    }

    res.json({
        success: true,
        task
    });
});

// ELIMINAR TAREA

app.delete("/api/tasks/:id", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const index =
        db.tasks.findIndex(
            item =>
                item.id === req.params.id &&
                item.userId === user.id
        );

    if (index === -1) {
        return res.status(404).json({
            success: false,
            message: "Tarea no encontrada."
        });
    }

    const task =
        db.tasks[index];

    db.tasks.splice(index, 1);

    updateSubjectProgress(
        task.subjectId,
        user.id
    );

    saveDatabase();

    res.json({
        success: true,
        message: "Tarea eliminada."
    });
});

// ======================================================
// PROGRESO DE MATERIAS
// ======================================================

function updateSubjectProgress(
    subjectId,
    userId
) {
    const subject =
        db.subjects.find(
            item =>
                item.id === subjectId &&
                item.userId === userId
        );

    if (!subject) return;

    const tasks =
        db.tasks.filter(
            task =>
                task.subjectId === subjectId &&
                task.userId === userId
        );

    const completed =
        tasks.filter(
            task => task.completed
        );

    subject.tasksCount =
        tasks.length;

    subject.completedTasks =
        completed.length;

    subject.progress =
        tasks.length === 0
            ? 0
            : Math.round(
                (completed.length /
                    tasks.length) * 100
            );

    subject.updatedAt = now();
}

// ======================================================
// CUADERNOS
// ======================================================

// LISTAR CUADERNOS

app.get("/api/notebooks", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const notebooks =
        db.notebooks.filter(
            notebook =>
                notebook.userId === user.id
        );

    res.json({
        success: true,
        notebooks
    });
});

// CREAR CUADERNO

app.post("/api/notebooks", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const {
        subjectId,
        name,
        color
    } = req.body;

    if (!name) {
        return res.status(400).json({
            success: false,
            message: "El cuaderno necesita un nombre."
        });
    }

    if (subjectId) {
        const subject =
            db.subjects.find(
                item =>
                    item.id === subjectId &&
                    item.userId === user.id
            );

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Materia no encontrada."
            });
        }
    }

    const notebook = {
        id: id(),
        userId: user.id,
        subjectId: subjectId || null,

        name: String(name).trim(),

        color:
            color || "#6c63ff",

        pages: [
            {
                id: id(),
                number: 1,
                content: "",
                createdAt: now(),
                updatedAt: now()
            }
        ],

        createdAt: now(),
        updatedAt: now()
    };

    db.notebooks.push(notebook);

    saveDatabase();

    addActivity(
        user.id,
        "notebook",
        "Cuaderno creado",
        notebook.name
    );

    res.status(201).json({
        success: true,
        notebook
    });
});

// OBTENER CUADERNO

app.get("/api/notebooks/:id", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const notebook =
        db.notebooks.find(
            item =>
                item.id === req.params.id &&
                item.userId === user.id
        );

    if (!notebook) {
        return res.status(404).json({
            success: false,
            message: "Cuaderno no encontrado."
        });
    }

    res.json({
        success: true,
        notebook
    });
});

// ACTUALIZAR CUADERNO

app.put("/api/notebooks/:id", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const notebook =
        db.notebooks.find(
            item =>
                item.id === req.params.id &&
                item.userId === user.id
        );

    if (!notebook) {
        return res.status(404).json({
            success: false,
            message: "Cuaderno no encontrado."
        });
    }

    if (req.body.name !== undefined) {
        notebook.name =
            String(req.body.name).trim();
    }

    if (req.body.color !== undefined) {
        notebook.color =
            req.body.color;
    }

    notebook.updatedAt = now();

    saveDatabase();

    res.json({
        success: true,
        notebook
    });
});

// GUARDAR PÁGINA DEL CUADERNO

app.put(
    "/api/notebooks/:id/pages/:pageId",
    (req, res) => {

        const user =
            requireUser(req, res);

        if (!user) return;

        const notebook =
            db.notebooks.find(
                item =>
                    item.id === req.params.id &&
                    item.userId === user.id
            );

        if (!notebook) {
            return res.status(404).json({
                success: false,
                message: "Cuaderno no encontrado."
            });
        }

        const page =
            notebook.pages.find(
                item =>
                    item.id === req.params.pageId
            );

        if (!page) {
            return res.status(404).json({
                success: false,
                message: "Página no encontrada."
            });
        }

        if (req.body.content !== undefined) {
            page.content =
                String(req.body.content);
        }

        page.updatedAt = now();
        notebook.updatedAt = now();

        saveDatabase();

        res.json({
            success: true,
            message: "Página guardada.",
            page
        });
    }
);

// CREAR PÁGINA

app.post(
    "/api/notebooks/:id/pages",
    (req, res) => {

        const user =
            requireUser(req, res);

        if (!user) return;

        const notebook =
            db.notebooks.find(
                item =>
                    item.id === req.params.id &&
                    item.userId === user.id
            );

        if (!notebook) {
            return res.status(404).json({
                success: false,
                message: "Cuaderno no encontrado."
            });
        }

        const page = {
            id: id(),
            number:
                notebook.pages.length + 1,
            content:
                req.body.content || "",
            createdAt: now(),
            updatedAt: now()
        };

        notebook.pages.push(page);

        notebook.updatedAt = now();

        saveDatabase();

        res.status(201).json({
            success: true,
            page
        });
    }
);

// ELIMINAR CUADERNO

app.delete("/api/notebooks/:id", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const index =
        db.notebooks.findIndex(
            item =>
                item.id === req.params.id &&
                item.userId === user.id
        );

    if (index === -1) {
        return res.status(404).json({
            success: false,
            message: "Cuaderno no encontrado."
        });
    }

    db.notebooks.splice(index, 1);

    saveDatabase();

    res.json({
        success: true,
        message: "Cuaderno eliminado."
    });
});

// ======================================================
// FOCUS MODE
// ======================================================

// LISTAR SESIONES

app.get("/api/focus", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const sessions =
        db.focusSessions.filter(
            session =>
                session.userId === user.id
        );

    const totalSeconds =
        sessions.reduce(
            (total, session) =>
                total +
                (session.durationSeconds || 0),
            0
        );

    res.json({
        success: true,
        sessions,
        totalSeconds
    });
});

// GUARDAR SESIÓN

app.post("/api/focus", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const {
        subjectId,
        durationSeconds,
        plannedMinutes,
        completed
    } = req.body;

    if (!durationSeconds) {
        return res.status(400).json({
            success: false,
            message: "La sesión no tiene duración."
        });
    }

    const subject =
        subjectId
            ? db.subjects.find(
                item =>
                    item.id === subjectId &&
                    item.userId === user.id
            )
            : null;

    const session = {
        id: id(),
        userId: user.id,
        subjectId:
            subjectId || null,

        subjectName:
            subject
                ? subject.name
                : "Estudio general",

        durationSeconds:
            Number(durationSeconds),

        plannedMinutes:
            Number(plannedMinutes || 0),

        completed:
            Boolean(completed),

        createdAt: now()
    };

    db.focusSessions.push(session);

    saveDatabase();

    addActivity(
        user.id,
        "focus",
        session.completed
            ? "Sesión de Focus Mode completada"
            : "Sesión de Focus Mode",
        `${Math.round(session.durationSeconds / 60)} minutos`
    );

    res.status(201).json({
        success: true,
        session
    });
});

// ======================================================
// HISTORIAL ACADÉMICO
// ======================================================

// OBTENER HISTORIAL

app.get("/api/academic-history", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const history =
        db.academicHistory.filter(
            item =>
                item.userId === user.id
        );

    res.json({
        success: true,
        history
    });
});

// CREAR AÑO ACADÉMICO

app.post("/api/academic-history", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const {
        year,
        level,
        school,
        gpa,
        subjects
    } = req.body;

    const record = {
        id: id(),
        userId: user.id,

        year:
            year || "",

        level:
            level || "",

        school:
            school || user.school,

        gpa:
            gpa !== undefined
                ? gpa
                : null,

        subjects:
            Array.isArray(subjects)
                ? subjects
                : [],

        createdAt: now(),
        updatedAt: now()
    };

    db.academicHistory.push(record);

    saveDatabase();

    addActivity(
        user.id,
        "academic",
        "Historial académico actualizado",
        `${record.year} · ${record.level}`
    );

    res.status(201).json({
        success: true,
        record
    });
});

// ACTUALIZAR HISTORIAL

app.put(
    "/api/academic-history/:id",
    (req, res) => {

        const user =
            requireUser(req, res);

        if (!user) return;

        const record =
            db.academicHistory.find(
                item =>
                    item.id === req.params.id &&
                    item.userId === user.id
            );

        if (!record) {
            return res.status(404).json({
                success: false,
                message: "Registro académico no encontrado."
            });
        }

        const allowed = [
            "year",
            "level",
            "school",
            "gpa",
            "subjects"
        ];

        allowed.forEach(field => {
            if (
                req.body[field] !== undefined
            ) {
                record[field] =
                    req.body[field];
            }
        });

        record.updatedAt = now();

        saveDatabase();

        res.json({
            success: true,
            record
        });
    }
);

// ======================================================
// CONFIGURACIÓN
// ======================================================

app.put("/api/settings", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const {
        language,
        theme,
        palette,
        profilePhoto
    } = req.body;

    if (language !== undefined) {
        user.settings.language =
            language;
    }

    if (theme !== undefined) {
        user.settings.theme =
            theme;
    }

    if (palette !== undefined) {
        user.settings.palette =
            palette;
    }

    if (profilePhoto !== undefined) {
        user.settings.profilePhoto =
            profilePhoto;
    }

    saveDatabase();

    res.json({
        success: true,
        settings: user.settings
    });
});

// ======================================================
// ACTIVIDAD RECIENTE
// ======================================================

app.get("/api/activities", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const activities =
        db.activities
            .filter(
                item =>
                    item.userId === user.id
            )
            .slice(0, 50);

    res.json({
        success: true,
        activities
    });
});

// ======================================================
// ESTADÍSTICAS
// ======================================================

app.get("/api/statistics", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    const subjects =
        db.subjects.filter(
            item =>
                item.userId === user.id
        );

    const tasks =
        db.tasks.filter(
            item =>
                item.userId === user.id
        );

    const completedTasks =
        tasks.filter(
            item => item.completed
        );

    const sessions =
        db.focusSessions.filter(
            item =>
                item.userId === user.id
        );

    const focusSeconds =
        sessions.reduce(
            (total, item) =>
                total +
                Number(item.durationSeconds || 0),
            0
        );

    const progress =
        tasks.length
            ? Math.round(
                completedTasks.length /
                tasks.length *
                100
            )
            : 0;

    res.json({
        success: true,

        progress,

        subjects:
            subjects.length,

        tasks:
            tasks.length,

        completedTasks:
            completedTasks.length,

        pendingTasks:
            tasks.length -
            completedTasks.length,

        focusSeconds,

        focusMinutes:
            Math.floor(
                focusSeconds / 60
            ),

        focusHours:
            Math.floor(
                focusSeconds / 3600
            )
    });
});

// ======================================================
// EXPORTAR DATOS DEL USUARIO
// ======================================================

app.get("/api/export", (req, res) => {
    const user =
        requireUser(req, res);

    if (!user) return;

    res.json({
        success: true,

        user: publicUser(user),

        subjects:
            db.subjects.filter(
                item =>
                    item.userId === user.id
            ),

        tasks:
            db.tasks.filter(
                item =>
                    item.userId === user.id
            ),

        notebooks:
            db.notebooks.filter(
                item =>
                    item.userId === user.id
            ),

        focusSessions:
            db.focusSessions.filter(
                item =>
                    item.userId === user.id
            ),

        academicHistory:
            db.academicHistory.filter(
                item =>
                    item.userId === user.id
            )
    });
});

// ======================================================
// 404
// ======================================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Ruta no encontrada.",
        path: req.originalUrl
    });
});

// ======================================================
// ERRORES
// ======================================================

app.use((error, req, res, next) => {
    console.error(error);

    res.status(500).json({
        success: false,
        message: "Error interno del servidor."
    });
});

// ======================================================
// SERVIDOR
// ======================================================

app.listen(PORT, "0.0.0.0", () => {
    console.log(
        `🖤 Black Method Backend ejecutándose en el puerto ${PORT}`
    );

    console.log(
        `📁 Base de datos: ${DB_FILE}`
    );

    console.log(
        `🌐 API: http://localhost:${PORT}`
    );
});
