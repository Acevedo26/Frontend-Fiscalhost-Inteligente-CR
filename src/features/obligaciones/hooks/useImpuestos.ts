import { useQuery } from '@tanstack/react-query';
import { ImpuestosService } from '../services/ImpuestosService';
import { ReconstruccionService } from '../services/ReconstruccionService';
export const useCalculoIva = (anio: number, mes: number) => {
  return useQuery({
    queryKey: ['calculoIva', anio, mes],
    queryFn: () => ImpuestosService.generarCalculoIva(anio, mes),
  });
};
export const useCalculoRenta = (anio: number, mes: number) => {
  return useQuery({
    queryKey: ['calculoRenta', anio, mes],
    queryFn: () => ImpuestosService.calcularRentaCapital(anio, mes),
  });
};
export const useSimularRenta = (anio: number, mes: number) => {
  return useQuery({
    queryKey: ['simularRenta', anio, mes],
    queryFn: () => ImpuestosService.simularRenta(anio, mes),
  });
};

export const usePeriodosFaltantes = (anio: number, tipoFormulario: string = 'D104') => {
  return useQuery({
    queryKey: ['periodos-faltantes', anio, tipoFormulario],
    queryFn: () => ReconstruccionService.detectarPeriodosFaltantes(anio, anio, tipoFormulario),
    retry: false,
  });
};
