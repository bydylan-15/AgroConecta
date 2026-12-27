# 🌱 AgroConecta — Plataforma Web Agrotecnológica

Plataforma web moderna orientada a conectar productores agrícolas con compradores, integrando panel de control, visualización de datos, gestión de pedidos e interfaz responsiva tipo PWA.

🔗 **Demo en vivo:** [bydylan-15.github.io/AgroConecta](https://bydylan-15.github.io/AgroConecta/)  
📘 **Documentación completa:** [DOCUMENTACION.md](./DOCUMENTACION.md)

---

## ✨ Características

- **Aplicación SPA en React 19:** Navegación fluida entre vistas mediante `react-router-dom`.
- **Panel con gráficos interactivos:** Visualización de métricas utilizando `Chart.js` y `react-chartjs-2`.
- **Integración con Firebase:** Servicios en la nube para manejo de datos y lógica de aplicación.
- **Diseño Responsive + PWA:** Estilizado con **Tailwind CSS**, iconografía de **Lucide React** y soporte instalable mediante `vite-plugin-pwa`.

---

## 🛠️ Stack Tecnológico

- **Frontend:** React 19, Vite 8, Tailwind CSS, React Router v7
- **Visualización e Iconos:** Chart.js, `react-chartjs-2`, Lucide React
- **Backend / Servicios:** Firebase
- **Despliegue:** GitHub Pages (`gh-pages`)

---

## 📂 Estructura del Proyecto

```text
AgroConecta/
└── agroconecta/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── components/
        ├── context/
        ├── pages/
        ├── services/
        └── utils/
```

---

## 🚀 Ejecución Local

```bash
cd agroconecta
npm install
npm run dev
```

Para compilar y desplegar en producción:

```bash
npm run build
npm run deploy
```

---

👨‍💻 Desarrollado por **Dylan Joniel Cabrera Arias** · [Portafolio](https://bydylan-15.github.io/dylan-portafolio/) · [GitHub](https://github.com/bydylan-15)
