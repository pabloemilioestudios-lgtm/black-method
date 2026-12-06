const INITIAL_DATA = {
  user: "Pablo Emilio",
  dark: false,
  ruleOfThree: [
    { id: 1, text: "Tarea 1.1 de Ciencia (100 = 4%)", done: true },
    { id: 2, text: "Práctica de Álgebra", done: false },
    { id: 3, text: "Revisar proyecto en Scratch", done: false }
  ],
  apps: [
    { id: "sci", name: "Ciencia & Lab", mins: 75, icon: "fa-atom" },
    { id: "code", name: "Código / Scratch", mins: 50, icon: "fa-code" },
    { id: "math", name: "Matemática", mins: 40, icon: "fa-calculator" }
  ],
  subjects: [
    { id: "sci", name: "Physical Science", icon: "fa-atom", color: "#18181b" },
    { id: "math", name: "Algebra", icon: "fa-calculator", color: "#3f3f46" },
    { id: "code", name: "Programming", icon: "fa-code", color: "#52525b" }
  ],
  tasks: [
    {
      id: 1,
      subjectId: "sci",
      unit: "Unidad 1",
      title: "Tarea 1.1",
      weight: 4,
      maxGrade: 100,
      grade: 100,
      done: true
    },
    {
      id: 2,
      subjectId: "sci",
      unit: "Unidad 1",
      title: "Tarea 1.2",
      weight: 6,
      maxGrade: 100,
      grade: null,
      done: false
    },
    {
      id: 3,
      subjectId: "math",
      unit: "Unidad 1",
      title: "Tarea 1.1",
      weight: 5,
      maxGrade: 100,
      grade: 100,
      done: true
    },
    {
      id: 4,
      subjectId: "code",
      unit: "Unidad 1",
      title: "Tarea 1.1",
      weight: 10,
      maxGrade: 100,
      grade: null,
      done: false
    }
  ]
};
