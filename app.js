const PROVINCIAS_ECUADOR = [
    { nombre: "Azuay (Cuenca)", region: "Sierra", lat: -2.9001, lon: -79.0059 },
    { nombre: "Bolívar (Guaranda)", region: "Sierra", lat: -1.5926, lon: -79.0010 },
    { nombre: "Cañar (Azogues)", region: "Sierra", lat: -2.7397, lon: -78.8486 },
    { nombre: "Carchi (Tulcán)", region: "Sierra", lat: 0.8119, lon: -77.7173 },
    { nombre: "Chimborazo (Riobamba)", region: "Sierra", lat: -1.6635, lon: -78.6546 },
    { nombre: "Cotopaxi (Latacunga)", region: "Sierra", lat: -0.9346, lon: -78.6155 },
    { nombre: "El Oro (Machala)", region: "Costa", lat: -3.2581, lon: -79.9554 },
    { nombre: "Esmeraldas", region: "Costa", lat: 0.9682, lon: -79.6517 },
    { nombre: "Galápagos (Pto. Baquerizo)", region: "Insular", lat: -0.9017, lon: -89.6102 },
    { nombre: "Guayas (Guayaquil)", region: "Costa", lat: -2.1894, lon: -79.8891 },
    { nombre: "Imbabura (Ibarra)", region: "Sierra", lat: 0.3517, lon: -78.1223 },
    { nombre: "Loja", region: "Sierra", lat: -3.9931, lon: -79.2042 },
    { nombre: "Los Ríos (Babahoyo)", region: "Costa", lat: -1.8022, lon: -79.5344 },
    { nombre: "Manabí (Portoviejo)", region: "Costa", lat: -1.0546, lon: -80.4544 },
    { nombre: "Morona Santiago (Macas)", region: "Oriente", lat: -2.3087, lon: -78.1114 },
    { nombre: "Napo (Tena)", region: "Oriente", lat: -0.9938, lon: -77.8129 },
    { nombre: "Orellana (El Coca)", region: "Oriente", lat: -0.4665, lon: -76.9872 },
    { nombre: "Pastaza (Puyo)", region: "Oriente", lat: -1.4837, lon: -78.0026 },
    { nombre: "Pichincha (Quito)", region: "Sierra", lat: -0.1807, lon: -78.4678 },
    { nombre: "Santa Elena", region: "Costa", lat: -2.2262, lon: -80.8587 },
    { nombre: "Santo Domingo", region: "Costa", lat: -0.2531, lon: -79.1754 },
    { nombre: "Sucumbíos (Nueva Loja)", region: "Oriente", lat: 0.0847, lon: -76.8828 },
    { nombre: "Tungurahua (Ambato)", region: "Sierra", lat: -1.2491, lon: -78.6168 },
    { nombre: "Zamora Chinchipe", region: "Oriente", lat: -4.0692, lon: -78.9567 }
];

const REGION_POR_DEFECTO = "Costa";
const NOMBRES_MESES_CORTOS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const NOMBRES_MESES_LARGOS = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

// Paleta de 3 colores principales: 2 cálidos oscuros (#7C2D12, #B45309) y 1 opuesto (#0E7490)
const COLOR_CALIDO_OSC = "#7C2D12";
const COLOR_AMBAR_OSC = "#B45309";
const COLOR_OPUESTO_OSC = "#0E7490";

const PREFIJO_STORAGE = "clima_ec_v1_";
const cacheMemoria = new Map();

let datosPorProvincia = [];
let datosAnioAnteriorPorProvincia = [];
let tokenConsultaActual = 0;

let charts = {
    dispersionXY: null,
    barrasMes: null,
    tendenciaRecta: null,
    humedad: null,
    lluviasMes: null
};

document.addEventListener("DOMContentLoaded", () => {
    inicializarSelectores();
    cargarDatosDesdeAPI();
});

