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

// 3 colores principales: 2 cálidos (#F97316 naranja, #FBBF24 ámbar) y 1 opuesto frío (#06B6D4 cian)
const COLOR_CALIDO = "#F97316";
const COLOR_AMBAR = "#FBBF24";
const COLOR_OPUESTO = "#06B6D4";

let datosProvinciaSeleccionada = [];
let resumenProvinciasMapaYTabla = [];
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
    actualizarTodoDesdeAPI();
});

function inicializarMapa() {
    mapaLeaflet = L.map("mapa-ecuador").setView([-1.8312, -78.1834], 6);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        attribution: "&copy; OpenStreetMap &copy; CARTO",
        maxZoom: 18
    }).addTo(mapaLeaflet);
    capaCirculos = L.layerGroup().addTo(mapaLeaflet);
}

function colorPorTemperatura(temp) {
    if (temp === null || temp === undefined || Number.isNaN(temp)) return "#64748b";
    if (temp >= 24) return COLOR_CALIDO;
    if (temp >= 18) return COLOR_AMBAR;
    return COLOR_OPUESTO;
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

    const selAnio = document.getElementById("filtro-anio");
    const anioActual = new Date().getFullYear();
    for (let y = anioActual; y >= 2021; y--) {
        const option = document.createElement("option");
        option.value = y;
        option.textContent = y;
        selAnio.appendChild(option);
    }

    selProvincia.addEventListener("change", () => {
        aplicarFiltrosLocales();
        actualizarTablaProvincias();
    });

    selAnio.addEventListener("change", actualizarTodoDesdeAPI);

    document.getElementById("filtro-trimestre").addEventListener("change", () => {
        document.getElementById("filtro-mes").value = "all";
        aplicarFiltrosLocales();
    });

    document.getElementById("filtro-mes").addEventListener("change", () => {
        document.getElementById("filtro-trimestre").value = "all";
        aplicarFiltrosLocales();
        actualizarTablaProvincias();
    });
}

function obtenerMesReferencia() {
    const mesSel = document.getElementById("filtro-mes").value;
    if (mesSel !== "all") return parseInt(mesSel, 10);

    const hoy = new Date();
    const haceCincoDias = new Date(hoy);
    haceCincoDias.setDate(hoy.getDate() - 5);
    return haceCincoDias.getMonth();
}

function rangoFechasAnio(anio) {
    const hoy = new Date();
    const inicio = `${anio}-01-01`;
    let fin = `${anio}-12-31`;
    if (anio === hoy.getFullYear()) {
        const haceCincoDias = new Date(hoy);
        haceCincoDias.setDate(hoy.getDate() - 5);
        fin = haceCincoDias.toISOString().split("T")[0];
    }
    return { inicio, fin };
}

