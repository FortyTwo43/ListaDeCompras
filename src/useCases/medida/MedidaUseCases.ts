import { IMedidaRepository, Medida } from '../../domain';

export class MedidaUseCases {
  constructor(private medidaRepository: IMedidaRepository) {}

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
    return await this.medidaRepository.softDelete(id);
  }
}
