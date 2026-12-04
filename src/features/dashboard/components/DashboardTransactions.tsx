import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../../components/common/Card';
import { Button } from '../../../components/common/Button';
import { Badge } from '../../../components/common/Badge';
import { useTransacciones } from '../../finanzas/hooks/useTransacciones';

interface DashboardTx {
  id: string | number;
  date: string;
  concept: string;
  amount: number;
  type: 'income' | 'expense';
  classification?: string;
}

const formatDate = (value?: string | null): string => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).split('T')[0];
  return date.toLocaleDateString('es-CR');
};

const badgeFor = (classification?: string) => {
  const value = (classification || '').toUpperCase();
  if (value.includes('EXENTO')) return { label: 'Exento', variant: 'success' as const };
  if (value.includes('RETENCION')) return { label: 'Retención 15%', variant: 'warning' as const };
  if (value.includes('GRAVADO')) return { label: '13%', variant: 'info' as const };
  return null;
};

export const DashboardTransactions: React.FC = () => {
  const navigate = useNavigate();
  const { data, isLoading } = useTransacciones();

  // Combina reservas y gastos reales y muestra los 5 movimientos más recientes.
  const transactions = useMemo<DashboardTx[]>(() => {
    const ingresos: DashboardTx[] = (data?.ingresos ?? []).map((r: any) => ({
      id: r.reservaId ?? r.id,
      date: r.fechaInicio ?? r.fecha,
      concept: r.nombreHuesped ? `Reserva - ${r.nombreHuesped}` : 'Reserva de hospedaje',
      amount: Number(r.montoColones ?? r.monto ?? 0),
      type: 'income',
      classification: r.clasificacionFiscal,
    }));

    const gastos: DashboardTx[] = (data?.gastos ?? []).map((g: any) => ({
      id: g.gastoId ?? g.id,
      date: g.fechaEmision ?? g.fecha,
      concept: g.descripcion || g.proveedor || 'Gasto operativo',
      amount: Number(g.montoTotal ?? g.monto ?? 0),
      type: 'expense',
    }));

    return [...ingresos, ...gastos]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [data]);

  return (
    <Card variant="outlined" padding="md">
      <div className="card-header">
        <h3>Ingresos Recientes</h3>
        <Button variant="ghost" size="sm" onClick={() => navigate('/ingresos')}>
          Ver todos
        </Button>
      </div>
      <div className="transactions-list">
        {isLoading ? (
          <div className="transaction-empty">Cargando transacciones...</div>
        ) : transactions.length === 0 ? (
          <div className="transaction-empty">
            Aún no hay transacciones registradas.{' '}
            <button type="button" className="link-btn" onClick={() => navigate('/ingresos?add=true')}>
              Registrar la primera
            </button>
          </div>
        ) : (
          transactions.map(tx => {
            const badge = tx.classification ? badgeFor(tx.classification) : null;
            return (
              <div key={`${tx.type}-${tx.id}`} className="transaction-item">
                <div className="transaction-info">
                  <span className="transaction-date">{formatDate(tx.date)}</span>
                  <span className="transaction-concept">{tx.concept}</span>
                </div>
                <div className="transaction-right">
                  <span className={`transaction-amount ${tx.type === 'expense' ? 'expense' : 'income'}`}>
                    {tx.type === 'expense' ? '-' : '+'}₡{Math.abs(tx.amount).toLocaleString('es-CR')}
                  </span>
                  {badge && (
                    <Badge variant={badge.variant} size="sm">
                      {badge.label}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
};
