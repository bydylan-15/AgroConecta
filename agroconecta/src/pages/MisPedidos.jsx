import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { obtenerPedidos } from '../services/comercioService';
import { formatDOP } from '../utils/formatters';
import Badge from '../components/ui/Badge';
import { PackageCheck, DollarSign, Layers, ArrowRight } from 'lucide-react';

export default function MisPedidos() {
  const [pedidos, setPedidos] = useState([]);

  useEffect(() => {
    obtenerPedidos().then(setPedidos);
  }, []);

  const totales = useMemo(() => {
    const volumen = pedidos.reduce((sum, p) => sum + Number(p.total || 0), 0);
    const unidades = pedidos.reduce((sum, p) => sum + Number(p.cantidad || 0), 0);
    return { volumen, unidades };
  }, [pedidos]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-agro-700 mb-1">Registro Comercial</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Historial de Pedidos Confirmados
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Operaciones cerradas con validación de disponibilidad y descuento atómico de inventario.
        </p>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-tierra-200 p-4 shadow-card flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Pedidos cerrados</p>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">{pedidos.length}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-agro-50 text-agro-700">
            <PackageCheck className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-tierra-200 p-4 shadow-card flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Unidades comercializadas</p>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {totales.unidades.toLocaleString('es-DO')}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700">
            <Layers className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-tierra-200 p-4 shadow-card flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Volumen total (RD$)</p>
            <p className="text-2xl font-extrabold text-agro-700 tabular-nums mt-0.5">
              {formatDOP(totales.volumen)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {pedidos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <p className="text-slate-700 font-bold">Aún no hay pedidos confirmados.</p>
          <p className="text-sm text-slate-500 mt-1">
            Acepta una oferta compatible desde Solicitudes para registrar tu primer pedido.
          </p>
          <Link
            to="/solicitudes"
            className="mt-4 inline-flex items-center gap-1.5 bg-agro-700 hover:bg-agro-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl"
          >
            Ir a Solicitudes y Match <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-2xl shadow-card border border-tierra-200 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-tierra-50 border-b border-tierra-200 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Producto</th>
                  <th className="px-5 py-3.5 font-bold">Productor</th>
                  <th className="px-5 py-3.5 font-bold">Comprador</th>
                  <th className="px-5 py-3.5 font-bold text-right">Cantidad</th>
                  <th className="px-5 py-3.5 font-bold text-right">Precio Unit.</th>
                  <th className="px-5 py-3.5 font-bold text-right">Total (RD$)</th>
                  <th className="px-5 py-3.5 font-bold text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tierra-100">
                {pedidos.map((ped) => (
                  <tr key={ped.id} className="hover:bg-agro-50/40 transition-colors">
                    <td className="px-5 py-4 font-bold text-slate-900">
                      {ped.productoNombre}
                      {ped.fecha && <span className="block text-xs font-normal text-slate-400">{ped.fecha}</span>}
                    </td>
                    <td className="px-5 py-4 text-slate-700">{ped.agricultorNombre}</td>
                    <td className="px-5 py-4 text-slate-700">{ped.compradorNombre}</td>
                    <td className="px-5 py-4 text-right tabular-nums font-medium">{ped.cantidad} uds</td>
                    <td className="px-5 py-4 text-right tabular-nums text-slate-600">{formatDOP(ped.precioUnitario)}</td>
                    <td className="px-5 py-4 text-right tabular-nums font-extrabold text-agro-700">
                      {formatDOP(ped.total)}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <Badge variant="green">{ped.estado}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {pedidos.map((ped) => (
              <div key={ped.id} className="bg-white rounded-2xl shadow-card border border-tierra-200 p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-slate-900">{ped.productoNombre}</h3>
                    <p className="text-xs text-slate-500">
                      {ped.agricultorNombre} → {ped.compradorNombre}
                    </p>
                  </div>
                  <Badge variant="green">{ped.estado}</Badge>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-tierra-100 text-xs">
                  <span className="text-slate-600 tabular-nums">
                    {ped.cantidad} uds × {formatDOP(ped.precioUnitario)}
                  </span>
                  <span className="text-sm font-extrabold text-agro-700 tabular-nums">
                    {formatDOP(ped.total)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
