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

const NOMBRES_MESES_CORTOS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const NOMBRES_MESES_LARGOS = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

// 3 colores principales: 2 cálidos (#F97316 naranja, #F59E0B ámbar) y 1 opuesto frío (#06B6D4 cian)
const COLOR_CALIDO = "#F97316";
const COLOR_AMBAR = "#F59E0B";
const COLOR_OPUESTO = "#06B6D4";

let datosPorProvincia = [];
let datosAnioAnteriorPorProvincia = [];
let mapaLeaflet = null;
let capaCirculos = null;

let charts = {
    barrasMes: null,
    tendenciaRecta: null,
    humedad: null
};

document.addEventListener("DOMContentLoaded", () => {
    inicializarMapa();
    inicializarSelectores();
    cargarDatosDesdeAPI();
});

function inicializarMapa() {
    mapaLeaflet = L.map("mapa-ecuador").setView([-1.8312, -78.1834], 6);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
        attribution: "&copy; OpenStreetMap &copy; CARTO",
        maxZoom: 18
    }).addTo(mapaLeaflet);
    capaCirculos = L.layerGroup().addTo(mapaLeaflet);
}

function colorPorTemperatura(temp) {
    if (temp === null || temp === undefined || Number.isNaN(temp)) return "#94a3b8";
    if (temp >= 24) return COLOR_CALIDO;
    if (temp >= 18) return COLOR_AMBAR;
    return COLOR_OPUESTO;
}

// Determina la fecha límite hasta el último día del MES ANTERIOR
function obtenerLimiteMesAnterior() {
    const hoy = new Date();
    const anioActual = hoy.getFullYear();
    const mesActual = hoy.getMonth(); // 0 = Enero

    if (mesActual === 0) {
        return { anioDefecto: anioActual - 1, mesMaxIndex: 11, fechaCorte: `${anioActual - 1}-12-31` };
    }
    const ultimoDiaMesAnterior = new Date(anioActual, mesActual, 0);
    const yyyy = ultimoDiaMesAnterior.getFullYear();
    const mm = String(ultimoDiaMesAnterior.getMonth() + 1).padStart(2, "0");
    const dd = String(ultimoDiaMesAnterior.getDate()).padStart(2, "0");
    return {
        anioDefecto: anioActual,
        mesMaxIndex: mesActual - 1,
        fechaCorte: `${yyyy}-${mm}-${dd}`
    };
}

function rangoFechasAnio(anio) {
    const limite = obtenerLimiteMesAnterior();
    const inicio = `${anio}-01-01`;
    const fin = anio >= limite.anioDefecto ? limite.fechaCorte : `${anio}-12-31`;
    return { inicio, fin };
}

function inicializarSelectores() {
    const selProvincia = document.getElementById("filtro-provincia");
    const optTodas = document.createElement("option");
    optTodas.value = "all";
    optTodas.textContent = "Todas las provincias";
    selProvincia.appendChild(optTodas);

    PROVINCIAS_ECUADOR.forEach((prov, index) => {
        const option = document.createElement("option");
        option.value = index;
        option.textContent = prov.nombre;
        selProvincia.appendChild(option);
    });

    const limite = obtenerLimiteMesAnterior();
    const selAnio = document.getElementById("filtro-anio");
    for (let y = limite.anioDefecto; y >= 2021; y--) {
        const option = document.createElement("option");
        option.value = y;
        option.textContent = y;
        selAnio.appendChild(option);
    }

    selProvincia.addEventListener("change", () => {
        aplicarFiltrosLocales();
        actualizarTablaProvincias();
    });

    selAnio.addEventListener("change", () => {
        actualizarDisponibilidadMeses();
        cargarDatosDesdeAPI();
    });

    document.getElementById("filtro-trimestre").addEventListener("change", () => {
        document.getElementById("filtro-mes").value = "all";
        aplicarFiltrosLocales();
        actualizarTablaProvincias();
    });

    document.getElementById("filtro-mes").addEventListener("change", () => {
        document.getElementById("filtro-trimestre").value = "all";
        aplicarFiltrosLocales();
        actualizarTablaProvincias();
    });

    actualizarDisponibilidadMeses();
}