async function fetchSerieProvincia(prov, anio) {
    const { inicio, fin } = rangoFechasAnio(anio);
    const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${prov.lat}&longitude=${prov.lon}&start_date=${inicio}&end_date=${fin}&daily=temperature_2m_max,temperature_2m_min,temperature_2m_mean,relative_humidity_2m_mean&timezone=America%2FGuayaquil`;
    const res = await fetch(url);
    const data = await res.json();

    return data.daily.time.map((fecha, i) => {
        const mes = parseInt(fecha.split("-")[1], 10) - 1;
        const trimestre = `Q${Math.floor(mes / 3) + 1}`;
        return {
            fecha,
            mes,
            trimestre,
            max: data.daily.temperature_2m_max[i],
            min: data.daily.temperature_2m_min[i],
            media: data.daily.temperature_2m_mean[i],
            humedad: data.daily.relative_humidity_2m_mean ? data.daily.relative_humidity_2m_mean[i] : null
        };
    }).filter(d => d.media !== null);
}

async function actualizarTodoDesdeAPI() {
    const dot = document.getElementById("estado-api");
    const txtActualizacion = document.getElementById("ultima-actualizacion");
    dot.className = "w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse inline-block";
    txtActualizacion.textContent = "Consultando API...";

    const anio = parseInt(document.getElementById("filtro-anio").value, 10);
    const anioAnterior = anio - 1;
    const mesRef = obtenerMesReferencia();

    try {
        // Consultar todas las provincias en paralelo para el año actual y el año anterior (mes de referencia)
        const resultados = await Promise.all(
            PROVINCIAS_ECUADOR.map(async (prov, idx) => {
                const serieActual = await fetchSerieProvincia(prov, anio);
                const { inicio: iniAnt, fin: finAnt } = rangoFechasAnio(anioAnterior);
                const urlAnt = `https://archive-api.open-meteo.com/v1/archive?latitude=${prov.lat}&longitude=${prov.lon}&start_date=${iniAnt}&end_date=${finAnt}&daily=temperature_2m_mean&timezone=America%2FGuayaquil`;
                const resAnt = await fetch(urlAnt);
                const dataAnt = await resAnt.json();

                const registrosMesActual = serieActual.filter(d => d.mes === mesRef);
                const promMesActual = registrosMesActual.length
                    ? +(registrosMesActual.reduce((a, b) => a + b.media, 0) / registrosMesActual.length).toFixed(1)
                    : null;

                const valoresMesAnterior = [];
                dataAnt.daily.time.forEach((f, i) => {
                    const m = parseInt(f.split("-")[1], 10) - 1;
                    const v = dataAnt.daily.temperature_2m_mean[i];
                    if (m === mesRef && v !== null) valoresMesAnterior.push(v);
                });
                const promMesAnterior = valoresMesAnterior.length
                    ? +(valoresMesAnterior.reduce((a, b) => a + b, 0) / valoresMesAnterior.length).toFixed(1)
                    : null;

                return {
                    index: idx,
                    nombre: prov.nombre,
                    lat: prov.lat,
                    lon: prov.lon,
                    serie: serieActual,
                    promMesActual,
                    promMesAnterior
                };
            })
        );

        resumenProvinciasMapaYTabla = resultados;
        datosProvinciaSeleccionada = resultados;

        const ahora = new Date();
        txtActualizacion.textContent = ahora.toLocaleString("es-EC", {
            dateStyle: "short",
            timeStyle: "medium"
        });
        dot.className = "w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block";

        aplicarFiltrosLocales();
        actualizarTablaProvincias();
    } catch (err) {
        console.error(err);
        dot.className = "w-2.5 h-2.5 rounded-full bg-orange-500 inline-block";
        txtActualizacion.textContent = "Error al consultar API";
    }
}

function filtrarRegistros(registros) {
    const trimestreSel = document.getElementById("filtro-trimestre").value;
    const mesSel = document.getElementById("filtro-mes").value;

    let res = registros;
    if (trimestreSel !== "all") res = res.filter(d => d.trimestre === trimestreSel);
    if (mesSel !== "all") res = res.filter(d => d.mes === parseInt(mesSel, 10));
    return res;
}

