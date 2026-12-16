// Coordenadas representativas de las 24 provincias del Ecuador
const PROVINCIAS_ECUADOR = [
    { nombre: "Azuay (Cuenca)", lat: -2.9001, lon: -79.0059 },
    { nombre: "Bolívar (Guaranda)", lat: -1.5926, lon: -79.0010 },
    { nombre: "Cañar (Azogues)", lat: -2.7397, lon: -78.8486 },
    { nombre: "Carchi (Tulcán)", lat: 0.8119, lon: -77.7173 },
    { nombre: "Chimborazo (Riobamba)", lat: -1.6635, lon: -78.6546 },
    { nombre: "Cotopaxi (Latacunga)", lat: -0.9346, lon: -78.6155 },
    { nombre: "El Oro (Machala)", lat: -3.2581, lon: -79.9554 },
    { nombre: "Esmeraldas", lat: 0.9682, lon: -79.6517 },
    { nombre: "Galápagos (Puerto Baquerizo)", lat: -0.9017, lon: -89.6102 },
    { nombre: "Guayas (Guayaquil)", lat: -2.1894, lon: -79.8891 },
    { nombre: "Imbabura (Ibarra)", lat: 0.3517, lon: -78.1223 },
    { nombre: "Loja", lat: -3.9931, lon: -79.2042 },
    { nombre: "Los Ríos (Babahoyo)", lat: -1.8022, lon: -79.5344 },
    { nombre: "Manabí (Portoviejo)", lat: -1.0546, lon: -80.4544 },
    { nombre: "Morona Santiago (Macas)", lat: -2.3087, lon: -78.1114 },
    { nombre: "Napo (Tena)", lat: -0.9938, lon: -77.8129 },
    { nombre: "Orellana (El Coca)", lat: -0.4665, lon: -76.9872 },
    { nombre: "Pastaza (Puyo)", lat: -1.4837, lon: -78.0026 },
    { nombre: "Pichincha (Quito)", lat: -0.1807, lon: -78.4678 },
    { nombre: "Santa Elena", lat: -2.2262, lon: -80.8587 },
    { nombre: "Santo Domingo de los Tsáchilas", lat: -0.2531, lon: -79.1754 },
    { nombre: "Sucumbíos (Nueva Loja)", lat: 0.0847, lon: -76.8828 },
    { nombre: "Tungurahua (Ambato)", lat: -1.2491, lon: -78.6168 },
    { nombre: "Zamora Chinchipe (Zamora)", lat: -4.0692, lon: -78.9567 }
];

const NOMBRES_MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
let datosCrudosAnuales = [];
let chartEvolucion = null;
let chartBarras = null;

// Inicialización
document.addEventListener("DOMContentLoaded", () => {
    inicializarSelectores();
    cargarDatosAPI();
});

function inicializarSelectores() {
    const selProvincia = document.getElementById("filtro-provincia");
    PROVINCIAS_ECUADOR.forEach((prov, index) => {
        const option = document.createElement("option");
        option.value = index;
        option.textContent = prov.nombre;
        if (prov.nombre.includes("Guayas")) option.selected = true;
        selProvincia.appendChild(option);
    });

    const selAnio = document.getElementById("filtro-anio");
    const anioActual = new Date().getFullYear();
    for (let y = anioActual; y >= 2020; y--) {
        const option = document.createElement("option");
        option.value = y;
        option.textContent = y;
        selAnio.appendChild(option);
    }

    // Eventos que recargan datos desde la API
    selProvincia.addEventListener("change", cargarDatosAPI);
    selAnio.addEventListener("change", cargarDatosAPI);

    // Eventos que filtran localmente en memoria (instantáneo)
    document.getElementById("filtro-trimestre").addEventListener("change", () => {
        document.getElementById("filtro-mes").value = "all";
        aplicarFiltrosLocales();
    });
    document.getElementById("filtro-mes").addEventListener("change", () => {
        document.getElementById("filtro-trimestre").value = "all";
        aplicarFiltrosLocales();
    });
}

