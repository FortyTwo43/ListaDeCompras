import {
  IListaComprasRepository,
  IArticuloRepository,
  IMedidaRepository,
  IListaArticuloRepository,
  ListaCompras,
  ListaArticulo
} from '../../domain';
import { limpiarHuerfanosEliminados } from '../shared/limpiarHuerfanosEliminados';

export class ListaUseCases {
  constructor(
    private listaRepository: IListaComprasRepository,
    private articuloRepository: IArticuloRepository,
    private medidaRepository: IMedidaRepository,
    private listaArticuloRepository: IListaArticuloRepository
  ) {}

  async crearLista(data: Omit<ListaCompras, 'id' | 'progreso'>): Promise<ListaCompras> {
    const creada = await this.listaRepository.create(data);
    return {
      ...creada,
      progreso: 0,
    };
  }

  async obtenerListas(): Promise<ListaCompras[]> {
    const [listas, relaciones] = await Promise.all([
      this.listaRepository.getAll(),
      this.listaArticuloRepository.getAll(),
    ]);

    return listas.map(lista => {
      const articulosDeLista = relaciones.filter(r => r.id_lista === lista.id);
      return {
        ...lista,
        progreso: this.calcularProgreso(articulosDeLista),
      };
    });
  }

  private calcularProgreso(articulosEnLista: ListaArticulo[]): number {
    const articulosRelevantes = articulosEnLista.filter(a => a.estado !== 'cancelado');
    if (articulosRelevantes.length === 0) return 0;

    const compradosCount = articulosRelevantes.filter(a => a.estado === 'comprado').length;
    const progresoRaw = (compradosCount / articulosRelevantes.length) * 100;
    return parseFloat(progresoRaw.toFixed(2));
  }

  async actualizarLista(id: string, data: Partial<ListaCompras>): Promise<ListaCompras> {
    return await this.listaRepository.update(id, data);
  }

  async eliminarLista(id: string): Promise<void> {
    await this.listaRepository.delete(id);

    // En caso de usar repositorios mock donde no actúa el ON DELETE CASCADE de SQLite
    const relacionesPrevias = await this.listaArticuloRepository.getAll();
    for (const rel of relacionesPrevias) {
      if (rel.id_lista === id) {
        await this.listaArticuloRepository.delete(rel.id);
      }
    }

    await limpiarHuerfanosEliminados(
      this.articuloRepository,
      this.medidaRepository,
      this.listaArticuloRepository
    );
  }
}