function aplicarFiltrosLocales() {
    const provSel = document.getElementById("filtro-provincia").value;
    const trimestreSel = document.getElementById("filtro-trimestre").value;
    const mesSel = document.getElementById("filtro-mes").value;

    // 1. Preparar datos filtrados para KPIs y gráficos de serie
    let registrosFiltrados = [];
    if (provSel === "all") {
        // Promedio diario across todas las provincias para los registros filtrados
        const mapaFecha = new Map();
        resumenProvinciasMapaYTabla.forEach(p => {
            filtrarRegistros(p.serie).forEach(r => {
                if (!mapaFecha.has(r.fecha)) {
                    mapaFecha.set(r.fecha, { fecha: r.fecha, mes: r.mes, trimestre: r.trimestre, maxs: [], mins: [], medias: [], hums: [] });
                }
                const item = mapaFecha.get(r.fecha);
                item.maxs.push(r.max);
                item.mins.push(r.min);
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
                max: Math.max(...item.maxs),
                min: Math.min(...item.mins),
                media: item.medias.reduce((a, b) => a + b, 0) / item.medias.length,
                humedad: item.hums.length ? item.hums.reduce((a, b) => a + b, 0) / item.hums.length : null
            }));
    } else {
        const provObj = resumenProvinciasMapaYTabla[parseInt(provSel, 10)];
        registrosFiltrados = provObj ? filtrarRegistros(provObj.serie) : [];
    }

    actualizarKPIs(registrosFiltrados);
    actualizarMapaCirculos(provSel, trimestreSel, mesSel);
    actualizarGraficos(registrosFiltrados, mesSel !== "all");
}

function actualizarKPIs(datos) {
    if (!datos.length) {
        document.getElementById("kpi-max").textContent = "-- °C";
        document.getElementById("kpi-min").textContent = "-- °C";
        document.getElementById("kpi-humedad").textContent = "-- %";
        return;
    }

    const maxReg = Math.max(...datos.map(d => d.max));
    const minReg = Math.min(...datos.map(d => d.min));
    const humValidas = datos.map(d => d.humedad).filter(h => h !== null && h !== undefined);
    const humProm = humValidas.length
        ? (humValidas.reduce((a, b) => a + b, 0) / humValidas.length).toFixed(1)
        : "--";

    document.getElementById("kpi-max").textContent = `${maxReg.toFixed(1)} °C`;
    document.getElementById("kpi-min").textContent = `${minReg.toFixed(1)} °C`;
    document.getElementById("kpi-humedad").textContent = `${humProm} %`;
}

function actualizarMapaCirculos(provSel, trimestreSel, mesSel) {
    capaCirculos.clearLayers();

    resumenProvinciasMapaYTabla.forEach(p => {
        const regs = filtrarRegistros(p.serie);
        if (!regs.length) return;
        const tempProm = +(regs.reduce((a, b) => a + b.media, 0) / regs.length).toFixed(1);
        const esSeleccionada = provSel === "all" || parseInt(provSel, 10) === p.index;

        const circulo = L.circleMarker([p.lat, p.lon], {
            radius: esSeleccionada ? 11 : 7,
            fillColor: colorPorTemperatura(tempProm),
            color: esSeleccionada ? "#f8fafc" : "#0f172a",
            weight: esSeleccionada ? 2.5 : 1.2,
            opacity: esSeleccionada ? 1 : 0.45,
            fillOpacity: esSeleccionada ? 0.88 : 0.35
        });

        circulo.bindTooltip(
            `<strong>${p.nombre}</strong><br/>Temp. media: <b>${tempProm} °C</b>`,
            { direction: "top" }
        );
        circulo.addTo(capaCirculos);
    });

    if (provSel !== "all") {
        const p = resumenProvinciasMapaYTabla[parseInt(provSel, 10)];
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
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { color: "#cbd5e1" }, grid: { color: "#334155" } },
                y: { ticks: { color: "#cbd5e1" }, grid: { color: "#334155" } }
            }
        }
    });

    // 2. Gráfico lineal sin curvas (tension: 0) para tendencia subida/bajada
    const deltaTotal = serieTemp.length >= 2 ? +(serieTemp[serieTemp.length - 1] - serieTemp[0]).toFixed(1) : 0;
    const badgeTendencia = document.getElementById("indicador-tendencia");
    if (deltaTotal > 0) {
        badgeTendencia.textContent = `▲ Subió (+${deltaTotal} °C)`;
        badgeTendencia.className = "text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/40";
    } else if (deltaTotal < 0) {
        badgeTendencia.textContent = `▼ Bajó (${deltaTotal} °C)`;
        badgeTendencia.className = "text-xs font-semibold px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40";
    } else {
        badgeTendencia.textContent = "= Estable (0.0 °C)";
        badgeTendencia.className = "text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40";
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
                tension: 0, // Sin curvas: líneas rectas
                pointRadius: 4,
                pointBackgroundColor: COLOR_CALIDO
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: "#cbd5e1" } } },
            scales: {
                x: { ticks: { color: "#cbd5e1" }, grid: { color: "#334155" } },
                y: { ticks: { color: "#cbd5e1" }, grid: { color: "#334155" } }
            }
        }
    });

    // 3. Gráfico de niveles de humedad
    const ctxHum = document.getElementById("grafico-humedad").getContext("2d");
    const gradHum = ctxHum.createLinearGradient(0, 0, 0, 260);
    gradHum.addColorStop(0, "rgba(6, 182, 212, 0.35)");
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
            plugins: { legend: { labels: { color: "#cbd5e1" } } },
            scales: {
                x: { ticks: { color: "#cbd5e1" }, grid: { color: "#334155" } },
                y: { min: 0, max: 100, ticks: { color: "#cbd5e1" }, grid: { color: "#334155" } }
            }
        }
    });
}

