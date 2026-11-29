import { Articulo } from '../entities/Articulo';

export interface IArticuloRepository {
  getAll(): Promise<Articulo[]>;
  getDeleted(): Promise<Articulo[]>;
  getNotDeleted(): Promise<Articulo[]>;
  getById(id: string): Promise<Articulo | null>;
  create(entity: Omit<Articulo, 'id' | 'eliminado'>): Promise<Articulo>;
  update(id: string, entity: Partial<Articulo>): Promise<Articulo>;
  softDelete(id: string): Promise<void>;
  delete(id: string): Promise<void>;
}