function actualizarDisponibilidadMeses() {
    const limite = obtenerLimiteMesAnterior();
    const anioSel = parseInt(document.getElementById("filtro-anio").value, 10);
    const selMes = document.getElementById("filtro-mes");

    Array.from(selMes.options).forEach(opt => {
        if (opt.value === "all") return;
        const m = parseInt(opt.value, 10);
        const deshabilitado = anioSel === limite.anioDefecto && m > limite.mesMaxIndex;
        opt.disabled = deshabilitado;
    });

    if (selMes.value !== "all" && parseInt(selMes.value, 10) > limite.mesMaxIndex && anioSel === limite.anioDefecto) {
        selMes.value = "all";
    }
}

// Consulta masiva en 1 sola llamada HTTP para todas las 24 provincias
async function fetchTodasProvinciasBatch(anio, incluirHumedad) {
    const { inicio, fin } = rangoFechasAnio(anio);
    const lats = PROVINCIAS_ECUADOR.map(p => p.lat).join(",");
    const lons = PROVINCIAS_ECUADOR.map(p => p.lon).join(",");
    const vars = incluirHumedad
        ? "temperature_2m_max,temperature_2m_min,temperature_2m_mean,relative_humidity_2m_mean"
        : "temperature_2m_mean";

    const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lats}&longitude=${lons}&start_date=${inicio}&end_date=${fin}&daily=${vars}&timezone=America%2FGuayaquil`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const lista = Array.isArray(json) ? json : [json];

    return lista.map((item, idx) => {
        const daily = item.daily || {};
        const tiempos = daily.time || [];
        const registros = tiempos.map((fecha, i) => {
            const mes = parseInt(fecha.split("-")[1], 10) - 1;
            const trimestre = `Q${Math.floor(mes / 3) + 1}`;
            return {
                fecha,
                mes,
                trimestre,
                max: daily.temperature_2m_max ? daily.temperature_2m_max[i] : null,
                min: daily.temperature_2m_min ? daily.temperature_2m_min[i] : null,
                media: daily.temperature_2m_mean ? daily.temperature_2m_mean[i] : null,
                humedad: daily.relative_humidity_2m_mean ? daily.relative_humidity_2m_mean[i] : null
            };
        }).filter(r => r.media !== null && r.media !== undefined);

        return {
            index: idx,
            nombre: PROVINCIAS_ECUADOR[idx].nombre,
            lat: PROVINCIAS_ECUADOR[idx].lat,
            lon: PROVINCIAS_ECUADOR[idx].lon,
            registros
        };
    });
}

async function cargarDatosDesdeAPI() {
    const dot = document.getElementById("estado-api");
    const txtActualizacion = document.getElementById("ultima-actualizacion");
    dot.className = "w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse inline-block";
    txtActualizacion.textContent = "Consultando API...";

    const anio = parseInt(document.getElementById("filtro-anio").value, 10);

    try {
        // Solo 2 llamadas HTTP rápidas (año seleccionado + año anterior)
        const [actuales, anteriores] = await Promise.all([
            fetchTodasProvinciasBatch(anio, true),
            fetchTodasProvinciasBatch(anio - 1, false)
        ]);

        datosPorProvincia = actuales;
        datosAnioAnteriorPorProvincia = anteriores;

        const ahora = new Date();
        txtActualizacion.textContent = ahora.toLocaleString("es-EC", {
            dateStyle: "short",
            timeStyle: "medium"
        });
        dot.className = "w-2.5 h-2.5 rounded-full bg-cyan-500 inline-block";

        aplicarFiltrosLocales();
        actualizarTablaProvincias();
    } catch (err) {
        console.error("Error Open-Meteo:", err);
        dot.className = "w-2.5 h-2.5 rounded-full bg-orange-500 inline-block";
        txtActualizacion.textContent = "Error al consultar API";
    }
}

function filtrarSerie(registros) {
    const trimestreSel = document.getElementById("filtro-trimestre").value;
    const mesSel = document.getElementById("filtro-mes").value;

    let res = registros;
    if (trimestreSel !== "all") res = res.filter(d => d.trimestre === trimestreSel);
    if (mesSel !== "all") res = res.filter(d => d.mes === parseInt(mesSel, 10));
    return res;
}

function aplicarFiltrosLocales() {
    if (!datosPorProvincia.length) return;

    const provSel = document.getElementById("filtro-provincia").value;
    const mesSel = document.getElementById("filtro-mes").value;

    let registrosFiltrados = [];

    if (provSel === "all") {
        const mapaFecha = new Map();
        datosPorProvincia.forEach(p => {
            filtrarSerie(p.registros).forEach(r => {
                if (!mapaFecha.has(r.fecha)) {
                    mapaFecha.set(r.fecha, { fecha: r.fecha, mes: r.mes, trimestre: r.trimestre, maxs: [], mins: [], medias: [], hums: [] });
                }
                const item = mapaFecha.get(r.fecha);
                if (r.max !== null) item.maxs.push(r.max);
                if (r.min !== null) item.mins.push(r.min);
                item.medias.push(r.media);
                if (r.humedad !== null) item.hums.push(r.humedad);
            });
        });

        registrosFiltrados = Array.from(mapaFecha.values())
            .sort((a, b) => a.fecha.localeCompare(b.fecha))
            .map(item => ({
                fecha: item.fecha,
                mes: item.mes,
                trimestre: item.trimestre,
                max: item.maxs.length ? Math.max(...item.maxs) : null,
                min: item.mins.length ? Math.min(...item.mins) : null,
                media: item.medias.reduce((a, b) => a + b, 0) / item.medias.length,
                humedad: item.hums.length ? item.hums.reduce((a, b) => a + b, 0) / item.hums.length : null
            }));
    } else {
        const pObj = datosPorProvincia[parseInt(provSel, 10)];
        registrosFiltrados = pObj ? filtrarSerie(pObj.registros) : [];
    }

    actualizarKPIs(registrosFiltrados);
    actualizarMapaCirculos(provSel);
    actualizarGraficos(registrosFiltrados, mesSel !== "all");
}

function actualizarKPIs(datos) {
    if (!datos.length) {
        document.getElementById("kpi-max").textContent = "-- °C";
        document.getElementById("kpi-min").textContent = "-- °C";
        document.getElementById("kpi-humedad").textContent = "-- %";
        return;
    }

    const maxVals = datos.map(d => d.max).filter(v => v !== null);
    const minVals = datos.map(d => d.min).filter(v => v !== null);
    const humVals = datos.map(d => d.humedad).filter(v => v !== null);

    document.getElementById("kpi-max").textContent = maxVals.length ? `${Math.max(...maxVals).toFixed(1)} °C` : "-- °C";
    document.getElementById("kpi-min").textContent = minVals.length ? `${Math.min(...minVals).toFixed(1)} °C` : "-- °C";
    document.getElementById("kpi-humedad").textContent = humVals.length
        ? `${(humVals.reduce((a, b) => a + b, 0) / humVals.length).toFixed(1)} %`
        : "-- %";
}

function actualizarMapaCirculos(provSel) {
    capaCirculos.clearLayers();

    datosPorProvincia.forEach(p => {
        const regs = filtrarSerie(p.registros);
        if (!regs.length) return;
        const tempProm = +(regs.reduce((a, b) => a + b.media, 0) / regs.length).toFixed(1);
        const esSeleccionada = provSel === "all" || parseInt(provSel, 10) === p.index;

        const circulo = L.circleMarker([p.lat, p.lon], {
            radius: esSeleccionada ? 10 : 6,
            fillColor: colorPorTemperatura(tempProm),
            color: esSeleccionada ? "#0f172a" : "#64748b",
            weight: esSeleccionada ? 2 : 1,
            opacity: esSeleccionada ? 1 : 0.4,
            fillOpacity: esSeleccionada ? 0.85 : 0.3
        });

        circulo.bindTooltip(
            `<strong>${p.nombre}</strong><br/>Temp. media: <b>${tempProm} °C</b>`,
            { direction: "top" }
        );
        circulo.addTo(capaCirculos);
    });

    if (provSel !== "all") {
        const p = datosPorProvincia[parseInt(provSel, 10)];
        if (p) mapaLeaflet.setView([p.lat, p.lon], 8);
    } else {
        mapaLeaflet.setView([-1.8312, -78.1834], 6);
    }
}

function destruirGraficos() {
    Object.keys(charts).forEach(k => {
        if (charts[k]) {
            charts[k].destroy();
            charts[k] = null;
        }
    });
}

function actualizarGraficos(datos, vistaDiaria) {
    destruirGraficos();
    if (!datos.length) return;

    let etiquetas = [];
    let serieTemp = [];
    let serieHum = [];

    if (vistaDiaria) {
        etiquetas = datos.map(d => d.fecha.slice(5));
        serieTemp = datos.map(d => +d.media.toFixed(1));
        serieHum = datos.map(d => (d.humedad !== null ? +d.humedad.toFixed(1) : null));
        document.getElementById("etiqueta-barras").textContent = "Promedio diario del mes";
    } else {
        const grupos = {};
        datos.forEach(d => {
            if (!grupos[d.mes]) grupos[d.mes] = { temps: [], hums: [] };
            grupos[d.mes].temps.push(d.media);
            if (d.humedad !== null) grupos[d.mes].hums.push(d.humedad);
        });
        Object.keys(grupos).sort((a, b) => a - b).forEach(m => {
            etiquetas.push(NOMBRES_MESES_CORTOS[m]);
            const tAvg = grupos[m].temps.reduce((a, b) => a + b, 0) / grupos[m].temps.length;
            serieTemp.push(+tAvg.toFixed(1));
            const hAvg = grupos[m].hums.length
                ? grupos[m].hums.reduce((a, b) => a + b, 0) / grupos[m].hums.length
                : null;
            serieHum.push(hAvg !== null ? +hAvg.toFixed(1) : null);
        });
        document.getElementById("etiqueta-barras").textContent = "Promedio mensual";
    }

    // 1. Gráfico de barras mes a mes
    charts.barrasMes = new Chart(document.getElementById("grafico-barras-mes"), {
        type: "bar",
        data: {
            labels: etiquetas,
            datasets: [{
                label: "Temperatura (°C)",
                data: serieTemp,
                backgroundColor: serieTemp.map(t => colorPorTemperatura(t)),
                borderRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { color: "#475569", font: { size: 11 } }, grid: { display: false } },
                y: { ticks: { color: "#475569", font: { size: 11 } }, grid: { color: "#e2e8f0" } }
            }
        }
    });

    // 2. Gráfico lineal sin curvas (tension: 0) para tendencia
    const deltaTotal = serieTemp.length >= 2 ? +(serieTemp[serieTemp.length - 1] - serieTemp[0]).toFixed(1) : 0;
    const badgeTendencia = document.getElementById("indicador-tendencia");
    if (deltaTotal > 0) {
        badgeTendencia.textContent = `▲ Subió (+${deltaTotal} °C)`;
        badgeTendencia.className = "text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700";
    } else if (deltaTotal < 0) {
        badgeTendencia.textContent = `▼ Bajó (${deltaTotal} °C)`;
        badgeTendencia.className = "text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-cyan-100 text-cyan-700";
    } else {
        badgeTendencia.textContent = "= Estable (0.0 °C)";
        badgeTendencia.className = "text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700";
    }

    charts.tendenciaRecta = new Chart(document.getElementById("grafico-tendencia-recta"), {
        type: "line",
        data: {
            labels: etiquetas,
            datasets: [{
                label: "Temperatura (°C)",
                data: serieTemp,
                borderColor: COLOR_AMBAR,
                backgroundColor: COLOR_AMBAR,
                borderWidth: 2.5,
                tension: 0,
                pointRadius: 3.5,
                pointBackgroundColor: COLOR_CALIDO
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { color: "#475569", font: { size: 11 } }, grid: { display: false } },
                y: { ticks: { color: "#475569", font: { size: 11 } }, grid: { color: "#e2e8f0" } }
            }
        }
    });

    // 3. Gráfico de niveles de humedad
    const ctxHum = document.getElementById("grafico-humedad").getContext("2d");
    const gradHum = ctxHum.createLinearGradient(0, 0, 0, 210);
    gradHum.addColorStop(0, "rgba(6, 182, 212, 0.28)");
    gradHum.addColorStop(1, "rgba(6, 182, 212, 0.02)");

    charts.humedad = new Chart(ctxHum, {
        type: "line",
        data: {
            labels: etiquetas,
            datasets: [{
                label: "Humedad Relativa (%)",
                data: serieHum,
                borderColor: COLOR_OPUESTO,
                backgroundColor: gradHum,
                fill: true,
                tension: 0.25,
                pointRadius: 3,
                pointBackgroundColor: COLOR_OPUESTO
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { color: "#475569", font: { size: 11 } }, grid: { display: false } },
                y: { min: 0, max: 100, ticks: { color: "#475569", font: { size: 11 } }, grid: { color: "#e2e8f0" } }
            }
        }
    });
}

function obtenerMesReferenciaTabla() {
    const mesSel = document.getElementById("filtro-mes").value;
    if (mesSel !== "all") return parseInt(mesSel, 10);

    const trimestreSel = document.getElementById("filtro-trimestre").value;
    const anioSel = parseInt(document.getElementById("filtro-anio").value, 10);
    const limite = obtenerLimiteMesAnterior();

    if (trimestreSel !== "all") {
        const ultimoMesTrimestre = { Q1: 2, Q2: 5, Q3: 8, Q4: 11 }[trimestreSel];
        return anioSel === limite.anioDefecto ? Math.min(ultimoMesTrimestre, limite.mesMaxIndex) : ultimoMesTrimestre;
    }

    return anioSel === limite.anioDefecto ? limite.mesMaxIndex : 11;
}

function promedioMesEnSerie(registros, mesIndex) {
    const filtrados = registros.filter(r => r.mes === mesIndex);
    if (!filtrados.length) return null;
    return +(filtrados.reduce((a, b) => a + b.media, 0) / filtrados.length).toFixed(1);
}

function actualizarTablaProvincias() {
    if (!datosPorProvincia.length) return;

    const provSel = document.getElementById("filtro-provincia").value;
    const anio = parseInt(document.getElementById("filtro-anio").value, 10);
    const mesRef = obtenerMesReferenciaTabla();
    const nombreMes = NOMBRES_MESES_LARGOS[mesRef];

    document.getElementById("col-mes-actual").textContent = `${nombreMes} ${anio}`;
    document.getElementById("col-mes-anterior").textContent = `${nombreMes} ${anio - 1}`;

    let listaProvincias = datosPorProvincia;
    if (provSel !== "all") {
        const single = datosPorProvincia[parseInt(provSel, 10)];
        listaProvincias = single ? [single] : [];
        document.getElementById("subtitulo-tabla").textContent = `Comparativa para ${single.nombre} (${nombreMes})`;
    } else {
        document.getElementById("subtitulo-tabla").textContent = `Todas las provincias (24) • ${nombreMes} ${anio} vs ${nombreMes} ${anio - 1} (scroll interno para ver las demás)`;
    }

    const tbody = document.getElementById("cuerpo-tabla-provincias");
    tbody.innerHTML = listaProvincias.map(p => {
        const promActual = promedioMesEnSerie(p.registros, mesRef);
        const pAnteriorObj = datosAnioAnteriorPorProvincia[p.index];
        const promAnterior = pAnteriorObj ? promedioMesEnSerie(pAnteriorObj.registros, mesRef) : null;

        const actualTxt = promActual !== null ? `${promActual.toFixed(1)} °C` : "N/D";
        const anteriorTxt = promAnterior !== null ? `${promAnterior.toFixed(1)} °C` : "N/D";

        let varianzaTxt = "N/D";
        let estadoHtml = `<span class="text-xs text-slate-400">Sin dato</span>`;

        if (promActual !== null && promAnterior !== null) {
            const diff = +(promActual - promAnterior).toFixed(1);
            varianzaTxt = `${diff > 0 ? "+" : ""}${diff.toFixed(1)} °C`;
            if (diff > 0) {
                estadoHtml = `<span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700">Mayor</span>`;
            } else if (diff < 0) {
                estadoHtml = `<span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-cyan-100 text-cyan-700">Menor</span>`;
            } else {
                estadoHtml = `<span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700">Igual</span>`;
            }
        }

        return `
            <tr class="hover:bg-slate-50 transition">
                <td class="py-2.5 px-4 font-medium text-slate-800">${p.nombre}</td>
                <td class="py-2.5 px-4 text-orange-600 font-semibold">${actualTxt}</td>
                <td class="py-2.5 px-4 text-slate-600">${anteriorTxt}</td>
                <td class="py-2.5 px-4 font-mono text-slate-700">${varianzaTxt}</td>
                <td class="py-2.5 px-4">${estadoHtml}</td>
            </tr>
        `;
    }).join("");
}
