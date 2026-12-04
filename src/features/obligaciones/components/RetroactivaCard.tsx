import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../../components/common/Card';
import { Badge } from '../../../components/common/Badge';
import { AlertTriangle, Info } from 'lucide-react';
import { showInfo } from '../../../utils/alerts';
import { usePeriodosFaltantes } from '../hooks/useImpuestos';

const TARIFAS_HISTORICAS: Record<number, { iva: number; renta: number; nota: string }> = {
  2024: { iva: 0.13, renta: 0.1275, nota: 'Tarifa vigente desde Ley 9635' },
  2025: { iva: 0.13, renta: 0.1275, nota: 'Sin cambios normativos' },
  2026: { iva: 0.13, renta: 0.1275, nota: 'Tarifa actual' },
};

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

type MesEstado = 'complete' | 'incomplete' | 'empty';

export const RetroactivaCard: React.FC = () => {
  const navigate = useNavigate();
  const hoy = new Date();
  const anios = [hoy.getFullYear(), hoy.getFullYear() - 1, hoy.getFullYear() - 2];
  const [anoRetro, setAnoRetro] = useState(anios[0]);

  // Períodos con declaración pendiente según el backend.
  const { data, isLoading, isError } = usePeriodosFaltantes(anoRetro);

  const faltantes = useMemo(() => {
    const set = new Set<number>();
    (data?.periodosFaltantes ?? [])
      .filter(p => p.anio === anoRetro)
      .forEach(p => set.add(p.mes));
    return set;
  }, [data, anoRetro]);

  const sinDatos = isLoading || isError || !data;

  const estados = useMemo<MesEstado[]>(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const mes = i + 1;
      if (sinDatos) return 'empty';
      if (faltantes.has(mes)) return 'incomplete';
      const esFuturo =
        anoRetro > hoy.getFullYear() ||
        (anoRetro === hoy.getFullYear() && mes > hoy.getMonth() + 1);
      return esFuturo ? 'empty' : 'complete';
    });
  }, [sinDatos, faltantes, anoRetro, hoy]);

  const incompletos = estados.filter(e => e === 'incomplete').length;
  const completos = estados.filter(e => e === 'complete').length;

  const handleCompletarAhora = () => {
    navigate('/comprobantes');
  };

  const handleContinuarDisponibles = () => {
    showInfo(
      'Reconstrucción en Curso',
      'Se continuará el cálculo retroactivo considerando las transacciones y comprobantes actualmente cargados.',
    );
  };

  const tarifa = TARIFAS_HISTORICAS[anoRetro] ?? {
    iva: 0.13,
    renta: 0.1275,
    nota: 'Tarifa de referencia',
  };

  return (
    <Card variant="outlined" padding="md">
      <div className="retro-header">
        <h3>Reconstrucción Retroactiva</h3>
        <div className="ano-selector">
          {anios.map(a => (
            <button
              key={a}
              className={`ano-btn ${anoRetro === a ? 'active' : ''}`}
              onClick={() => setAnoRetro(a)}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      <div className="historial-timeline">
        <div className="timeline-months-labels">
          {MESES.map((m, i) => (
            <span key={i} className="timeline-month-label">{m.charAt(0)}</span>
          ))}
        </div>

        <div>
          {isLoading && (
            <div className="banner-incompleto">
              <Info size={14} /> Consultando períodos declarados...
            </div>
          )}

          {!isLoading && isError && (
            <div className="banner-incompleto">
              <AlertTriangle size={14} /> No se pudieron consultar los períodos declarados.
            </div>
          )}

          {!sinDatos && incompletos > 0 && (
            <div className="banner-incompleto">
              <AlertTriangle size={14} />
              {incompletos} {incompletos === 1 ? 'mes pendiente' : 'meses pendientes'} de declaración.
              <button className="link-btn-retro" onClick={handleCompletarAhora}>Completar ahora</button>
              <button className="link-btn-retro" onClick={handleContinuarDisponibles}>Continuar con disponibles</button>
            </div>
          )}

          <div className="timeline-year">
            <div className="timeline-year-header">
              <span className="timeline-year-label">{anoRetro}</span>
              <Badge
                variant={sinDatos ? 'default' : incompletos === 0 ? 'success' : 'warning'}
                size="sm"
              >
                {sinDatos ? 'SIN DATOS' : incompletos === 0 ? 'COMPLETO' : 'INCOMPLETO'}
              </Badge>
            </div>
            <div className="timeline-months">
              {estados.map((estado, idx) => (
                <div
                  key={idx}
                  className={`timeline-month ${estado}`}
                  title={`${MESES[idx]} ${anoRetro} — ${
                    estado === 'incomplete'
                      ? 'Declaración pendiente'
                      : estado === 'complete'
                        ? 'Declaración registrada'
                        : 'Sin información'
                  } | IVA: ${(tarifa.iva * 100).toFixed(0)}%`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="retro-tarifa-nota">
        <Info size={14} />
        <span>
          {sinDatos
            ? `Tarifa aplicada ${anoRetro}: IVA ${(tarifa.iva * 100).toFixed(0)}% · Renta ${(tarifa.renta * 100).toFixed(2)}% — ${tarifa.nota}`
            : `${completos} de 12 meses con declaración registrada · Tarifa ${anoRetro}: IVA ${(tarifa.iva * 100).toFixed(0)}% · Renta ${(tarifa.renta * 100).toFixed(2)}% — ${tarifa.nota}`}
        </span>
      </div>
    </Card>
  );
};
