export interface ListaCompras {
  id: string;
  titulo: string;
  descripcion: string | null;
  progreso?: number;
  icon: string;
  color: string;
}
