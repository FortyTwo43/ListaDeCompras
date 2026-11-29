import {
  IArticuloRepository,
  IMedidaRepository,
  IListaArticuloRepository,
} from '../../domain';

/**
 * Elimina de forma definitiva los artículos y medidas marcados como borrados
 * que ya no están referenciados en ninguna lista.
 */
export async function limpiarHuerfanosEliminados(
  articuloRepository: IArticuloRepository,
  medidaRepository: IMedidaRepository,
  listaArticuloRepository: IListaArticuloRepository
): Promise<void> {
  const [articulosEliminados, medidasEliminadas, relacionesRestantes] = await Promise.all([
    articuloRepository.getDeleted(),
    medidaRepository.getDeleted(),
    listaArticuloRepository.getAll(),
  ]);

  const articulosEnUso = new Set(relacionesRestantes.map(r => r.id_articulo));
  for (const art of articulosEliminados) {
    if (!articulosEnUso.has(art.id)) {
      await articuloRepository.delete(art.id);
    }
  }

  const medidasEnUso = new Set(relacionesRestantes.map(r => r.id_medida));
  for (const med of medidasEliminadas) {
    if (!medidasEnUso.has(med.id)) {
      await medidaRepository.delete(med.id);
    }
  }
}