function colorPorTemperatura(temp) {
    if (temp === null || temp === undefined || Number.isNaN(temp)) return "#94a3b8";
    if (temp >= 24) return COLOR_CALIDO_OSC;
    if (temp >= 18) return COLOR_AMBAR_OSC;
    return COLOR_OPUESTO_OSC;
}

function obtenerLimiteMesAnterior() {
    const hoy = new Date();
    const anioActual = hoy.getFullYear();
    const mesActual = hoy.getMonth();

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

function leerLocalStorage(clave) {
    try {
        const raw = localStorage.getItem(PREFIJO_STORAGE + clave);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch (_) {
        return null;
    }
}

function guardarLocalStorage(clave, valor) {
    try {
        localStorage.setItem(PREFIJO_STORAGE + clave, JSON.stringify(valor));
    } catch (_) {
        // Si localStorage está lleno o bloqueado, se ignora sin afectar la ejecución
    }
}

function obtenerProvinciasPorRegion(regionSel) {
    const regionValida = ["Costa", "Sierra", "Oriente", "Insular"].includes(regionSel)
        ? regionSel
        : REGION_POR_DEFECTO;

    return PROVINCIAS_ECUADOR
        .map((prov, index) => ({ ...prov, index }))
        .filter(p => p.region === regionValida);
}

function poblarOpcionesProvincia(regionSel) {
    const selProvincia = document.getElementById("filtro-provincia");
    const candidatas = obtenerProvinciasPorRegion(regionSel);

    selProvincia.innerHTML = "";
    const optTodas = document.createElement("option");
    optTodas.value = "all";
    optTodas.textContent = `Todas (${regionSel})`;
    selProvincia.appendChild(optTodas);

    candidatas.forEach(prov => {
        const option = document.createElement("option");
        option.value = String(prov.index);
        option.textContent = prov.nombre;
        selProvincia.appendChild(option);
    });

    selProvincia.value = "all";
}

function inicializarSelectores() {
    const selRegion = document.getElementById("filtro-region");
    selRegion.value = REGION_POR_DEFECTO;
    poblarOpcionesProvincia(REGION_POR_DEFECTO);

    const limite = obtenerLimiteMesAnterior();
    const selAnio = document.getElementById("filtro-anio");
    for (let y = limite.anioDefecto; y >= 2021; y--) {
        const option = document.createElement("option");
        option.value = y;
        option.textContent = y;
        selAnio.appendChild(option);
    }

    selRegion.addEventListener("change", (e) => {
        const regionSel = e.target.value;
        poblarOpcionesProvincia(regionSel);
        cargarDatosDesdeAPI();
    });

    document.getElementById("filtro-provincia").addEventListener("change", () => {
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
        opt.disabled = anioSel === limite.anioDefecto && m > limite.mesMaxIndex;
    });

    if (selMes.value !== "all" && parseInt(selMes.value, 10) > limite.mesMaxIndex && anioSel === limite.anioDefecto) {
        selMes.value = "all";
    }
}

function esperar(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchConReintento(url, intentos = 2, esperaBaseMs = 2500) {
    for (let i = 0; i < intentos; i++) {
        try {
            const res = await fetch(url);
            if (res.ok) return await res.json();
            if (res.status === 429 && i < intentos - 1) {
                await esperar(esperaBaseMs * (i + 2));
                continue;
            }
            if (res.status >= 500 && i < intentos - 1) {
                await esperar(esperaBaseMs * (i + 1));
                continue;
            }
            throw new Error(`HTTP ${res.status}`);
        } catch (err) {
            if (i === intentos - 1) throw err;
            await esperar(esperaBaseMs * (i + 1));
        }
    }
}

function parsearRespuestaProvincia(item, idx) {
    if (!item || item.error || !item.daily || !Array.isArray(item.daily.time)) {
        return {
            index: idx,
            nombre: PROVINCIAS_ECUADOR[idx].nombre,
            region: PROVINCIAS_ECUADOR[idx].region,
            registros: []
        };
    }

    const daily = item.daily;
    const registros = daily.time.map((fecha, i) => {
        const mes = parseInt(fecha.split("-")[1], 10) - 1;
        const trimestre = `Q${Math.floor(mes / 3) + 1}`;
        const precip = Array.isArray(daily.precipitation_sum) ? daily.precipitation_sum[i] : null;
        return {
            fecha,
            mes,
            trimestre,
            max: Array.isArray(daily.temperature_2m_max) ? daily.temperature_2m_max[i] : null,
            min: Array.isArray(daily.temperature_2m_min) ? daily.temperature_2m_min[i] : null,
            media: Array.isArray(daily.temperature_2m_mean) ? daily.temperature_2m_mean[i] : null,
            humedad: Array.isArray(daily.relative_humidity_2m_mean) ? daily.relative_humidity_2m_mean[i] : null,
            llovio: precip !== null && precip !== undefined && precip > 0.1 ? 1 : 0
        };
    }).filter(r => typeof r.media === "number" && !Number.isNaN(r.media));

    return {
        index: idx,
        nombre: PROVINCIAS_ECUADOR[idx].nombre,
        region: PROVINCIAS_ECUADOR[idx].region,
        registros
    };
}

// Consulta una sola provincia a la vez para un año dado, usando caché en memoria y localStorage
async function fetchUnaProvincia(provObj, anio, incluirDetalles) {
    const rango = rangoFechasAnio(anio);
    const tipo = incluirDetalles ? "full" : "mean";
    const claveCache = `${provObj.index}_${anio}_${rango.fin}_${tipo}`;

    if (cacheMemoria.has(claveCache)) {
        return cacheMemoria.get(claveCache);
    }

    const guardada = leerLocalStorage(claveCache);
    if (guardada && Array.isArray(guardada.registros) && guardada.registros.length > 0) {
        cacheMemoria.set(claveCache, guardada);
        return guardada;
    }

    const vars = incluirDetalles
        ? "temperature_2m_max,temperature_2m_min,temperature_2m_mean,relative_humidity_2m_mean,precipitation_sum"
        : "temperature_2m_mean";

    const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${provObj.lat}&longitude=${provObj.lon}&start_date=${rango.inicio}&end_date=${rango.fin}&daily=${vars}&timezone=America%2FGuayaquil`;

    try {
        const json = await fetchConReintento(url);
        const item = Array.isArray(json) ? json[0] : json;
        const parsed = parsearRespuestaProvincia(item, provObj.index);
        if (parsed.registros.length > 0) {
            cacheMemoria.set(claveCache, parsed);
            guardarLocalStorage(claveCache, parsed);
        }
        return parsed;
    } catch (err) {
        console.warn(`Error en ${provObj.nombre} (${anio}):`, err.message);
        return {
            index: provObj.index,
            nombre: provObj.nombre,
            region: provObj.region,
            registros: []
        };
    }
}

async function cargarDatosDesdeAPI() {
    const token = ++tokenConsultaActual;
    const dot = document.getElementById("estado-api");
    const txtActualizacion = document.getElementById("ultima-actualizacion");
    dot.className = "w-2 h-2 rounded-full bg-[#B45309] animate-pulse inline-block";

    const regionSel = document.getElementById("filtro-region").value;
    const anio = parseInt(document.getElementById("filtro-anio").value, 10);
    const candidatas = obtenerProvinciasPorRegion(regionSel);

    datosPorProvincia = [];
    datosAnioAnteriorPorProvincia = [];

    // Peticiones una a la vez dentro de la región seleccionada
    for (let i = 0; i < candidatas.length; i++) {
        if (token !== tokenConsultaActual) return;
        const prov = candidatas[i];
        txtActualizacion.textContent = `${i + 1}/${candidatas.length} ${prov.nombre.split(" ")[0]}...`;

        const actual = await fetchUnaProvincia(prov, anio, true);
        if (token !== tokenConsultaActual) return;
        datosPorProvincia.push(actual);

        if (i < candidatas.length - 1) {
            await esperar(500);
        }
    }

    for (let i = 0; i < candidatas.length; i++) {
        if (token !== tokenConsultaActual) return;
        const prov = candidatas[i];
        const anterior = await fetchUnaProvincia(prov, anio - 1, false);
        if (token !== tokenConsultaActual) return;
        datosAnioAnteriorPorProvincia.push(anterior);

        if (i < candidatas.length - 1) {
            await esperar(400);
        }
    }

    const tieneDatos = datosPorProvincia.some(p => p.registros.length > 0);
    if (tieneDatos) {
        const ahora = new Date();
        txtActualizacion.textContent = ahora.toLocaleString("es-EC", {
            dateStyle: "short",
            timeStyle: "medium"
        });
        dot.className = "w-2 h-2 rounded-full bg-[#0E7490] inline-block";
        aplicarFiltrosLocales();
        actualizarTablaProvincias();
    } else {
        dot.className = "w-2 h-2 rounded-full bg-[#7C2D12] inline-block";
        txtActualizacion.textContent = "Sin datos / Límite API";
        actualizarKPIs([]);
        destruirGraficos();
        actualizarTablaProvincias();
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
    let puntosDispersion = [];

    if (provSel === "all") {
        const mapaFecha = new Map();

        datosPorProvincia.forEach(p => {
            const regs = filtrarSerie(p.registros);
            if (regs.length) {
                const tProm = regs.reduce((a, b) => a + b.media, 0) / regs.length;
                const hums = regs.map(r => r.humedad).filter(h => h !== null);
                if (hums.length) {
                    const hProm = hums.reduce((a, b) => a + b, 0) / hums.length;
                    puntosDispersion.push({
                        x: +tProm.toFixed(1),
                        y: +hProm.toFixed(1),
                        label: p.nombre
                    });
                }
            }

            regs.forEach(r => {
                if (!mapaFecha.has(r.fecha)) {
                    mapaFecha.set(r.fecha, { fecha: r.fecha, mes: r.mes, trimestre: r.trimestre, maxs: [], mins: [], medias: [], hums: [], lluvias: [] });
                }
                const item = mapaFecha.get(r.fecha);
                if (r.max !== null) item.maxs.push(r.max);
                if (r.min !== null) item.mins.push(r.min);
                item.medias.push(r.media);
                if (r.humedad !== null) item.hums.push(r.humedad);
                item.lluvias.push(r.llovio);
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
                humedad: item.hums.length ? item.hums.reduce((a, b) => a + b, 0) / item.hums.length : null,
                llovio: (item.lluvias.reduce((a, b) => a + b, 0) / item.lluvias.length) >= 0.25 ? 1 : 0
            }));
    } else {
        const pObj = datosPorProvincia.find(p => String(p.index) === String(provSel));
        registrosFiltrados = pObj ? filtrarSerie(pObj.registros) : [];

        puntosDispersion = registrosFiltrados
            .filter(r => r.media !== null && r.humedad !== null)
            .map(r => ({
                x: +r.media.toFixed(1),
                y: +r.humedad.toFixed(1),
                label: `${pObj.nombre} (${r.fecha})`
            }));
    }

    actualizarKPIs(registrosFiltrados);
    actualizarGraficos(registrosFiltrados, puntosDispersion, mesSel !== "all");
}

function actualizarKPIs(datos) {
    if (!datos.length) {
        document.getElementById("kpi-max").textContent = "-- °C";
        document.getElementById("kpi-min").textContent = "-- °C";
        document.getElementById("kpi-humedad").textContent = "-- %";
        document.getElementById("kpi-amplitud").textContent = "-- °C";
        return;
    }

    const maxVals = datos.map(d => d.max).filter(v => v !== null);
    const minVals = datos.map(d => d.min).filter(v => v !== null);
    const humVals = datos.map(d => d.humedad).filter(v => v !== null);
    const rangosDiarios = datos.filter(d => d.max !== null && d.min !== null).map(d => d.max - d.min);

    document.getElementById("kpi-max").textContent = maxVals.length ? `${Math.max(...maxVals).toFixed(1)} °C` : "-- °C";
    document.getElementById("kpi-min").textContent = minVals.length ? `${Math.min(...minVals).toFixed(1)} °C` : "-- °C";
    document.getElementById("kpi-humedad").textContent = humVals.length
        ? `${(humVals.reduce((a, b) => a + b, 0) / humVals.length).toFixed(1)} %`
        : "-- %";
    document.getElementById("kpi-amplitud").textContent = rangosDiarios.length
        ? `${(rangosDiarios.reduce((a, b) => a + b, 0) / rangosDiarios.length).toFixed(1)} °C`
        : "-- °C";
}

function destruirGraficos() {
    Object.keys(charts).forEach(k => {
        if (charts[k]) {
            charts[k].destroy();
            charts[k] = null;
        }
    });
}

function actualizarGraficos(datos, puntosDispersion, vistaDiaria) {
    destruirGraficos();
    if (!datos.length) return;

    let etiquetas = [];
    let serieTemp = [];
    let serieHum = [];
    let serieLluvias = [];

    if (vistaDiaria) {
        etiquetas = datos.map(d => d.fecha.slice(8));
        serieTemp = datos.map(d => +d.media.toFixed(1));
        serieHum = datos.map(d => (d.humedad !== null ? +d.humedad.toFixed(1) : null));
        serieLluvias = datos.map(d => d.llovio);
        document.getElementById("etiqueta-barras").textContent = "Diario";
    } else {
        const grupos = {};
        datos.forEach(d => {
            if (!grupos[d.mes]) grupos[d.mes] = { temps: [], hums: [], lluvias: 0 };
            grupos[d.mes].temps.push(d.media);
            if (d.humedad !== null) grupos[d.mes].hums.push(d.humedad);
            grupos[d.mes].lluvias += d.llovio;
        });
        Object.keys(grupos).sort((a, b) => a - b).forEach(m => {
            etiquetas.push(NOMBRES_MESES_CORTOS[m]);
            const tAvg = grupos[m].temps.reduce((a, b) => a + b, 0) / grupos[m].temps.length;
            serieTemp.push(+tAvg.toFixed(1));
            const hAvg = grupos[m].hums.length
                ? grupos[m].hums.reduce((a, b) => a + b, 0) / grupos[m].hums.length
                : null;
            serieHum.push(hAvg !== null ? +hAvg.toFixed(1) : null);
            serieLluvias.push(grupos[m].lluvias);
        });
        document.getElementById("etiqueta-barras").textContent = "Mensual";
    }

    const totalLluvias = serieLluvias.reduce((a, b) => a + b, 0);
    document.getElementById("total-lluvias-badge").textContent = `Total: ${totalLluvias} días`;

    // 1. GRÁFICO DE DISPERSIÓN XY: Temperatura vs Humedad
    charts.dispersionXY = new Chart(document.getElementById("grafico-dispersion-xy"), {
        type: "scatter",
        data: {
            datasets: [{
                label: "Temp (°C) vs Humedad (%)",
                data: puntosDispersion,
                backgroundColor: puntosDispersion.map(p => colorPorTemperatura(p.x)),
                borderColor: "#1e293b",
                borderWidth: 1,
                pointRadius: puntosDispersion.length > 60 ? 3.5 : 5.5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: ctx => {
                            const pt = ctx.raw;
                            return `${pt.label}: ${pt.x}°C | ${pt.y}% HR`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: { display: true, text: "Temperatura (°C)", color: "#475569", font: { size: 10, weight: "600" } },
                    ticks: { color: "#475569", font: { size: 9 } },
                    grid: { color: "#e2e8f0" }
                },
                y: {
                    title: { display: true, text: "Humedad (%)", color: "#475569", font: { size: 10, weight: "600" } },
                    ticks: { color: "#475569", font: { size: 9 } },
                    grid: { color: "#e2e8f0" }
                }
            }
        }
    });

    // 2. TENDENCIA LINEAL SIN CURVAS (tension: 0)
    const deltaTotal = serieTemp.length >= 2 ? +(serieTemp[serieTemp.length - 1] - serieTemp[0]).toFixed(1) : 0;
    const badgeTendencia = document.getElementById("indicador-tendencia");
    if (deltaTotal > 0) {
        badgeTendencia.textContent = `▲ +${deltaTotal}°`;
        badgeTendencia.className = "text-[9px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-[#7C2D12]";
    } else if (deltaTotal < 0) {
        badgeTendencia.textContent = `▼ ${deltaTotal}°`;
        badgeTendencia.className = "text-[9px] font-semibold px-2 py-0.5 rounded-full bg-cyan-100 text-[#0E7490]";
    } else {
        badgeTendencia.textContent = "= 0.0°";
        badgeTendencia.className = "text-[9px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700";
    }

    charts.tendenciaRecta = new Chart(document.getElementById("grafico-tendencia-recta"), {
        type: "line",
        data: {
            labels: etiquetas,
            datasets: [{
                label: "Temp. (°C)",
                data: serieTemp,
                borderColor: COLOR_AMBAR_OSC,
                backgroundColor: COLOR_AMBAR_OSC,
                borderWidth: 2,
                tension: 0,
                pointRadius: 2.5,
                pointBackgroundColor: COLOR_CALIDO_OSC
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { color: "#475569", font: { size: 9 } }, grid: { display: false } },
                y: { ticks: { color: "#475569", font: { size: 9 } }, grid: { color: "#e2e8f0" } }
            }
        }
    });

    // 3. BARRAS TEMP. MES A MES
    charts.barrasMes = new Chart(document.getElementById("grafico-barras-mes"), {
        type: "bar",
        data: {
            labels: etiquetas,
            datasets: [{
                label: "Temp. (°C)",
                data: serieTemp,
                backgroundColor: serieTemp.map(t => colorPorTemperatura(t)),
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { color: "#475569", font: { size: 9 } }, grid: { display: false } },
                y: { ticks: { color: "#475569", font: { size: 9 } }, grid: { color: "#e2e8f0" } }
            }
        }
    });

    // 4. NIVELES DE HUMEDAD (%)
    const ctxHum = document.getElementById("grafico-humedad").getContext("2d");
    const gradHum = ctxHum.createLinearGradient(0, 0, 0, 110);
    gradHum.addColorStop(0, "rgba(14, 116, 144, 0.25)");
    gradHum.addColorStop(1, "rgba(14, 116, 144, 0.02)");

    charts.humedad = new Chart(ctxHum, {
        type: "line",
        data: {
            labels: etiquetas,
            datasets: [{
                label: "Humedad (%)",
                data: serieHum,
                borderColor: COLOR_OPUESTO_OSC,
                backgroundColor: gradHum,
                fill: true,
                tension: 0.25,
                pointRadius: 2,
                pointBackgroundColor: COLOR_OPUESTO_OSC
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { color: "#475569", font: { size: 9 } }, grid: { display: false } },
                y: { min: 0, max: 100, ticks: { color: "#475569", font: { size: 9 } }, grid: { color: "#e2e8f0" } }
            }
        }
    });

    // 5. GRÁFICO EXTRA: NÚMERO DE LLUVIAS REGISTRADAS X MES (Lineal con Curva)
    const ctxLluvia = document.getElementById("grafico-lluvias-mes").getContext("2d");
    const gradLluvia = ctxLluvia.createLinearGradient(0, 0, 0, 110);
    gradLluvia.addColorStop(0, "rgba(124, 45, 18, 0.20)");
    gradLluvia.addColorStop(1, "rgba(124, 45, 18, 0.01)");

    charts.lluviasMes = new Chart(ctxLluvia, {
        type: "line",
        data: {
            labels: etiquetas,
            datasets: [{
                label: vistaDiaria ? "Lluvia (1=Sí, 0=No)" : "Días con lluvia",
                data: serieLluvias,
                borderColor: COLOR_CALIDO_OSC,
                backgroundColor: gradLluvia,
                fill: true,
                tension: 0.42,
                borderWidth: 2,
                pointRadius: 2.5,
                pointBackgroundColor: COLOR_AMBAR_OSC
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { color: "#475569", font: { size: 9 } }, grid: { display: false } },
                y: {
                    beginAtZero: true,
                    ticks: { color: "#475569", font: { size: 9 }, precision: 0 },
                    grid: { color: "#e2e8f0" }
                }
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
    const regionSel = document.getElementById("filtro-region").value;
    const anio = parseInt(document.getElementById("filtro-anio").value, 10);
    const mesRef = obtenerMesReferenciaTabla();
    const nombreMes = NOMBRES_MESES_LARGOS[mesRef];

    document.getElementById("col-mes-actual").textContent = `${nombreMes} ${anio}`;
    document.getElementById("col-mes-anterior").textContent = `${nombreMes} ${anio - 1}`;

    let listaProvincias = datosPorProvincia;
    if (provSel !== "all") {
        const single = datosPorProvincia.find(p => String(p.index) === String(provSel));
        listaProvincias = single ? [single] : [];
        document.getElementById("subtitulo-tabla").textContent = single ? `${single.nombre} • ${nombreMes}` : nombreMes;
    } else {
        document.getElementById("subtitulo-tabla").textContent = `${listaProvincias.length} provincias (${regionSel}) • ${nombreMes} ${anio} vs ${nombreMes} ${anio - 1} (scroll interno)`;
    }

    const mapaAnterior = new Map(datosAnioAnteriorPorProvincia.map(p => [p.index, p]));

    const tbody = document.getElementById("cuerpo-tabla-provincias");
    tbody.innerHTML = listaProvincias.map(p => {
        const promActual = promedioMesEnSerie(p.registros, mesRef);
        const pAnteriorObj = mapaAnterior.get(p.index);
        const promAnterior = pAnteriorObj ? promedioMesEnSerie(pAnteriorObj.registros, mesRef) : null;

        const actualTxt = promActual !== null ? `${promActual.toFixed(1)} °C` : "N/D";
        const anteriorTxt = promAnterior !== null ? `${promAnterior.toFixed(1)} °C` : "N/D";

        let varianzaTxt = "N/D";
        let estadoHtml = `<span class="text-[10px] text-slate-400">Sin dato</span>`;

        if (promActual !== null && promAnterior !== null) {
            const diff = +(promActual - promAnterior).toFixed(1);
            varianzaTxt = `${diff > 0 ? "+" : ""}${diff.toFixed(1)} °C`;
            if (diff > 0) {
                estadoHtml = `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-[#7C2D12]">Mayor</span>`;
            } else if (diff < 0) {
                estadoHtml = `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-100 text-[#0E7490]">Menor</span>`;
            } else {
                estadoHtml = `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">Igual</span>`;
            }
        }

        return `
            <tr class="hover:bg-slate-50 transition">
                <td class="py-1.5 px-3 font-medium text-slate-800">${p.nombre}</td>
                <td class="py-1.5 px-3 text-[#7C2D12] font-semibold">${actualTxt}</td>
                <td class="py-1.5 px-3 text-slate-600">${anteriorTxt}</td>
                <td class="py-1.5 px-3 font-mono text-slate-700">${varianzaTxt}</td>
                <td class="py-1.5 px-3">${estadoHtml}</td>
            </tr>
        `;
    }).join("");
}
