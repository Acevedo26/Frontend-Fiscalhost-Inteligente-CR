export interface AlertaDto {
  alertaId: string;
  obligacionId?: string;
  /** Enum serializado como string por JsonStringEnumConverter (ej. "VENCIMIENTO_3_DIAS"). */
  tipoAlerta: string;
  titulo: string;
  mensaje: string;
  prioridad: number;
  montoEstimado?: number;
  /** Enum serializado como string (ej. "AMBOS"). */
  canal: string;
  /** Enum serializado como string (ej. "ENVIADA"). */
  estado: string;
  accionSugerida: string;
  fechaProgramada: string;
  fechaEnvio?: string;
  fechaLectura?: string;
  intentosEnvio: number;
}
