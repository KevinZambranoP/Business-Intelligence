<div align="center">

### 🌤️ Clima Ecuador Analytics — Dashboard Meteorológico Interactivo

<sub>Plataforma web de monitoreo y análisis climático provincial en Ecuador, conectada en tiempo real a la API de Open-Meteo y desplegada en GitHub Pages.</sub>

<p>
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white" alt="HTML5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/JavaScript_ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Chart.js-FF6384?style=flat-square&logo=chartdotjs&logoColor=white" alt="Chart.js" />
  <img src="https://img.shields.io/badge/Open--Meteo_API-0E7490?style=flat-square&logo=icloud&logoColor=white" alt="Open-Meteo API" />
  <img src="https://img.shields.io/badge/GitHub_Pages-222222?style=flat-square&logo=github&logoColor=white" alt="GitHub Pages" />
</p>

</div>

---

#### 📌 ¿Qué hace este proyecto?

<sub>Este dashboard permite explorar y analizar el comportamiento térmico, de humedad y de precipitaciones de las <b>24 provincias del Ecuador</b> en una vista horizontal de pantalla completa. Toda la información se consulta dinámicamente y se consolida hasta el mes anterior al actual para garantizar registros completos.</sub>

---

#### ✨ Funcionalidades y Visualizaciones

* <sub><b>Filtros dinámicos sincronizados:</b> Segmentación instantánea por <b>Provincia</b> (individual o nacional), <b>Año</b> (desde 2021), <b>Trimestre</b> (Q1–Q4) y <b>Mes</b>.</sub>
* <sub><b>Indicadores clave (KPIs):</b> Cálculo automático de temperatura máxima registrada, temperatura mínima, humedad relativa promedio (%) y amplitud térmica diaria (°C).</sub>
* <sub><b>Dispersión XY (Temperatura vs. Humedad):</b> Visualiza la correlación térmica y de humedad por provincia o día seleccionado.</sub>
* <sub><b>Tendencia lineal de temperatura:</b> Gráfico de tramos rectos que identifica variaciones de subida o bajada en el periodo filtrado.</sub>
* <sub><b>Comparativa mensual y precipitación:</b> Gráfico de barras de temperatura mes a mes, niveles de humedad relativa (%) y curva de días con lluvia registrada por mes.</sub>
* <sub><b>Tabla comparativa interanual:</b> Contrasta la temperatura media del mes de referencia frente al mismo mes del año anterior por provincia, mostrando su varianza (°C) y estado (Mayor / Menor).</sub>
* <sub><b>Control de actualización:</b> Indicador en cabecera con la fecha y hora exacta de la última consulta exitosa a la API.</sub>

---

#### 🛠️ Stack Tecnológico

| Herramienta | Función en el proyecto |
| :--- | :--- |
| <sub><b>HTML5 & Tailwind CSS</b></sub> | <sub>Maquetación responsiva horizontal y diseño limpio de tarjetas e indicadores.</sub> |
| <sub><b>JavaScript (ES6+)</b></sub> | <sub>Consultas asíncronas por lotes (<i>batch</i>), filtrado en memoria y cálculos estadísticos.</sub> |
| <sub><b>Chart.js</b></sub> | <sub>Renderizado interactivo de dispersión XY, líneas rectas, curvas suavizadas y barras.</sub> |
| <sub><b>Open-Meteo Archive API</b></sub> | <sub>Fuente de datos meteorológicos históricos diarios (temperatura, humedad y precipitación).</sub> |
| <sub><b>GitHub Pages</b></sub> | <sub>Alojamiento web estático y publicación continua del dashboard.</sub> |

---

#### 📂 Estructura del Repositorio

```text
ecuador-clima-dashboard/
├── index.html      # Estructura horizontal del dashboard, filtros y contenedores visuales
├── styles.css      # Estilos personalizados y barras de desplazamiento internas
├── app.js          # Lógica de conexión a Open-Meteo, filtros y configuración de Chart.js
└── README.md       # Documentación descriptiva del proyecto

