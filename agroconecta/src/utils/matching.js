import { calcularDiasRestantes } from './formatters';
import { normalizarTexto } from './constants';
import { calcularScoreUbicacionRD, estimarTiempoTransporteRD } from './distanciasRD';

export function calcularCompatibilidad(solicitud, oferta) {
  const razones = [];
  let scorePrecio = 0;
  const precioOferta = Number(oferta.precioOfrecido);
  const presupuesto = Number(solicitud.presupuestoMax);

  if (precioOferta <= presupuesto) {
    const ahorro = presupuesto > 0 ? (presupuesto - precioOferta) / presupuesto : 0;
    scorePrecio = Math.min(35, 30 + ahorro * 5);
    razones.push(`Precio dentro del presupuesto (RD$ ${precioOferta})`);
  } else {
    const exceso = presupuesto > 0 ? (precioOferta - presupuesto) / presupuesto : 1;
    scorePrecio = Math.max(0, 35 * (1 - exceso * 2));
    razones.push(`Precio superior al presupuesto (RD$ ${precioOferta})`);
  }

  const cantOfrecida = Number(oferta.cantidadOfrecida);
  const cantRequerida = Number(solicitud.cantidadRequerida);
  const ratioCantidad = cantRequerida > 0 ? Math.min(1, cantOfrecida / cantRequerida) : 0;
  const scoreCantidad = ratioCantidad * 30;
  const unidadLabel = oferta.unidad || solicitud.unidad || 'uds';
  razones.push(
    ratioCantidad >= 1
      ? `Cubre el 100% de la cantidad (${cantRequerida} ${unidadLabel})`
      : `Cubre el ${Math.round(ratioCantidad * 100)}% del volumen requerido`
  );

  // Puntaje geográfico progresivo con distancias reales en República Dominicana
  const { score: scoreUbicacion, distanciaKm, nivel } = calcularScoreUbicacionRD(
    oferta.ubicacion,
    solicitud.ubicacion
  );
  const tiempoEstimado = estimarTiempoTransporteRD(distanciaKm);

  if (nivel === 'misma_zona') {
    razones.push(`Misma zona geográfica (${oferta.ubicacion} · entrega local)`);
  } else if (distanciaKm !== null) {
    const etiquetaDistancia =
      nivel === 'muy_cercana'
        ? 'Zona muy cercana'
        : nivel === 'cercana'
        ? 'Cercanía favorable'
        : nivel === 'media'
        ? 'Distancia intermedia'
        : 'Ruta larga';
    razones.push(`${etiquetaDistancia} (${oferta.ubicacion} · ~${distanciaKm} km · ${tiempoEstimado})`);
  } else {
    razones.push(`Zona distinta (${oferta.ubicacion || 'N/A'})`);
  }

  const diasRestantes = calcularDiasRestantes(oferta.fechaLimite);
  let scoreFecha = 5;
  const vencido = diasRestantes < 0;

  if (vencido) {
    scoreFecha = 0;
    razones.push(`Lote vencido hace ${Math.abs(diasRestantes)} día(s) — verificar frescura`);
  } else if (diasRestantes <= 3) {
    scoreFecha = 15;
    razones.push(
      diasRestantes === 0
        ? 'Alta prioridad de salida (vence hoy)'
        : `Alta prioridad de salida (vence en ${diasRestantes} día(s))`
    );
  } else if (diasRestantes <= 7) {
    scoreFecha = 10;
    razones.push(`Comercialización próxima (${diasRestantes} días)`);
  } else {
    razones.push(`Lote con margen amplio (${diasRestantes} días)`);
  }

  if (
    solicitud.unidad &&
    oferta.unidad &&
    normalizarTexto(solicitud.unidad) !== normalizarTexto(oferta.unidad)
  ) {
    razones.push(`Nota: unidad ofertada (${oferta.unidad}) distinta a la solicitada (${solicitud.unidad})`);
  }

  const puntajeTotal = Math.round(scorePrecio + scoreCantidad + scoreUbicacion + scoreFecha);
  return {
    ...oferta,
    vencido,
    diasRestantes,
    distanciaKm,
    tiempoEstimado,
    puntajeTotal,
    desglose: {
      precio: Math.round(scorePrecio),
      cantidad: Math.round(scoreCantidad),
      ubicacion: scoreUbicacion,
      fecha: scoreFecha,
    },
    razones,
  };
}

export function ordenarOfertasCompatibles(solicitud, listaOfertas) {
  return listaOfertas
    .map((o) => calcularCompatibilidad(solicitud, o))
    .sort((a, b) => {
      if (a.vencido !== b.vencido) return a.vencido ? 1 : -1;
      return b.puntajeTotal - a.puntajeTotal;
    });
}
