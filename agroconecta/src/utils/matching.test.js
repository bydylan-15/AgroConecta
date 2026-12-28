import { describe, it, expect } from 'vitest';
import { calcularCompatibilidad, ordenarOfertasCompatibles } from './matching';

const fechaEnDias = (dias) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + dias);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

describe('calcularCompatibilidad y ordenarOfertasCompatibles', () => {
  const solicitudBase = {
    productoRequerido: 'Tomates Barceló',
    cantidadRequerida: 100,
    unidad: 'kg',
    presupuestoMax: 50,
    ubicacion: 'San Cristóbal',
  };

  it('asigna puntaje alto cuando cumple precio, volumen, misma zona (sin distinguir tildes) y vencimiento próximo', () => {
    const oferta = {
      id: 'of-1',
      precioOfrecido: 45,
      cantidadOfrecida: 120,
      unidad: 'kg',
      ubicacion: 'san cristobal',
      fechaLimite: fechaEnDias(2),
    };

    const res = calcularCompatibilidad(solicitudBase, oferta);
    expect(res.vencido).toBe(false);
    expect(res.desglose.precio).toBeGreaterThanOrEqual(30);
    expect(res.desglose.cantidad).toBe(30);
    expect(res.desglose.ubicacion).toBe(20);
    expect(res.desglose.fecha).toBe(15);
    expect(res.puntajeTotal).toBeGreaterThanOrEqual(95);
  });

  it('penaliza lotes vencidos con 0 puntos de fecha y los relega al final del ranking', () => {
    const ofertaVencida = {
      id: 'of-vencida',
      precioOfrecido: 40,
      cantidadOfrecida: 150,
      unidad: 'kg',
      ubicacion: 'San Cristóbal',
      fechaLimite: fechaEnDias(-2),
    };

    const ofertaVigente = {
      id: 'of-vigente',
      precioOfrecido: 55,
      cantidadOfrecida: 60,
      unidad: 'kg',
      ubicacion: 'Azua',
      fechaLimite: fechaEnDias(10),
    };

    const ordenadas = ordenarOfertasCompatibles(solicitudBase, [ofertaVencida, ofertaVigente]);
    expect(ordenadas[0].id).toBe('of-vigente');
    expect(ordenadas[1].id).toBe('of-vencida');
    expect(ordenadas[1].vencido).toBe(true);
    expect(ordenadas[1].desglose.fecha).toBe(0);
  });

  it('agrega una nota clara cuando la unidad ofertada difiere de la solicitada', () => {
    const oferta = {
      id: 'of-unidad',
      precioOfrecido: 50,
      cantidadOfrecida: 100,
      unidad: 'quintal',
      ubicacion: 'Constanza',
      fechaLimite: fechaEnDias(5),
    };

    const res = calcularCompatibilidad(solicitudBase, oferta);
    expect(res.razones.some((r) => r.includes('unidad ofertada (quintal)'))).toBe(true);
  });
});
