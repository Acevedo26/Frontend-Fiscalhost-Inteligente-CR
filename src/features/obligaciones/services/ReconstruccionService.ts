import { apiClient } from '../../../api/axiosClient';

export interface PeriodoFaltanteDto {
  anio: number;
  mes: number;
  tipoFormulario: string;
  mensaje: string;
}

export interface DetectarPeriodosFaltantesResponse {
  usuarioId: string;
  anioInicio: number;
  anioFin: number;
  tipoFormulario: string;
  totalPeriodosEsperados: number;
  totalPeriodosExistentes: number;
  totalPeriodosFaltantes: number;
  periodosFaltantes: PeriodoFaltanteDto[];
}

export const ReconstruccionService = {
  detectarPeriodosFaltantes: async (
    anioInicio: number,
    anioFin: number,
    tipoFormulario: string = 'D104',
  ): Promise<DetectarPeriodosFaltantesResponse> => {
    const res = await apiClient.get<DetectarPeriodosFaltantesResponse>(
      '/reconstruccion/periodos-faltantes',
      { params: { anioInicio, anioFin, tipoFormulario }, skipGlobalAlert: true },
    );
    return res.data;
  },
};
