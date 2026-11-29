import { IArticuloRepository, IListaArticuloRepository, Articulo } from '../../domain';

export class ArticuloUseCases {
  constructor(
    private articuloRepository: IArticuloRepository,
    private listaArticuloRepository: IListaArticuloRepository
  ) {}

  async crearArticulo(data: Omit<Articulo, 'id' | 'eliminado'>): Promise<Articulo> {
    const nombreLimpio = data.nombre.trim();
    const existentes = await this.articuloRepository.getAll();
    const existe = existentes.find(
      a => a.nombre.trim().toLowerCase() === nombreLimpio.toLowerCase()
    );

    if (existe) {
      if (existe.eliminado) {
        return await this.articuloRepository.update(existe.id, {
          nombre: nombreLimpio,
          eliminado: false,
        });
      }
      throw new Error('DUPLICATE_ARTICULO');
    }

    return await this.articuloRepository.create({ ...data, nombre: nombreLimpio });
  }

  async obtenerTodosLosArticulos(): Promise<Articulo[]> {
    return await this.articuloRepository.getAll();
  }

  async obtenerArticulosNoEliminados(): Promise<Articulo[]> {
    return await this.articuloRepository.getNotDeleted();
  }

  async obtenerArticulosEliminados(): Promise<Articulo[]> {
    return await this.articuloRepository.getDeleted();
  }

  async buscarArticulosPorNombre(nombre: string): Promise<Articulo[]> {
    const activos = await this.articuloRepository.getNotDeleted();
    return activos.filter(a => a.nombre.toLowerCase().includes(nombre.toLowerCase()));
  }

  async actualizarArticulo(id: string, data: Partial<Articulo>): Promise<Articulo> {
    if (!data.nombre) {
      return await this.articuloRepository.update(id, data);
    }

    const nuevoNombre = data.nombre.trim();
    const actual = await this.articuloRepository.getById(id);
    if (!actual) throw new Error(`Articulo con id ${id} no encontrado.`);

    if (actual.nombre.trim() === nuevoNombre) {
      return await this.articuloRepository.update(id, { ...data, nombre: nuevoNombre });
    }

    const existentes = await this.articuloRepository.getAll();
    const duplicadoActivo = existentes.find(
      a => a.id !== id && !a.eliminado && a.nombre.trim().toLowerCase() === nuevoNombre.toLowerCase()
    );

    if (duplicadoActivo) {
      throw new Error('DUPLICATE_ARTICULO');
    }

    const relaciones = await this.listaArticuloRepository.getAll();
    const estaEnUso = relaciones.some(rel => rel.id_articulo === id);

    if (estaEnUso) {
      await this.articuloRepository.softDelete(id);
      return await this.crearArticulo({ nombre: nuevoNombre });
    } else {
      const duplicadoEliminado = existentes.find(
        a => a.id !== id && a.eliminado && a.nombre.trim().toLowerCase() === nuevoNombre.toLowerCase()
      );

      if (duplicadoEliminado) {
        await this.articuloRepository.delete(id);
        return await this.articuloRepository.update(duplicadoEliminado.id, {
          nombre: nuevoNombre,
          eliminado: false,
        });
      }

      return await this.articuloRepository.update(id, { ...data, nombre: nuevoNombre });
    }
  }

  async eliminarArticulo(id: string): Promise<void> {
    const relaciones = await this.listaArticuloRepository.getAll();
    const estaEnUso = relaciones.some(rel => rel.id_articulo === id);

    if (estaEnUso) {
      await this.articuloRepository.softDelete(id);
    } else {
      await this.articuloRepository.delete(id);
    }
  }

  async limpiarArticulosEliminadosSinUso(): Promise<void> {
    const eliminados = await this.articuloRepository.getDeleted();
    if (eliminados.length === 0) return;

    const relaciones = await this.listaArticuloRepository.getAll();
    const idsEnUso = new Set(relaciones.map(rel => rel.id_articulo));

    for (const art of eliminados) {
      if (!idsEnUso.has(art.id)) {
        await this.articuloRepository.delete(art.id);
      }
    }
  }
}
