import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../../components/common/Card';
import { Button } from '../../../components/common/Button';
import { Badge } from '../../../components/common/Badge';
import { AlertCircle, Info } from 'lucide-react';
import { useAlertas } from '../../soporte/hooks/useAlertas';

type PriorityLevel = 'high' | 'medium' | 'low';

const MAX_VISIBLES = 3;

const getPriorityLevel = (prioridad: number): PriorityLevel => {
  if (prioridad <= 2) return 'high';
  if (prioridad <= 3) return 'medium';
  return 'low';
};

export const DashboardAlerts: React.FC = () => {
  const navigate = useNavigate();
  const { alertas, isLoading, isError } = useAlertas();

  const pendientes = alertas.filter((alerta) => !alerta.fechaLectura);
  const visibles = pendientes.slice(0, MAX_VISIBLES);

  return (
    <Card variant="outlined" padding="md">
      <div className="card-header">
        <h3>Alertas Activas</h3>
        <div className="alerts-header-actions">
          {pendientes.length > 0 && (
            <Badge variant="warning">{pendientes.length}</Badge>
          )}
          <Button variant="ghost" size="sm" onClick={() => navigate('/alertas')}>
            Ver todas
          </Button>
        </div>
      </div>
      <div className="alerts-list">
        {isLoading && <span className="alert-empty">Cargando alertas...</span>}
        {!isLoading && isError && (
          <span className="alert-empty">No se pudieron cargar las alertas.</span>
        )}
        {!isLoading && !isError && pendientes.length === 0 && (
          <span className="alert-empty">No hay alertas pendientes.</span>
        )}
        {!isLoading && !isError && visibles.map((alerta) => {
          const level = getPriorityLevel(alerta.prioridad);
          return (
            <div key={alerta.alertaId} className={`alert-item alert-item-${level}`}>
              <div className={`alert-icon-wrap alert-icon-${level}`}>
                {level === 'high' ? <AlertCircle size={20} /> : <Info size={20} />}
              </div>
              <div className="alert-content">
                <span className="alert-title">{alerta.titulo}</span>
                <span className="alert-message">{alerta.mensaje}</span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};
