// Registrar el plugin de etiquetas de datos globalmente
Chart.register(ChartDataLabels);

const PROVINCIAS_ECUADOR = [
    { nombre: "Azuay (Cuenca)", lat: -2.9001, lon: -79.0059 },
    { nombre: "Bolívar (Guaranda)", lat: -1.5926, lon: -79.0010 },
    { nombre: "Cañar (Azogues)", lat: -2.7397, lon: -78.8486 },
    { nombre: "Carchi (Tulcán)", lat: 0.8119, lon: -77.7173 },
    { nombre: "Chimborazo (Riobamba)", lat: -1.6635, lon: -78.6546 },
    { nombre: "Cotopaxi (Latacunga)", lat: -0.9346, lon: -78.6155 },
    { nombre: "El Oro (Machala)", lat: -3.2581, lon: -79.9554 },
    { nombre: "Esmeraldas", lat: 0.9682, lon: -79.6517 },
    { nombre: "Galápagos (Pto. Baquerizo)", lat: -0.9017, lon: -89.6102 },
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
    { nombre: "Santo Domingo", lat: -0.2531, lon: -79.1754 },
    { nombre: "Sucumbíos (Nueva Loja)", lat: 0.0847, lon: -76.8828 },
    { nombre: "Tungurahua (Ambato)", lat: -1.2491, lon: -78.6168 },
    { nombre: "Zamora Chinchipe", lat: -4.0692, lon: -78.9567 }
];

const NOMBRES_MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
let datosCrudosAnuales = [];

// Instancias de gráficos
let charts = {
    anillo: null,
    picos: null,
    gauge: null,
    evolucion: null,
    comparativa: null,
    barrasRedondas: null
};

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

    selProvincia.addEventListener("change", cargarDatosAPI);
    selAnio.addEventListener("change", cargarDatosAPI);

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
    estado.textContent = "Cargando API...";
    estado.className = "text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-600";

    const provIndex = document.getElementById("filtro-provincia").value;
    const anio = parseInt(document.getElementById("filtro-anio").value);
    const { lat, lon } = PROVINCIAS_ECUADOR[provIndex];

    const hoy = new Date();
    const fechaInicio = `${anio}-01-01`;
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

        estado.textContent = `En línea (${datosCrudosAnuales.length} días)`;
        estado.className = "text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600";
        aplicarFiltrosLocales();
    } catch (error) {
        estado.textContent = "Error de conexión";
        estado.className = "text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-red-50 text-red-600";
        console.error(error);
    }
}

function aplicarFiltrosLocales() {
    const trimestreSel = document.getElementById("filtro-trimestre").value;
    const mesSel = document.getElementById("filtro-mes").value;

    let filtrados = datosCrudosAnuales;
    let etiquetaPeriodo = "Año Completo";

    if (trimestreSel !== "all") {
        filtrados = filtrados.filter(d => d.trimestre === trimestreSel);
        etiquetaPeriodo = `Trimestre ${trimestreSel}`;
    }
    if (mesSel !== "all") {
        filtrados = filtrados.filter(d => d.mes === parseInt(mesSel, 10));
        etiquetaPeriodo = NOMBRES_MESES[parseInt(mesSel, 10)];
    }

    document.getElementById("etiqueta-periodo").textContent = etiquetaPeriodo;
    document.getElementById("subtitulo-barras").textContent = mesSel !== "all" ? "Vista Diaria" : "Vista Mensual";

    renderizarDashboard(filtrados, mesSel !== "all");
}

function destruirGraficos() {
    Object.keys(charts).forEach(key => {
        if (charts[key]) {
            charts[key].destroy();
            charts[key] = null;
        }
    });
}