async function cargarDatosAPI() {
    const estado = document.getElementById("estado-api");
    estado.textContent = "Actualizando datos...";
    estado.className = "text-xs px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30";

    const provIndex = document.getElementById("filtro-provincia").value;
    const anio = parseInt(document.getElementById("filtro-anio").value);
    const { lat, lon } = PROVINCIAS_ECUADOR[provIndex];

    const hoy = new Date();
    const fechaInicio = `${anio}-01-01`;
    // Open-Meteo Archive tiene un desfase de ~2-5 días respecto al día actual
    let fechaFin = `${anio}-12-31`;
    if (anio === hoy.getFullYear()) {
        const haceCincoDias = new Date(hoy);
        haceCincoDias.setDate(hoy.getDate() - 5);
        fechaFin = haceCincoDias.toISOString().split("T")[0];
    }

    const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${fechaInicio}&end_date=${fechaFin}&daily=temperature_2m_max,temperature_2m_min,temperature_2m_mean&timezone=America%2FGuayaquil`;

    try {
        const respuesta = await fetch(url);
        const data = await respuesta.json();

        datosCrudosAnuales = data.daily.time.map((fecha, i) => {
            const partes = fecha.split("-");
            const mes = parseInt(partes[1], 10) - 1;
            const trimestre = `Q${Math.floor(mes / 3) + 1}`;
            return {
                fecha,
                mes,
                trimestre,
                max: data.daily.temperature_2m_max[i],
                min: data.daily.temperature_2m_min[i],
                media: data.daily.temperature_2m_mean[i]
            };
        }).filter(d => d.media !== null);

        estado.textContent = `Actualizado (${datosCrudosAnuales.length} registros)`;
        estado.className = "text-xs px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30";
        aplicarFiltrosLocales();
    } catch (error) {
        estado.textContent = "Error al conectar con API";
        estado.className = "text-xs px-3 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/30";
        console.error(error);
    }
}

function aplicarFiltrosLocales() {
    const trimestreSel = document.getElementById("filtro-trimestre").value;
    const mesSel = document.getElementById("filtro-mes").value;

    let filtrados = datosCrudosAnuales;

    if (trimestreSel !== "all") {
        filtrados = filtrados.filter(d => d.trimestre === trimestreSel);
    }
    if (mesSel !== "all") {
        filtrados = filtrados.filter(d => d.mes === parseInt(mesSel, 10));
    }

    actualizarKPIs(filtrados);
    actualizarGraficos(filtrados, mesSel !== "all");
}

function actualizarKPIs(datos) {
    if (datos.length === 0) {
        document.getElementById("kpi-media").textContent = "Sin datos";
        document.getElementById("kpi-max").textContent = "Sin datos";
        document.getElementById("kpi-min").textContent = "Sin datos";
        return;
    }

    const sumaMedia = datos.reduce((acc, d) => acc + d.media, 0);
    const maxAbs = Math.max(...datos.map(d => d.max));
    const minAbs = Math.min(...datos.map(d => d.min));

    document.getElementById("kpi-media").textContent = `${(sumaMedia / datos.length).toFixed(1)} °C`;
    document.getElementById("kpi-max").textContent = `${maxAbs.toFixed(1)} °C`;
    document.getElementById("kpi-min").textContent = `${minAbs.toFixed(1)} °C`;
}

function actualizarGraficos(datos, vistaDiaria) {
    let etiquetas = [];
    let serieMedia = [];
    let serieMax = [];
    let serieMin = [];

    if (vistaDiaria) {
        // Si filtró un mes específico, mostrar día por día
        etiquetas = datos.map(d => d.fecha.slice(5));
        serieMedia = datos.map(d => d.media);
        serieMax = datos.map(d => d.max);
        serieMin = datos.map(d => d.min);
    } else {
        // Agrupar promedios por mes
        const grupos = {};
        datos.forEach(d => {
            if (!grupos[d.mes]) grupos[d.mes] = { media: [], max: [], min: [] };
            grupos[d.mes].media.push(d.media);
            grupos[d.mes].max.push(d.max);
            grupos[d.mes].min.push(d.min);
        });

        Object.keys(grupos).sort((a, b) => a - b).forEach(m => {
            etiquetas.push(NOMBRES_MESES[m]);
            const prom = arr => +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1);
            serieMedia.push(prom(grupos[m].media));
            serieMax.push(prom(grupos[m].max));
            serieMin.push(prom(grupos[m].min));
        });
    }

    if (chartEvolucion) chartEvolucion.destroy();
    if (chartBarras) chartBarras.destroy();

    const ctx1 = document.getElementById("grafico-evolucion").getContext("2d");
    chartEvolucion = new Chart(ctx1, {
        type: "line",
        data: {
            labels: etiquetas,
            datasets: [
                { label: "Máxima (°C)", data: serieMax, borderColor: "#fbbf24", tension: 0.3 },
                { label: "Media (°C)", data: serieMedia, borderColor: "#34d399", tension: 0.3 },
                { label: "Mínima (°C)", data: serieMin, borderColor: "#38bdf8", tension: 0.3 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: "#cbd5e1" } } },
            scales: {
                x: { ticks: { color: "#94a3b8" }, grid: { color: "#334155" } },
                y: { ticks: { color: "#94a3b8" }, grid: { color: "#334155" } }
            }
        }
    });

    const ctx2 = document.getElementById("grafico-barras").getContext("2d");
    chartBarras = new Chart(ctx2, {
        type: "bar",
        data: {
            labels: etiquetas,
            datasets: [
                { label: "Temperatura Media (°C)", data: serieMedia, backgroundColor: "#10b981", borderRadius: 6 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: "#cbd5e1" } } },
            scales: {
                x: { ticks: { color: "#94a3b8" }, grid: { color: "#334155" } },
                y: { ticks: { color: "#94a3b8" }, grid: { color: "#334155" } }
            }
        }
    });
}
