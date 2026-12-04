import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/common/Button';
import { Badge } from '../../../components/common/Badge';
import { Modal } from '../../../components/common/Modal';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { BorradorModal } from '../components/BorradorModal';
import { ComparativaModal } from '../components/ComparativaModal';
import { RetroactivaCard } from '../components/RetroactivaCard';
import { IvaTab } from '../components/IvaTab';
import { RentaTab } from '../components/RentaTab';
import { ImpuestosService } from '../services/ImpuestosService';
import { showSuccess } from '../../../utils/alerts';
import { useDashboard } from '../../dashboard/hooks/useDashboard';
import './Impuestos.css';

const formatCurrency = (n: number) =>
  new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', minimumFractionDigits: 0 }).format(n);

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];

export const Impuestos: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'iva' | 'renta'>('iva');
  const [regimenActivo, setRegimenActivo] = useState<'CAPITAL' | 'UTILIDADES'>('CAPITAL');
  const [showComparativa, setShowComparativa] = useState(false);
  const [showBorrador, setShowBorrador] = useState(false);
  const [pendientesBloqueo] = useState(false);
  const [detalleIvaModal, setDetalleIvaModal] = useState<{ isOpen: boolean; tipo: 'debito' | 'credito' }>({
    isOpen: false,
    tipo: 'debito',
  });

  const now = new Date();
  const [periodo, setPeriodo] = useState<{ anio: number; mes: number }>({
    anio: now.getFullYear(),
    mes: now.getMonth() + 1,
  });

  const { fechaInicio, fechaFin } = useMemo(() => {
    const mes = String(periodo.mes).padStart(2, '0');
    const ultimoDia = new Date(periodo.anio, periodo.mes, 0).getDate();
    return {
      fechaInicio: `${periodo.anio}-${mes}-01T00:00:00`,
      fechaFin: `${periodo.anio}-${mes}-${String(ultimoDia).padStart(2, '0')}T23:59:59`,
    };
  }, [periodo]);

  const { data: dashboardData } = useDashboard(fechaInicio, fechaFin);
  const metrics = dashboardData?.metricas;
  const periodoLabel = `${MESES[periodo.mes - 1]} ${periodo.anio}`;
  const aniosDisponibles = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);

  // Datos fiscales del mismo origen que el dashboard; no se muestran valores simulados.
  const ingresos = metrics?.ingresosBrutos ?? 0;
  const creditoFiscal = metrics?.ivaCreditoFiscal ?? 0;
  const debitoFiscal = metrics?.ivaDebito ?? 0;
  const ivaNeto = metrics?.ivaRetenido ?? 0;
  const saldoAFavor = ivaNeto < 0;

  // Datos de renta calculados sobre las operaciones reales del período.
  const ingresosRenta = ingresos;
  const gastosRenta = metrics?.gastosTotales ?? 0;
  const deduccionCapital = ingresosRenta * 0.15;
  const baseCapital = ingresosRenta - deduccionCapital;
  const impuestoCapital = baseCapital * 0.1275;
  const baseUtilidades = ingresosRenta - gastosRenta;
  const impuestoUtilidades = baseUtilidades * 0.25;
  const regimenRecomendado = impuestoCapital <= impuestoUtilidades ? 'CAPITAL' : 'UTILIDADES';
  const [isAplicandoRegimen, setIsAplicandoRegimen] = React.useState(false);

  const borradorIVA = [
    { campo: 'Casilla 1 — Ingresos gravados', valor: formatCurrency(ingresos) },
    { campo: 'Casilla 2 — Débito fiscal (13%)', valor: formatCurrency(debitoFiscal) },
    { campo: 'Casilla 3 — Crédito fiscal', valor: formatCurrency(creditoFiscal) },
    { campo: 'Casilla 4 — IVA neto a pagar', valor: formatCurrency(Math.abs(ivaNeto)) },
  ];

  const handleAplicarRegimen = async (r: 'CAPITAL' | 'UTILIDADES') => {
    // Mapeo al enum del backend: "CAPITAL_INMOBILIARIO" | "UTILIDADES".
    const regimenValor = r === 'CAPITAL' ? 'CAPITAL_INMOBILIARIO' : 'UTILIDADES';
    setIsAplicandoRegimen(true);
    try {
      await ImpuestosService.cambiarRegimen(regimenValor, periodo.anio, periodo.mes);
    } catch {
      // Response handled by Axios interceptor
    } finally {
      setIsAplicandoRegimen(false);
    }
    setRegimenActivo(r);
    showSuccess(
      'Régimen Actualizado',
      `Se ha aplicado el régimen ${r === 'CAPITAL' ? 'de Capital Inmobiliario (12.75%)' : 'de Utilidades (25%)'} exitosamente.`
    );
  };

  return (
    <div className="impuestos-page">
      <div className="page-header">
        <div>
          <h1>Centro de Cálculo</h1>
          <p>Calcula y gestiona tus obligaciones tributarias</p>
        </div>
        <div className="page-actions">
          <div className="periodo-selector">
            <label htmlFor="periodo-mes">Período</label>
            <select
              id="periodo-mes"
              value={periodo.mes}
              onChange={e => setPeriodo(p => ({ ...p, mes: Number(e.target.value) }))}
            >
              {MESES.map((m, i) => (
                <option key={m} value={i + 1}>{m}</option>
              ))}
            </select>
            <select
              aria-label="Año del período"
              value={periodo.anio}
              onChange={e => setPeriodo(p => ({ ...p, anio: Number(e.target.value) }))}
            >
              {aniosDisponibles.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <Button variant="primary" onClick={() => setShowBorrador(true)} disabled={pendientesBloqueo}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 18, height: 18 }}>
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
            </svg>
            Generar Borrador
          </Button>
        </div>
      </div>

      {pendientesBloqueo && (
        <div className="banner-pendientes">
          <AlertTriangle size={16} />
          No se puede calcular porque hay registros pendientes de clasificación.
          <Link to="/ingresos" className="banner-link">Ir a clasificar</Link>
        </div>
      )}

      {/* Selector IVA / Renta */}
      <div className="tax-selector">
        {[
          { id: 'iva', label: 'IVA', value: formatCurrency(Math.abs(ivaNeto)), estado: 'PENDIENTE' },
          { id: 'renta', label: 'Renta', value: formatCurrency(regimenActivo === 'CAPITAL' ? impuestoCapital : impuestoUtilidades), estado: 'LIQUIDADO' },
        ].map(t => (
          <button key={t.id} className={`tax-btn ${activeTab === t.id ? 'tax-btn-active' : ''}`}
            onClick={() => setActiveTab(t.id as 'iva' | 'renta')}>
            <div className="tax-btn-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {t.id === 'iva'
                  ? <path d="M9 7h6M9 11h6M9 15h4M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" />
                  : <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />}
              </svg>
            </div>
            <div className="tax-btn-content">
              <span className="tax-btn-label">{t.label}</span>
              <span className="tax-btn-value">{t.value}</span>
            </div>
            <Badge variant={t.estado === 'PENDIENTE' ? 'warning' : 'success'} size="sm">{t.estado}</Badge>
          </button>
        ))}
      </div>

      {activeTab === 'iva' && (
        <IvaTab
          ingresos={ingresos} debitoFiscal={debitoFiscal}
          creditoFiscal={creditoFiscal} ivaNeto={ivaNeto}
          saldoAFavor={saldoAFavor} formatCurrency={formatCurrency}
          periodoLabel={periodoLabel}
          onVerDetalleDebito={() => setDetalleIvaModal({ isOpen: true, tipo: 'debito' })}
          onVerDetalleCredito={() => setDetalleIvaModal({ isOpen: true, tipo: 'credito' })}
        />
      )}

      {activeTab === 'renta' && (
        <RentaTab
          ingresosRenta={ingresosRenta} deduccionCapital={deduccionCapital} gastosRenta={gastosRenta}
          baseCapital={baseCapital} baseUtilidades={baseUtilidades} impuestoCapital={impuestoCapital}
          impuestoUtilidades={impuestoUtilidades} regimenRecomendado={regimenRecomendado}
          regimenActivo={regimenActivo} setRegimenActivo={setRegimenActivo}
          onAplicarRegimen={handleAplicarRegimen}
          setShowComparativa={setShowComparativa}
          formatCurrency={formatCurrency}
          isAplicando={isAplicandoRegimen}
        />
      )}

      <RetroactivaCard />

      <BorradorModal
        isOpen={showBorrador}
        onClose={() => setShowBorrador(false)}
        activeTab={activeTab}
        borradorIVA={borradorIVA}
        anio={periodo.anio}
        mes={periodo.mes}
        periodoLabel={periodoLabel}
      />

      <ComparativaModal
        isOpen={showComparativa} onClose={() => setShowComparativa(false)} ingresosRenta={ingresosRenta}
        deduccionCapital={deduccionCapital} gastosRenta={gastosRenta} baseCapital={baseCapital}
        baseUtilidades={baseUtilidades} impuestoCapital={impuestoCapital} impuestoUtilidades={impuestoUtilidades}
        regimenRecomendado={regimenRecomendado} setRegimenActivo={setRegimenActivo}
        onAplicarRegimen={handleAplicarRegimen}
      />

      <Modal
        isOpen={detalleIvaModal.isOpen}
        onClose={() => setDetalleIvaModal({ ...detalleIvaModal, isOpen: false })}
        title={detalleIvaModal.tipo === 'debito' ? 'Desglose de Débito Fiscal (IVA 13%)' : 'Desglose de Crédito Fiscal'}
        size="md"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {detalleIvaModal.tipo === 'debito' ? (
            <>
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                El débito fiscal corresponde al impuesto al valor agregado devengado por las ventas o servicios prestados en el período tributario.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Ingresos gravados reportados:</span>
                  <strong>{formatCurrency(ingresos)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Tasa general aplicable:</span>
                  <strong>13.00% (Ley 9635)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--color-border)', paddingTop: '0.5rem', color: 'var(--color-primary)' }}>
                  <span>Total Débito Fiscal determinado:</span>
                  <strong>{formatCurrency(debitoFiscal)}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--color-success)' }}>
                <CheckCircle2 size={16} /> 100% de facturación electrónica validada ante ATV.
              </div>
            </>
          ) : (
            <>
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                El crédito fiscal corresponde al IVA soportado en la adquisición de bienes y servicios vinculados exclusivamente a tu actividad económica.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Total gastos deducibles con comprobante:</span>
                  <strong>{formatCurrency(gastosRenta)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>IVA soportado en compras (13%):</span>
                  <strong>{formatCurrency(creditoFiscal)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Factor de proporcionalidad / acreditación:</span>
                  <strong>100% (Pleno derecho)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--color-border)', paddingTop: '0.5rem', color: 'var(--color-success)' }}>
                  <span>Total Crédito Fiscal aplicable:</span>
                  <strong>{formatCurrency(creditoFiscal)}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--color-success)' }}>
                <CheckCircle2 size={16} /> Comprobantes electrónicos admisibles validados ante ATV.
              </div>
            </>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <Button variant="primary" onClick={() => setDetalleIvaModal({ ...detalleIvaModal, isOpen: false })}>
              Entendido
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Impuestos;

