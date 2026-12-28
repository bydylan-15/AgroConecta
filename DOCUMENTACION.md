# Documentación Completa — AgroConecta RD

> **Repositorio:** [bydylan-15/AgroConecta](https://github.com/bydylan-15/AgroConecta)  
> **Demo en vivo (GitHub Pages):** [bydylan-15.github.io/AgroConecta](https://bydylan-15.github.io/AgroConecta/)  
> **Contexto:** Prototipo PWA desarrollado para el **Crea RD Hackathon Agrotecnológico 2.0** (República Dominicana).  
> **Lema:** *"Del campo al mercado, sin barreras."*

---

## 1. ¿Qué es AgroConecta RD y qué problema resuelve?

**AgroConecta RD** es una plataforma web tipo **SPA + PWA** (instalable en móviles y escritorio) diseñada para conectar directamente a **pequeños y medianos agricultores dominicanos** con **compradores comerciales** (restaurantes, colmados, supermercados y distribuidores).

Sus cuatro pilares funcionales son:

1. **Catálogo agrícola transparente en pesos dominicanos (RD$):** Los productores publican sus lotes con precio, volumen, provincia y fecha límite de comercialización.
2. **Emparejamiento Inteligente Explicable (0–100 puntos):** Cuando un comprador publica una solicitud de compra y los agricultores envían ofertas, el sistema puntúa y ordena automáticamente cada oferta según **Precio (35%)**, **Volumen (30%)**, **Ubicación (20%)** y **Prioridad de fecha (15%)**, mostrando barras visuales y razones claras en texto.
3. **Cierre atómico de inventario y pedidos:** Al aceptar una oferta, el sistema valida que exista stock suficiente, descuenta automáticamente las unidades vendidas del lote, cierra la solicitud, marca la oferta como adjudicada y registra el pedido confirmado.
4. **Panel de análisis, alertas de merma y monitoreo:** Agrupa precios internos (mínimo, promedio y máximo en RD$) con gráficos interactivos, destaca lotes urgentes que vencen en **3 días o menos** y muestra un módulo demostrativo de sensores postcosecha (temperatura y humedad).

---

## 2. Stack Tecnológico y Dependencias

Todas las dependencias viven en [`agroconecta/package.json`](./agroconecta/package.json):

| Capa | Tecnología | Versión | Uso en el proyecto |
| :--- | :--- | :--- | :--- |
| **UI / Framework** | React + React DOM | `^19.3.1` | Componentes funcionales, Hooks (`useState`, `useEffect`, `useMemo`, Context API). |
| **Empaquetador** | Vite + `@vitejs/plugin-react` | `^8.3.6` | Entorno dev con HMR y compilación optimizada en `dist/`. |
| **Enrutamiento** | `react-router-dom` | `^7.18.6` | Navegación SPA mediante `HashRouter` (compatible con GitHub Pages). |
| **Estilos** | Tailwind CSS + PostCSS + Autoprefixer | `^3.4.19` | Diseño responsivo con paleta personalizada (`agro`, `tierra`) y fuente *Plus Jakarta Sans*. |
| **Backend / Cloud** | Firebase SDK (`auth`, `firestore`, `storage`) | `^13.4.0` | Autenticación, base de datos NoSQL con transacciones y subida de imágenes. |
| **Gráficos** | Chart.js + `react-chartjs-2` | `^4.6.1` / `^5.3.1` | Gráfico de barras agrupadas de precios por producto en RD$. |
| **Iconos** | `lucide-react` | `^1.76.0` | Iconografía consistente en navegación, tarjetas, formularios y KPIs. |
| **PWA** | `vite-plugin-pwa` | `^2.0.0` | Genera `manifest.webmanifest`, Service Worker (`sw.js`) y caché con Workbox. |
| **Calidad / Linting** | `oxlint` | `^1.90.0` | Validación de reglas de React Hooks ([`.oxlintrc.json`](./agroconecta/.oxlintrc.json)). |
| **Despliegue** | `gh-pages` | `^6.3.0` | Publicación automática de la carpeta `dist/` a la rama `gh-pages`. |

---

## 3. Estructura de Archivos del Proyecto

El código fuente de la aplicación reside dentro de la subcarpeta `agroconecta/`:

```text
AgroConecta/
├── README.md                              # Portada del repositorio
├── DOCUMENTACION.md                       # Esta guía técnica y funcional completa
└── agroconecta/
    ├── index.html                         # Documento HTML base, meta PWA y Google Fonts
    ├── package.json                       # Scripts y dependencias
    ├── vite.config.js                     # Base '/AgroConecta/' + configuración VitePWA
    ├── tailwind.config.js                 # Colores agro/tierra, fuente y sombras custom
    ├── postcss.config.js                  # Plugins PostCSS (tailwindcss + autoprefixer)
    ├── .oxlintrc.json                     # Reglas de linting React/Oxc
    ├── public/
    │   ├── favicon.svg                    # Icono del navegador
    │   └── icons.svg                      # Recursos SVG públicos
    └── src/
        ├── main.jsx                       # Punto de entrada ReactDOM
        ├── App.jsx                        # Rutas, RutaPrivada y LayoutShell (Navbar + Footer)
        ├── index.css                      # Directivas Tailwind, tabular-nums y animación fade-up
        ├── context/
        │   └── AuthContext.jsx            # Estado global de sesión, roles y modo demo
        ├── services/
        │   ├── firebase.js                # Inicialización Firebase y flag isFirebaseConfigured
        │   ├── productosService.js        # CRUD de lotes + datos semilla + gestión de fotos
        │   └── comercioService.js         # Solicitudes, ofertas, pedidos y transacción atómica
        ├── utils/
        │   ├── matching.js                # Algoritmo de compatibilidad 0-100 y ordenamiento
        │   └── formatters.js              # Formato de moneda RD$ (DOP) y cálculo de días restantes
        ├── components/ui/
        │   ├── Navbar.jsx                 # Barra sticky, menú desplegable de perfil/cuentas y drawer móvil
        │   ├── PerfilModal.jsx            # Modal nativo Mi Perfil (editar datos, subir foto y eliminar cuenta)
        │   └── Badge.jsx                  # Etiquetas reutilizables (green, yellow, red, blue, gray)
        └── pages/
            ├── Login.jsx                  # Pantalla dividida + acceso rápido demo en 1 clic
            ├── Register.jsx               # Registro con selector de rol y provincia RD
            ├── Catalogo.jsx               # Marketplace, filtros, KPIs y CRUD de cosechas
            ├── Solicitudes.jsx            # Solicitudes, envío de ofertas y ranking explicable
            ├── MisPedidos.jsx             # Historial de pedidos (tabla desktop / cards móvil)
            └── Dashboard.jsx              # KPIs, alertas <= 3 días, Chart.js y sensores simulados
```

---

## 4. Arquitectura General y Modo Dual (Demo vs. Firebase)

Una de las decisiones técnicas clave del proyecto está en [`agroconecta/src/services/firebase.js`](./agroconecta/src/services/firebase.js):

```javascript
export const isFirebaseConfigured = firebaseConfig.apiKey !== "TU_API_KEY";
```

Gracias a esta bandera, **todos los servicios y el contexto de autenticación operan en arquitectura dual**:

```mermaid
flowchart TD
    UI["Páginas React (Catalogo, Solicitudes, MisPedidos, Dashboard)"] --> CTX["AuthContext + Servicios"]
    CTX --> CHECK{"isFirebaseConfigured?"}
    CHECK -- "false (Estado actual / Demo)" --> LS["localStorage del navegador"]
    CHECK -- "true (Con credenciales reales)" --> FB["Firebase Cloud"]
    LS --> LS1["agro_demo_user"]
    LS --> LS2["agro_demo_productos_v2"]
    LS --> LS3["agro_demo_solicitudes_v2 / ofertas / pedidos"]
    FB --> FB1["Firebase Auth (Email/Password)"]
    FB --> FB2["Cloud Firestore (Colecciones + runTransaction)"]
    FB --> FB3["Firebase Storage (Carpeta productos/)"]
```

### ¿Por qué se construyó así?
- **Funciona al instante sin servidor ni llaves expuestas:** Cualquier evaluador o usuario que abra el enlace de GitHub Pages puede probar todo el flujo completo (crear productos, ofertar, ver el algoritmo, cerrar pedidos y ver cómo baja el stock) sin configurar nada.
- **Cambio de cuenta desde el menú de perfil:** Desde el menú desplegable en la esquina superior derecha de [`Navbar.jsx`](./agroconecta/src/components/ui/Navbar.jsx) se puede ver la cuenta activa, alternar entre **Agricultor** y **Comprador** o cerrar sesión al instante.
- **Listo para producción en Firebase:** El código real de Firebase Auth, Firestore (incluyendo `runTransaction`) y Storage ya está programado en [`AuthContext.jsx`](./agroconecta/src/context/AuthContext.jsx), [`productosService.js`](./agroconecta/src/services/productosService.js) y [`comercioService.js`](./agroconecta/src/services/comercioService.js).

### Datos semilla del Modo Demo (`localStorage`)
Cuando se carga por primera vez sin Firebase configurado, la app siembra automáticamente:
- **Perfiles demo** ([`AuthContext.jsx`](./agroconecta/src/context/AuthContext.jsx)):
  - Agricultor: `Finquita Valle Verde` (`productor@agro.do`, zona `Constanza`, `uid: 'demo-agricultor'`).
  - Comprador: `Restaurante El Conuco` (`comprador@agro.do`, zona `Santo Domingo`, `uid: 'demo-comprador'`).
- **6 lotes iniciales** en `agro_demo_productos_v2` ([`productosService.js`](./agroconecta/src/services/productosService.js)):
  - 2 lotes de *Tomates Barceló* (Constanza RD$42/kg y San Cristóbal RD$47/kg), *Plátano Barahonero* (Baní RD$22/ud), 2 lotes de *Cebolla Roja* (Constanza RD$48/kg y Azua RD$54/kg) y *Aguacate Semil 34* (San Cristóbal RD$65/ud).
  - Las fechas límite se generan dinámicamente con `fechaEnDias(N)` respecto al día actual.
- **2 solicitudes abiertas**, **4 ofertas pre-cargadas** (2 por solicitud) y **1 pedido confirmado** de *Plátano Barahonero* (200 uds × RD$22 = RD$4,400) en [`comercioService.js`](./agroconecta/src/services/comercioService.js).

### Esquema de Colecciones en Cloud Firestore (Modo Producción)
Si se ingresan credenciales reales en [`firebase.js`](./agroconecta/src/services/firebase.js), el proyecto utiliza 5 colecciones en Firestore y 1 carpeta en Storage:

| Colección / Ruta | Campos principales |
| :--- | :--- |
| `usuarios/{uid}` | `uid`, `nombre`, `correo`, `rol` (`agricultor` \| `comprador`), `telefono`, `ubicacion`, `creadoEn` |
| `productos/{id}` | `nombre`, `categoria`, `descripcion`, `precio`, `unidad`, `cantidad`, `agricultorId`, `agricultorNombre`, `ubicacion`, `fechaLimite`, `imagenUrl`, `creadoEn` |
| `solicitudes/{id}` | `compradorId`, `compradorNombre`, `productoRequerido`, `cantidadRequerida`, `presupuestoMax`, `ubicacion`, `estado` (`abierta` \| `cerrada`), `creadoEn` |
| `ofertas/{id}` | `solicitudId`, `agricultorId`, `agricultorNombre`, `productoId`, `productoNombre`, `cantidadOfrecida`, `precioOfrecido`, `ubicacion`, `fechaLimite`, `estado` (`pendiente` \| `aceptada`), `creadoEn` |
| `pedidos/{id}` | `compradorId`, `compradorNombre`, `agricultorId`, `agricultorNombre`, `ofertaId`, `productoId`, `productoNombre`, `cantidad`, `precioUnitario`, `total`, `estado` (`confirmado`), `creadoEn` |
| Storage: `productos/` | Imágenes subidas como `productos/{timestamp}_{nombreArchivo}` |

---

## 5. Flujo Comercial Completo y Transacción Atómica

```mermaid
sequenceDiagram
    actor A as Agricultor
    actor C as Comprador
    participant CAT as Catálogo (productosService)
    participant SOL as Solicitudes (comercioService)
    participant MATCH as Motor Matching (matching.js)
    participant PED as Pedidos y Dashboard

    A->>CAT: Publica lote (precio, stock, zona, fecha límite, foto)
    C->>CAT: Explora catálogo con filtros (texto, zona, categoría)
    C->>SOL: Crea solicitud (manual o prellenada desde catálogo)
    A->>SOL: Selecciona uno de sus lotes con stock y envía oferta
    SOL->>MATCH: calcularCompatibilidad(solicitud, oferta)
    MATCH-->>SOL: Puntaje 0-100 + desglose (4 barras) + razones
    C->>SOL: Acepta la oferta mejor evaluada
    SOL->>CAT: Valida stock >= min(requerida, ofrecida) y descuenta inventario
    SOL->>SOL: Cierra solicitud ('cerrada') y marca oferta ('aceptada')
    SOL->>PED: Crea pedido ('confirmado') y actualiza KPIs / gráficos
```

### Cierre atómico en `aceptarOfertaYCrearPedido`
En [`comercioService.js`](./agroconecta/src/services/comercioService.js), aceptar una oferta ejecuta 4 operaciones como una sola unidad lógica (mediante `runTransaction` en Firestore y validación síncrona en `localStorage`):

1. **Cálculo de volumen real:** `cantidadCompra = Math.min(solicitud.cantidadRequerida, oferta.cantidadOfrecida)`.
2. **Validación de stock:** Verifica si `stockActual < cantidadCompra`. Si no alcanza, aborta la operación y lanza un error (`"Inventario insuficiente..."`).
3. **Actualización en cascada:** Resta `cantidadCompra` al stock del producto, cambia la solicitud a `'cerrada'` y marca la oferta como `'aceptada'`.
4. **Generación del pedido:** Crea el documento en `pedidos` con `total = cantidadCompra * precioOfrecido` y estado `'confirmado'`.

---

## 6. Algoritmo de Emparejamiento Explicable (0–100)

Implementado en [`agroconecta/src/utils/matching.js`](./agroconecta/src/utils/matching.js) (`calcularCompatibilidad` y `ordenarOfertasCompatibles`).

Cada oferta se evalúa contra su solicitud sumando **4 criterios ponderados** hasta un máximo de **100 puntos**:

| Criterio | Peso máximo | Regla exacta | Propósito de negocio |
| :--- | :---: | :--- | :--- |
| **1. Precio** | **35 pts** | Si `precio <= presupuesto`: `min(35, 30 + ((presupuesto - precio) / presupuesto) * 5)`<br>Si `precio > presupuesto`: `max(0, 35 * (1 - 2 * ((precio - presupuesto) / presupuesto)))` | Premia cumplir el presupuesto (30 pts base + hasta 5 pts por ahorro) y penaliza si se pasa (≥50% arriba = 0 pts). |
| **2. Volumen / Cantidad** | **30 pts** | `min(1, cantidadOfrecida / cantidadRequerida) * 30` | Prioriza ofertas capaces de cubrir el 100% del volumen pedido. |
| **3. Ubicación** | **20 pts** | Misma zona (`trim().toLowerCase()`) = **20 pts**<br>Zona distinta = **8 pts** | Favorece logística cercana para reducir costos de transporte y mantener frescura. |
| **4. Prioridad de fecha** | **15 pts** | Vence en `≤ 3 días` = **15 pts**<br>Vence en `4–7 días` = **10 pts**<br>Más de `7 días` = **5 pts** | Combate el desperdicio agrícola dando prioridad comercial a cosechas próximas a vencer. |

`ordenarOfertasCompatibles` ordena las ofertas de mayor a menor `puntajeTotal` y la primera recibe la insignia **Mejor opción recomendada**.

---

## 7. Detalle de Rutas, Componentes y Vistas

### Enrutamiento ([`App.jsx`](./agroconecta/src/App.jsx))
- Usa **`HashRouter`** (`/#/catalogo`, `/#/solicitudes`, etc.) para que **GitHub Pages** no devuelva error 404 al recargar la página.
- Envuelve toda la app en `<AuthProvider>` y protege las rutas privadas con `RutaPrivada`.
- Rutas: `/login`, `/register` (públicas) y `/catalogo`, `/solicitudes`, `/pedidos`, `/dashboard` (privadas).

### Componentes UI Reutilizables
- **[`Navbar.jsx`](./agroconecta/src/components/ui/Navbar.jsx):** Cabecera `sticky` con enlaces de navegación, menú desplegable accesible de perfil/cuentas (muestra cuenta actual, permite cambiar entre **Agricultor** y **Comprador** y **Cerrar sesión**, con soporte de teclado `ArrowUp`/`ArrowDown`/`Home`/`End`/`Escape` y cierre al hacer clic afuera) y menú móvil (`< lg`).
- **[`Badge.jsx`](./agroconecta/src/components/ui/Badge.jsx):** Etiquetas semánticas con 5 variantes (`green`, `yellow`, `red`, `blue`, `gray`).

### Las 6 Vistas Principales
1. **[`Login.jsx`](./agroconecta/src/pages/Login.jsx):** Pantalla dividida con propuesta de valor, acceso rápido demo de 1 clic (*Agricultor* / *Comprador*) y formulario correo/contraseña.
2. **[`Register.jsx`](./agroconecta/src/pages/Register.jsx):** Selector visual de rol (`agricultor` / `comprador`) y 8 zonas agrícolas de RD.
3. **[`Catalogo.jsx`](./agroconecta/src/pages/Catalogo.jsx):** 3 KPIs en tiempo real, buscador + filtros por provincia y categoría, CRUD completo de lotes (crear con foto, editar y eliminar) para agricultores y botón *"Solicitar este producto"* con prellenado automático hacia `/solicitudes` para compradores.
4. **[`Solicitudes.jsx`](./agroconecta/src/pages/Solicitudes.jsx):** Banner de ponderación 35/30/20/15, publicación de solicitudes (comprador), envío de ofertas desde lotes propios con stock > 0 (agricultor), desglose visual de 4 barras + razones y aceptación con descuento atómico de inventario.
5. **[`MisPedidos.jsx`](./agroconecta/src/pages/MisPedidos.jsx):** 3 KPIs agregados y vista doble responsiva (tabla en escritorio, tarjetas en móvil).
6. **[`Dashboard.jsx`](./agroconecta/src/pages/Dashboard.jsx):** 4 KPIs globales, alertas de prioridad comercial (`≤ 3 días`), gráfico de barras `Chart.js` (Mínimo / Promedio / Máximo en RD$) y módulo simulado de sensores postcosecha (Constanza, San Cristóbal y La Vega).

### Utilidades ([`formatters.js`](./agroconecta/src/utils/formatters.js))
- `formatDOP(monto)`: Formatea montos en pesos dominicanos (`es-DO`, `DOP`).
- `calcularDiasRestantes(fechaLimiteStr)`: Calcula días enteros entre hoy y la fecha límite del lote.

---

## 8. Comandos para Ejecutar, Compilar y Desplegar

Desde la carpeta `agroconecta/`:

```bash
# Instalar dependencias
npm install

# Ejecutar servidor local de desarrollo (Vite HMR)
npm run dev

# Verificar reglas de código (Oxlint)
npm run lint

# Ejecutar pruebas unitarias (Vitest)
npm test

# Compilar para producción en dist/
npm run build

# Previsualizar el build compilado localmente
npm run preview

# Compilar y desplegar a GitHub Pages (rama gh-pages)
npm run deploy
```

### Cómo activar Firebase real
1. Crear un proyecto en [Firebase Console](https://console.firebase.google.com/).
2. Activar **Authentication** (Correo/Contraseña y opcionalmente Google), **Cloud Firestore** y **Firebase Storage**.
3. Copiar [`agroconecta/.env.example`](./agroconecta/.env.example) a `agroconecta/.env` y completar las variables `VITE_FIREBASE_*` (el archivo `.env` está protegido por `.gitignore`).
4. Desplegar las reglas incluidas en [`agroconecta/firestore.rules`](./agroconecta/firestore.rules), [`agroconecta/storage.rules`](./agroconecta/storage.rules) e índices en [`agroconecta/firestore.indexes.json`](./agroconecta/firestore.indexes.json) usando `firebase deploy --only firestore,storage`.

### Mejoras recientes integradas
- **Autenticación y validación estricta:** directorio real de usuarios en modo demo con contraseñas hasheadas por `uid`, validación estricta de nombre, correos reales (bloqueo de extensiones inválidas como `.comjj` + autocorrección de dominios), contraseña obligatoria fuerte (mín. 8 caracteres, mayúscula, minúscula y número con checklist en vivo), teléfono RD autoformateado (`809/829/849`), recuperación y cambio de contraseña, verificación de correo, acceso con Google + `CompletarPerfil.jsx` y traductor de errores al español.
- **Separación por rol y reputación:** `/dashboard` (gráficos Chart.js, alertas ≤ 3 días, sensores y reseñas recibidas) exclusivo para **Agricultores**; `/resenas` (`ResenasProductores.jsx`) exclusivo para **Compradores** con calificaciones 1–5 ★, desglose **Frescura / Puntualidad / Cumplimiento**, etiquetas rápidas y compras verificadas; estrellas ★ visibles en Catálogo y Solicitudes + **Perfil Público del Productor** (`ProductorModal.jsx`).
- **Inteligencia geográfica y cero desperdicio:** matriz real de distancias por carretera en RD (`distanciasRD.js`) con puntaje geográfico progresivo (`20/17/13/9/5 pts`) y tiempo estimado de traslado, **Mapa interactivo de cosechas RD** (`MapaCosechasRD.jsx`) en Catálogo, y **Rescate de Cosecha (-15%)** en 1 clic para lotes próximos a vencer.
- **Negociación y operación comercial:** **contraofertas rápidas** en Solicitudes (propuesta del comprador + aceptación/rechazo del productor que recalcula el match 0–100), **campana de notificaciones** en `Navbar.jsx`, ciclo de vida del pedido (`confirmado` → `en_preparacion` → `en_transito` → `entregado` / `cancelado` con restauración de stock), botón **Repetir pedido**, contacto directo por **WhatsApp**, comprobante imprimible y **exportación a CSV/Excel**.
- **Seguridad, PWA y calidad:** reglas completas `firestore.rules` (incluyendo colección `resenas`), `storage.rules` e índices compuestos, iconos PNG `192×192` / `512×512`, `React.lazy` + `Suspense`, `ErrorBoundary`, **22 pruebas unitarias** en Vitest y CI en GitHub Actions.

---

## 9. Resumen Rápido para Explicar el Proyecto (60 segundos)

> *"AgroConecta RD es una aplicación web progresiva (PWA) hecha con React 19, Vite, Tailwind CSS, Chart.js y arquitectura preparada para Firebase. Conecta a agricultores dominicanos con compradores como restaurantes y supermercados. Tiene dos roles (Agricultor y Comprador) que pueden cambiarse al instante desde el menú desplegable de perfil en la barra superior en modo demo con `localStorage`, aunque toda la capa de servicios ya soporta Firebase Auth, Firestore y Storage al configurar las credenciales. Su diferencial es el algoritmo de emparejamiento explicable de 0 a 100 puntos —que evalúa precio (35%), volumen (30%), ubicación (20%) y urgencia de vencimiento (15%) para reducir pérdidas postcosecha— junto con un cierre atómico que al aceptar una oferta genera el pedido y descuenta el inventario en un solo paso."*
