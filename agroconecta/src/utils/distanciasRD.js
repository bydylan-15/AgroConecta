import { normalizarTexto } from './constants';

/**
 * Coordenadas reales (lat, lng) y posición porcentual (x, y) en el mapa SVG de República Dominicana
 * para las 16 zonas agrícolas y mercados clave de AgroConecta RD.
 */
export const COORDENADAS_RD = {
  azua: { nombre: 'Azua', lat: 18.4532, lng: -70.7349, x: 43, y: 69 },
  bani: { nombre: 'Baní', lat: 18.2796, lng: -70.3319, x: 52, y: 74 },
  barahona: { nombre: 'Barahona', lat: 18.2085, lng: -71.1008, x: 35, y: 78 },
  constanza: { nombre: 'Constanza', lat: 18.9092, lng: -70.745, x: 43, y: 49 },
  higuey: { nombre: 'Higüey', lat: 18.615, lng: -68.7079, x: 89, y: 64 },
  'la romana': { nombre: 'La Romana', lat: 18.4273, lng: -68.9728, x: 82, y: 71 },
  'la vega': { nombre: 'La Vega', lat: 19.2221, lng: -70.5296, x: 48, y: 38 },
  mao: { nombre: 'Mao', lat: 19.5519, lng: -71.0781, x: 35, y: 24 },
  moca: { nombre: 'Moca', lat: 19.3935, lng: -70.526, x: 48, y: 30 },
  'monte plata': { nombre: 'Monte Plata', lat: 18.807, lng: -69.784, x: 64, y: 54 },
  'puerto plata': { nombre: 'Puerto Plata', lat: 19.7934, lng: -70.6884, x: 45, y: 15 },
  'san cristobal': { nombre: 'San Cristóbal', lat: 18.4167, lng: -70.1, x: 57, y: 69 },
  'san francisco de macoris': { nombre: 'San Francisco de Macorís', lat: 19.301, lng: -70.2526, x: 55, y: 34 },
  'san juan': { nombre: 'San Juan', lat: 18.8059, lng: -71.2299, x: 31, y: 55 },
  santiago: { nombre: 'Santiago', lat: 19.4517, lng: -70.697, x: 44, y: 27 },
  'santo domingo': { nombre: 'Santo Domingo', lat: 18.4861, lng: -69.9312, x: 61, y: 67 },
};

const FACTOR_CARRETERA_RD = 1.25;

function aRadianes(grados) {
  return (grados * Math.PI) / 180;
}

/**
 * Calcula la distancia estimada por carretera (km) entre dos provincias/zonas de RD
 * usando Haversine × factor de carretera dominicana (1.25).
 * Devuelve null si alguna zona no está en el catálogo de coordenadas.
 */
export function calcularDistanciaKmRD(zonaA = '', zonaB = '') {
  const keyA = normalizarTexto(zonaA);
  const keyB = normalizarTexto(zonaB);
  if (!keyA || !keyB) return null;
  if (keyA === keyB) return 0;

  const coordA = COORDENADAS_RD[keyA];
  const coordB = COORDENADAS_RD[keyB];
  if (!coordA || !coordB) return null;

  const R = 6371;
  const dLat = aRadianes(coordB.lat - coordA.lat);
  const dLng = aRadianes(coordB.lng - coordA.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aRadianes(coordA.lat)) * Math.cos(aRadianes(coordB.lat)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * FACTOR_CARRETERA_RD);
}

/**
 * Estima tiempo de traslado de carga agrícola en RD (velocidad promedio ~55 km/h).
 */
export function estimarTiempoTransporteRD(distanciaKm) {
  if (distanciaKm === null || distanciaKm === undefined) return '';
  if (distanciaKm === 0) return 'Entrega local (< 45 min)';
  const minutos = Math.max(30, Math.round((distanciaKm / 55) * 60));
  if (minutos < 60) return `~${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto >= 15 ? `~${horas}h ${resto}m` : `~${horas}h`;
}

/**
 * Asigna puntaje progresivo de cercanía (máximo 20 pts) según distancia real en RD.
 */
export function calcularScoreUbicacionRD(zonaOferta, zonaSolicitud) {
  const distanciaKm = calcularDistanciaKmRD(zonaOferta, zonaSolicitud);
  if (distanciaKm === 0) {
    return { score: 20, distanciaKm: 0, nivel: 'misma_zona' };
  }
  if (distanciaKm === null) {
    const misma =
      Boolean(zonaOferta && zonaSolicitud) &&
      normalizarTexto(zonaOferta) === normalizarTexto(zonaSolicitud);
    return { score: misma ? 20 : 8, distanciaKm: null, nivel: misma ? 'misma_zona' : 'desconocida' };
  }
  if (distanciaKm <= 55) return { score: 17, distanciaKm, nivel: 'muy_cercana' };
  if (distanciaKm <= 110) return { score: 13, distanciaKm, nivel: 'cercana' };
  if (distanciaKm <= 180) return { score: 9, distanciaKm, nivel: 'media' };
  return { score: 5, distanciaKm, nivel: 'lejana' };
}
