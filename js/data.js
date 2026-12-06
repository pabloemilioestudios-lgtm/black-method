const DEFAULT_STATE = {
  user: "Pablo Emilio",
  theme: "dark",
  ruleOfThree: [
    { id: 1, text: "Completar Tarea 1.1 de Physical Science", done: true },
    { id: 2, text: "Repasar ecuaciones de Álgebra (Unidad 2)", done: false },
    { id: 3, text: "Probar lógica de colisiones en Scratch", done: false }
  ],
  appUsage: [
    { name: "Physical Science Lab & Notas", minutes: 85, color: "#f59e0b", icon: "fa-atom" },
    { name: "Scratch Studio / Programación", minutes: 60, color: "#10b981", icon: "fa-code" },
    { name: "Álgebra & Geometría", minutes: 45, color: "#3b82f6", icon: "fa-square-root-variable" },
    { name: "Lectura & Ensayos ELA", minutes: 30, color: "#ec4899", icon: "fa-pen-nib" }
  ],
  subjects: [
    { id: "phys", name: "Physical Science", icon: "fa-atom", color: "#f59e0b" },
    { id: "chem", name: "Chemistry", icon: "fa-flask", color: "#10b981" },
    { id: "alg", name: "Algebra", icon: "fa-square-root-variable", color: "#3b82f6" },
    { id: "prog", name: "Scratch Programming", icon: "fa-code", color: "#8b5cf6" }
  ],
  tasks: [
    {
      id: 101,
      subjectId: "phys",
      unit: "Unidad 1",
      title: "Tarea 1.1: Motor Homopolar y Magnetismo",
      weight: 4,
      maxGrade: 100,
      grade: 100,
      completed: true
    },
    {
      id: 102,
      subjectId: "phys",
      unit: "Unidad 1",
      title: "Tarea 1.2: Leyes de Newton Aplicadas",
      weight: 6,
      maxGrade: 100,
      grade: 90,
      completed: true
    },
    {
      id: 103,
      subjectId: "phys",
      unit: "Unidad 2",
      title: "Tarea 2.1: Energía Cinética y Potencial",
      weight: 5,
      maxGrade: 100,
      grade: null,
      completed: false
    },
    {
      id: 104,
      subjectId: "alg",
      unit: "Unidad 1",
      title: "Tarea 1.1: Sistemas de Ecuaciones Lineales",
      weight: 5,
      maxGrade: 100,
      grade: 95,
      completed: true
    },
    {
      id: 105,
      subjectId: "prog",
      unit: "Unidad 1",
      title: "Tarea 1.1: Simulador de Dado y Clones",
      weight: 10,
      maxGrade: 100,
      grade: 100,
      completed: true
    }
  ]
};
