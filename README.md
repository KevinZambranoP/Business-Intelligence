# 🇪🇨 Analítica de Temperaturas Climáticas del Ecuador

Dashboard web interactivo diseñado para monitorear, analizar y visualizar los registros históricos y mensuales de temperatura en las **24 provincias del Ecuador**, conectado en tiempo real a una API climática gratuita y desplegado mediante **GitHub Pages**.

🔗 **Demo en vivo:** [Ver Dashboard en GitHub Pages](https://tu-usuario.github.io/ecuador-clima-dashboard/) *(reemplaza `tu-usuario` con tu nombre de usuario de GitHub)*

---

## 📊 Características Principales

* **Cobertura Nacional:** Consulta coordenadas representativas de las 24 provincias del Ecuador (Costa, Sierra, Amazonía y Galápagos).
* **Actualización Dinámica vía API:** Conexión directa con [Open-Meteo Historical Weather API](https://open-meteo.com/), permitiendo obtener registros actualizados mes a mes sin necesidad de claves privadas (API Keys) ni servidor backend.
* **Filtros Interactivos Multinivel:**
  * **Provincia:** Selección individual entre las 24 provincias.
  * **Año:** Histórico desde 2020 hasta el año en curso.
  * **Trimestre:** Agrupación por Q1 (Ene-Mar), Q2 (Abr-Jun), Q3 (Jul-Sep) y Q4 (Oct-Dic).
  * **Mes:** Vista detallada día a día al seleccionar un mes específico, o comparativa mensual al visualizar el año/trimestre completo.
* **Indicadores Clave (KPIs):** Cálculo automático de Temperatura Media, Máxima Registrada y Mínima Registrada según los filtros aplicados.
* **Visualizaciones Dinámicas:** Gráficos interactivos de evolución térmica (máxima, media y mínima) y comparativa mensual desarrollados con **Chart.js**.

---

## 🛠️ Tecnologías Utilizadas

* **HTML5** — Estructura semántica del dashboard.
* **Tailwind CSS (CDN)** — Diseño responsivo y estética moderna enfocada en Business Intelligence.
* **JavaScript (ES6+)** — Consumo asíncrono de API REST (`fetch`), transformación/agregación de datos y filtrado en memoria.
* **Chart.js** — Renderizado de gráficos interactivos.
* **Open-Meteo API** — Fuente de datos meteorológicos históricos y recientes.
* **GitHub Pages** — Alojamiento estático y despliegue continuo.

---

## 📁 Estructura del Proyecto

```text
ecuador-clima-dashboard/
├── index.html      # Interfaz principal, filtros, tarjetas KPI y lienzos de gráficos
├── styles.css      # Estilos y transiciones personalizadas
├── app.js          # Coordenadas provinciales, peticiones a Open-Meteo y lógica de visualización
└── README.md       # Documentación del proyecto