function actualizarTablaProvincias() {
    const provSel = document.getElementById("filtro-provincia").value;
    const anio = parseInt(document.getElementById("filtro-anio").value, 10);
    const mesRef = obtenerMesReferencia();
    const nombreMes = NOMBRES_MESES_LARGOS[mesRef];

    document.getElementById("col-mes-actual").textContent = `${nombreMes} ${anio}`;
    document.getElementById("col-mes-anterior").textContent = `${nombreMes} ${anio - 1}`;

    let filas = resumenProvinciasMapaYTabla;
    if (provSel !== "all") {
        const single = resumenProvinciasMapaYTabla[parseInt(provSel, 10)];
        filas = single ? [single] : [];
        document.getElementById("subtitulo-tabla").textContent = `Mostrando provincia seleccionada (${nombreMes})`;
    } else {
        document.getElementById("subtitulo-tabla").textContent = `Todas las provincias (24) • ${nombreMes} ${anio} vs ${nombreMes} ${anio - 1} (scroll interno para ver más)`;
    }

    const tbody = document.getElementById("cuerpo-tabla-provincias");
    if (!filas.length) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-6 px-4 text-center text-slate-400">Sin datos para mostrar.</td></tr>`;
        return;
    }

    tbody.innerHTML = filas.map(p => {
        const actualTxt = p.promMesActual !== null ? `${p.promMesActual.toFixed(1)} °C` : "N/D";
        const anteriorTxt = p.promMesAnterior !== null ? `${p.promMesAnterior.toFixed(1)} °C` : "N/D";

        let varianzaTxt = "N/D";
        let estadoHtml = `<span class="text-xs text-slate-400">Sin dato</span>`;

        if (p.promMesActual !== null && p.promMesAnterior !== null) {
            const diff = +(p.promMesActual - p.promMesAnterior).toFixed(1);
            varianzaTxt = `${diff > 0 ? "+" : ""}${diff.toFixed(1)} °C`;
            if (diff > 0) {
                estadoHtml = `<span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-orange-500/20 text-orange-400">Mayor</span>`;
            } else if (diff < 0) {
                estadoHtml = `<span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300">Menor</span>`;
            } else {
                estadoHtml = `<span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300">Igual</span>`;
            }
        }

        return `
            <tr class="hover:bg-slate-700/40 transition">
                <td class="py-2.5 px-4 font-medium text-slate-100">${p.nombre}</td>
                <td class="py-2.5 px-4 text-amber-300 font-semibold">${actualTxt}</td>
                <td class="py-2.5 px-4 text-slate-300">${anteriorTxt}</td>
                <td class="py-2.5 px-4 font-mono text-slate-200">${varianzaTxt}</td>
                <td class="py-2.5 px-4">${estadoHtml}</td>
            </tr>
        `;
    }).join("");
}
