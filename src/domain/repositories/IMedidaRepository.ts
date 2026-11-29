import { Medida } from '../entities/Medida';

export interface IMedidaRepository {
  getAll(): Promise<Medida[]>;
  getDeleted(): Promise<Medida[]>;
  getNotDeleted(): Promise<Medida[]>;
  getById(id: string): Promise<Medida | null>;
  create(entity: Omit<Medida, 'id' | 'eliminado'>): Promise<Medida>;
  update(id: string, entity: Partial<Medida>): Promise<Medida>;
  softDelete(id: string): Promise<void>;
  delete(id: string): Promise<void>;
}
