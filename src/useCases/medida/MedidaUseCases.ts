import { IMedidaRepository, IListaArticuloRepository, Medida } from '../../domain';

export class MedidaUseCases {
  constructor(
    private medidaRepository: IMedidaRepository,
    private listaArticuloRepository: IListaArticuloRepository
  ) {}

  async crearMedida(data: Omit<Medida, 'id' | 'eliminado'>): Promise<Medida> {
    const existentes = await this.medidaRepository.getAll();
    const existe = existentes.find(m => m.nombre.toLowerCase() === data.nombre.toLowerCase());
    if (existe) {
      if (existe.eliminado) {
        return await this.medidaRepository.update(existe.id, { eliminado: false });
      }
      return existe;
    }

    return await this.medidaRepository.create(data);
  }

  async obtenerTodasLasMedidas(): Promise<Medida[]> {
    return await this.medidaRepository.getAll();
  }

  async obtenerMedidas(): Promise<Medida[]> {
    return await this.medidaRepository.getNotDeleted();
  }

  async obtenerMedidasNoEliminadas(): Promise<Medida[]> {
    return await this.medidaRepository.getNotDeleted();
  }

  async obtenerMedidasEliminadas(): Promise<Medida[]> {
    return await this.medidaRepository.getDeleted();
  }

  async actualizarMedida(id: string, data: Partial<Medida>): Promise<Medida> {
    return await this.medidaRepository.update(id, data);
  }

  async eliminarMedida(id: string): Promise<void> {
    const relaciones = await this.listaArticuloRepository.getAll();
    const estaEnUso = relaciones.some(rel => rel.id_medida === id);

    if (estaEnUso) {
      await this.medidaRepository.softDelete(id);
    } else {
      await this.medidaRepository.delete(id);
    }
  }

  async limpiarMedidasEliminadasSinUso(): Promise<void> {
    const eliminadas = await this.medidaRepository.getDeleted();
    if (eliminadas.length === 0) return;

    const relaciones = await this.listaArticuloRepository.getAll();
    const idsEnUso = new Set(relaciones.map(rel => rel.id_medida));

    for (const med of eliminadas) {
      if (!idsEnUso.has(med.id)) {
        await this.medidaRepository.delete(med.id);
      }
    }
  }
}
