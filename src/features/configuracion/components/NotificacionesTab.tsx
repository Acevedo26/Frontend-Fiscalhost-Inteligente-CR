import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Card } from '../../../components/common/Card';
import { Button } from '../../../components/common/Button';
import { Info } from 'lucide-react';
import { showSuccess, showWarning } from '../../../utils/alerts';
import { ConfiguracionService } from '../services/ConfiguracionService';
import { usePreferenciasNotificacion } from '../hooks/useConfiguracion';

type CanalNotificacion = 'CORREO' | 'PLATAFORMA' | 'AMBOS';

export const NotificacionesTab: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: preferencias, isLoading, isError } = usePreferenciasNotificacion();

  const [notifEmail, setNotifEmail] = useState(false);
  const [notifApp, setNotifApp] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [synced, setSynced] = useState(false);

  // Carga la preferencia real del backend una sola vez por montaje.
  useEffect(() => {
    if (!preferencias || synced) return;
    const canal = preferencias.canalAlertas;
    setNotifEmail(canal === 'CORREO' || canal === 'AMBOS');
    setNotifApp(canal === 'PLATAFORMA' || canal === 'AMBOS');
    setSynced(true);
  }, [preferencias, synced]);

  const handleGuardarPreferencias = async () => {
    if (!notifEmail && !notifApp) {
      showWarning('Canal Requerido', 'Debe seleccionar al menos un canal activo para recibir notificaciones fiscales.');
      return;
    }

    // Mapeo al enum del backend: "CORREO" | "PLATAFORMA" | "AMBOS".
    let canal: CanalNotificacion = 'AMBOS';
    if (notifEmail && !notifApp) canal = 'CORREO';
    else if (!notifEmail && notifApp) canal = 'PLATAFORMA';

    setIsSaving(true);
    let saveOk = false;
    try {
      await ConfiguracionService.guardarPreferenciasNotificacion(canal);
      saveOk = true;
      queryClient.invalidateQueries({ queryKey: ['preferencias-notificacion'] });
    } catch {
      // Handled by global Axios interceptor
    } finally {
      setIsSaving(false);
    }

    if (saveOk) {
      showSuccess(
        'Preferencias Guardadas',
        'Tus preferencias de notificación fueron guardadas exitosamente en el servidor.'
      );
    }
  };

  const opciones = [
    { label: 'Notificaciones por Email', desc: 'Alertas y recordatorios por correo', value: notifEmail, set: setNotifEmail },
    { label: 'Notificaciones in-app', desc: 'Notificaciones dentro de la aplicación', value: notifApp, set: setNotifApp },
  ];

  return (
    <Card variant="outlined" padding="md">
      <h3>Preferencias de Notificaciones</h3>
      {isLoading && <p className="notif-status">Cargando preferencias...</p>}
      {!isLoading && isError && (
        <p className="notif-status">No se pudieron cargar tus preferencias. Intente nuevamente.</p>
      )}
      {!isLoading && !isError && (
        <>
          <div className="notifications-options">
            {opciones.map(opt => (
              <div key={opt.label} className="notification-option">
                <div className="option-info">
                  <span className="option-label">{opt.label}</span>
                  <span className="option-desc">{opt.desc}</span>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={opt.value} onChange={e => opt.set(e.target.checked)} />
                  <span className="toggle-slider" />
                </label>
              </div>
            ))}
          </div>
          <div className="notif-resumen">
            <Info size={14} />
            <span>Canales activos: {[notifEmail && 'Email', notifApp && 'In-app'].filter(Boolean).join(', ') || 'Ninguno'}</span>
          </div>
          <div className="form-actions">
            <Button variant="primary" onClick={handleGuardarPreferencias} disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar Preferencias'}
            </Button>
          </div>
        </>
      )}
    </Card>
  );
};
