import {
  IListaArticuloRepository,
  IArticuloRepository,
  IMedidaRepository,
  ListaArticulo,
  EstadoArticulo
} from '../../domain';

export class ListaArticuloUseCases {
  constructor(
    private listaArticuloRepository: IListaArticuloRepository,
    private articuloRepository: IArticuloRepository,
    private medidaRepository: IMedidaRepository
  ) {}

  async agregarArticuloALista(data: Omit<ListaArticulo, 'id'>): Promise<ListaArticulo> {
    return await this.listaArticuloRepository.create(data);
  }

  // Ya que en los repositorios solo permitiste getAll y getById, debemos filtrar getAll (o podrías añadir un método específico en el futuro)
  async obtenerArticulosDeLista(id_lista: string): Promise<ListaArticulo[]> {
    const todos = await this.listaArticuloRepository.getAll();
    return todos.filter(a => a.id_lista === id_lista);
  }

  async eliminarArticuloDeLista(id: string, _id_lista?: string): Promise<void> {
    await this.listaArticuloRepository.delete(id);
    await this.limpiarHuerfanosEliminados();
  }

  async actualizarArticuloDeLista(id: string, data: Partial<ListaArticulo>, _id_lista?: string): Promise<ListaArticulo> {
    const actualizado = await this.listaArticuloRepository.update(id, data);
    await this.limpiarHuerfanosEliminados();
    return actualizado;
  }

  async cambiarEstadoArticulo(id: string, nuevoEstado: EstadoArticulo, _id_lista?: string): Promise<ListaArticulo> {
    return await this.listaArticuloRepository.update(id, { estado: nuevoEstado });
  }

  private async limpiarHuerfanosEliminados(): Promise<void> {
    const [articulosEliminados, medidasEliminadas, relacionesRestantes] = await Promise.all([
      this.articuloRepository.getDeleted(),
      this.medidaRepository.getDeleted(),
      this.listaArticuloRepository.getAll(),
    ]);

    const articulosEnUso = new Set(relacionesRestantes.map(r => r.id_articulo));
    for (const art of articulosEliminados) {
      if (!articulosEnUso.has(art.id)) {
        await this.articuloRepository.delete(art.id);
      }
    }

    const medidasEnUso = new Set(relacionesRestantes.map(r => r.id_medida));
    for (const med of medidasEliminadas) {
      if (!medidasEnUso.has(med.id)) {
        await this.medidaRepository.delete(med.id);
      }
    }
  }

  async calcularProgresoLista(id_lista: string): Promise<number> {
    const todosEnLista = await this.obtenerArticulosDeLista(id_lista);
    
    // Ignorar los artículos cancelados del cálculo
    const articulosRelevantes = todosEnLista.filter(a => a.estado !== 'cancelado');
    
    if (articulosRelevantes.length === 0) {
      return 0;
    }

    const compradosCount = articulosRelevantes.filter(a => a.estado === 'comprado').length;
    
    // Calcular el porcentaje basado solo en los relevantes (comprados y pendientes)
    const progresoRaw = (compradosCount / articulosRelevantes.length) * 100;
    return parseFloat(progresoRaw.toFixed(2));
  }
}
