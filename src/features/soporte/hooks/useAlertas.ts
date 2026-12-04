import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertasService } from '../services/AlertasService';
export const useAlertas = () => {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['alertas'],
    queryFn: () => AlertasService.getAlertas(),
  });
  const marcarLeidaMutation = useMutation({
    mutationFn: (alertaId: string) => AlertasService.marcarLeida(alertaId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alertas'] });
    },
  });
  const alertas = query.data || [];

  const marcarTodasLeidas = async () => {
    const pendientes = alertas.filter((alerta) => !alerta.fechaLectura);
    if (pendientes.length === 0) return;
    try {
      await Promise.all(pendientes.map((alerta) => AlertasService.marcarLeida(alerta.alertaId)));
    } finally {
      await queryClient.invalidateQueries({ queryKey: ['alertas'] });
    }
  };

  return {
    alertas,
    noLeidas: alertas.filter((alerta) => !alerta.fechaLectura).length,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    marcarLeida: marcarLeidaMutation.mutate,
    marcarTodasLeidas,
    isMarkingLeida: marcarLeidaMutation.isPending,
  };
};