function renderizarDashboard(datos, vistaDiaria) {
    destruirGraficos();

    if (datos.length === 0) return;

    // Cálculos KPIs
    const mediaGeneral = +(datos.reduce((acc, d) => acc + d.media, 0) / datos.length).toFixed(1);
    const maxAbs = +(Math.max(...datos.map(d => d.max))).toFixed(1);
    const minAbs = +(Math.min(...datos.map(d => d.min))).toFixed(1);
    const amplitud = +(maxAbs - minAbs).toFixed(1);

    document.getElementById("kpi-media").textContent = `${mediaGeneral}°C`;
    document.getElementById("kpi-max").textContent = `${maxAbs}°C`;
    document.getElementById("kpi-min").textContent = `${minAbs}°C`;
    document.getElementById("badge-amplitud").textContent = `Amplitud: ${amplitud}°C`;

    // Agrupar datos para series
    let etiquetas = [];
    let serieMedia = [];
    let serieMax = [];
    let serieMin = [];

    if (vistaDiaria) {
        etiquetas = datos.map(d => d.fecha.slice(8)); // Solo el día (01, 02...)
        serieMedia = datos.map(d => +d.media.toFixed(1));
        serieMax = datos.map(d => +d.max.toFixed(1));
        serieMin = datos.map(d => +d.min.toFixed(1));
    } else {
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

    // 1. GRÁFICO ANILLO (Schedule 1 - Días cálidos > 24°C)
    const diasCalidos = datos.filter(d => d.media >= 24).length;
    const pctCalido = Math.round((diasCalidos / datos.length) * 100);
    document.getElementById("porcentaje-calido").textContent = `${pctCalido}%`;

    charts.anillo = new Chart(document.getElementById("grafico-anillo"), {
        type: "doughnut",
        data: {
            labels: ["Cálido", "Templado"],
            datasets: [{
                data: [pctCalido, 100 - pctCalido],
                backgroundColor: ["#1E6BFF", "#FF9F43"],
                borderWidth: 0,
                borderRadius: 10
            }]
        },
        options: {
            cutout: "78%",
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                datalabels: { display: false }
            }
        }
    });

    // 2. GRÁFICO PICOS MÁXIMOS (Schedule 3 - Línea con puntos alternos y etiquetas pequeñas)
    const stepPicos = Math.max(1, Math.ceil(etiquetas.length / 6));
    const labelsPicos = etiquetas.filter((_, i) => i % stepPicos === 0);
    const dataPicos = serieMax.filter((_, i) => i % stepPicos === 0);

    charts.picos = new Chart(document.getElementById("grafico-picos"), {
        type: "line",
        data: {
            labels: labelsPicos,
            datasets: [{
                data: dataPicos,
                borderColor: "#1E6BFF",
                borderWidth: 2,
                pointBackgroundColor: dataPicos.map((_, i) => i % 2 === 1 ? "#FF9F43" : "#1E6BFF"),
                pointBorderColor: "#FFFFFF",
                pointBorderWidth: 2,
                pointRadius: 5,
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 18, right: 12, left: 12 } },
            plugins: {
                legend: { display: false },
                datalabels: {
                    display: true,
                    align: "top",
                    offset: 4,
                    color: "#475569",
                    font: { size: 9, weight: "600" },
                    formatter: val => `${val}°`
                }
            },
            scales: {
                x: { display: false },
                y: { display: false, min: Math.min(...dataPicos) - 2, max: Math.max(...dataPicos) + 2 }
            }
        }
    });

    // 3. GRÁFICO GAUGE SEMICIRCULAR (Schedule 4)
    const valorGauge = Math.min(40, Math.max(0, mediaGeneral));
    charts.gauge = new Chart(document.getElementById("grafico-gauge"), {
        type: "doughnut",
        data: {
            datasets: [{
                data: [valorGauge, 40 - valorGauge],
                backgroundColor: ["#10B981", "#E2E8F0"],
                borderWidth: 0,
                borderRadius: 8
            }]
        },
        options: {
            rotation: -90,
            circumference: 180,
            cutout: "82%",
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { enabled: false },
                datalabels: { display: false }
            }
        }
    });

    // 4. GRÁFICO EVOLUCIÓN SUAVIZADA CON ÁREA Y ETIQUETAS (General Stats)
    const ctxEvol = document.getElementById("grafico-evolucion").getContext("2d");
    const gradienteAzul = ctxEvol.createLinearGradient(0, 0, 0, 260);
    gradienteAzul.addColorStop(0, "rgba(30, 107, 255, 0.16)");
    gradienteAzul.addColorStop(1, "rgba(30, 107, 255, 0.0)");

    charts.evolucion = new Chart(ctxEvol, {
        type: "line",
        data: {
            labels: etiquetas,
            datasets: [
                {
                    label: "Media (°C)",
                    data: serieMedia,
                    borderColor: "#1E6BFF",
                    backgroundColor: gradienteAzul,
                    fill: true,
                    borderWidth: 2,
                    tension: 0.42,
                    pointBackgroundColor: "#1E6BFF",
                    pointBorderColor: "#FFFFFF",
                    pointBorderWidth: 1.5,
                    pointRadius: vistaDiaria ? 2.5 : 4,
                    datalabels: {
                        display: !vistaDiaria || etiquetas.length <= 15,
                        align: "bottom",
                        offset: 3,
                        color: "#1E6BFF",
                        font: { size: 9, weight: "600" },
                        formatter: v => `${v}°`
                    }
                },
                {
                    label: "Máxima (°C)",
                    data: serieMax,
                    borderColor: "#FF9F43",
                    borderDash: [4, 4],
                    borderWidth: 1.5,
                    tension: 0.42,
                    pointBackgroundColor: "#FF9F43",
                    pointBorderColor: "#FFFFFF",
                    pointBorderWidth: 1.5,
                    pointRadius: vistaDiaria ? 2.5 : 4,
                    datalabels: {
                        display: !vistaDiaria || etiquetas.length <= 15,
                        align: "top",
                        offset: 3,
                        color: "#D97706",
                        font: { size: 9, weight: "600" },
                        formatter: v => `${v}°`
                    }
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 18, right: 10 } },
            plugins: { legend: { display: false } },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: "#94A3B8", font: { size: 10 } }
                },
                y: {
                    grid: { color: "#F1F5F9" },
                    border: { display: false },
                    ticks: { color: "#94A3B8", font: { size: 10 } }
                }
            }
        }
    });

    // 5. GRÁFICO BARRAS AGRUPADAS FINAS (Main Schedule - Máx vs Mín)
    charts.comparativa = new Chart(document.getElementById("grafico-comparativa"), {
        type: "bar",
        data: {
            labels: etiquetas,
            datasets: [
                {
                    label: "Máx",
                    data: serieMax,
                    backgroundColor: "#FF9F43",
                    borderRadius: 4,
                    barPercentage: 0.65,
                    categoryPercentage: 0.65
                },
                {
                    label: "Mín",
                    data: serieMin,
                    backgroundColor: "#1E6BFF",
                    borderRadius: 4,
                    barPercentage: 0.65,
                    categoryPercentage: 0.65
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 18 } },
            plugins: {
                legend: {
                    position: "bottom",
                    labels: { usePointStyle: true, boxWidth: 6, font: { size: 10 }, color: "#64748B" }
                },
                datalabels: {
                    display: !vistaDiaria,
                    anchor: "end",
                    align: "top",
                    offset: 1,
                    color: "#64748B",
                    font: { size: 8, weight: "600" },
                    formatter: v => `${Math.round(v)}°`
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: "#94A3B8", font: { size: 10 } }
                },
                y: {
                    grid: { color: "#F1F5F9" },
                    border: { display: false },
                    ticks: { color: "#94A3B8", font: { size: 10 } }
                }
            }
        }
    });

    // 6. GRÁFICO BARRAS ANCHAS REDONDEADAS (Account inferior izquierda)
    charts.barrasRedondas = new Chart(document.getElementById("grafico-barras-redondas"), {
        type: "bar",
        data: {
            labels: etiquetas,
            datasets: [{
                label: "Temperatura Media (°C)",
                data: serieMedia,
                backgroundColor: "#1E6BFF",
                hoverBackgroundColor: "#1557D6",
                borderRadius: { topLeft: 14, topRight: 14, bottomLeft: 4, bottomRight: 4 },
                borderSkipped: false,
                barPercentage: 0.55
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 22 } },
            plugins: {
                legend: { display: false },
                datalabels: {
                    display: true,
                    anchor: "end",
                    align: "top",
                    offset: 3,
                    color: "#1E293B",
                    font: { size: 9.5, weight: "700" },
                    formatter: v => `${v}°C`
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: "#64748B", font: { size: 11, weight: "500" } }
                },
                y: {
                    display: false,
                    min: Math.max(0, Math.min(...serieMedia) - 4),
                    max: Math.max(...serieMedia) + 3
                }
            }
        }
    });
}
