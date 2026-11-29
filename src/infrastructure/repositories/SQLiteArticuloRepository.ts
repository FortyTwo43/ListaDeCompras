import { IArticuloRepository } from '../../domain/repositories/IArticuloRepository';
import { Articulo } from '../../domain/entities/Articulo';
import { SQLiteDatabase } from 'expo-sqlite';
import * as Crypto from 'expo-crypto';

type ArticuloRow = {
  id: string;
  nombre: string;
  eliminado: number | boolean;
};

export class SQLiteArticuloRepository implements IArticuloRepository {
  constructor(private db: SQLiteDatabase) {}

  private mapToEntity(row: ArticuloRow): Articulo {
    return {
      id: row.id,
      nombre: row.nombre,
      eliminado: Boolean(row.eliminado),
    };
  }

  async getAll(): Promise<Articulo[]> {
    const rows = await this.db.getAllAsync<ArticuloRow>('SELECT * FROM Articulo;');
    return rows.map(row => this.mapToEntity(row));
  }

  async getDeleted(): Promise<Articulo[]> {
    const rows = await this.db.getAllAsync<ArticuloRow>('SELECT * FROM Articulo WHERE eliminado = 1;');
    return rows.map(row => this.mapToEntity(row));
  }

  async getNotDeleted(): Promise<Articulo[]> {
    const rows = await this.db.getAllAsync<ArticuloRow>('SELECT * FROM Articulo WHERE eliminado = 0;');
    return rows.map(row => this.mapToEntity(row));
  }

  async getById(id: string): Promise<Articulo | null> {
    const result = await this.db.getFirstAsync<ArticuloRow>('SELECT * FROM Articulo WHERE id = ?;', [id]);
    return result ? this.mapToEntity(result) : null;
  }

  async create(entity: Omit<Articulo, 'id' | 'eliminado'>): Promise<Articulo> {
    const id = Crypto.randomUUID();
    const nuevoArticulo: Articulo = { id, ...entity, eliminado: false };

    await this.db.runAsync(
      'INSERT INTO Articulo (id, nombre, eliminado) VALUES (?, ?, 0);',
      [nuevoArticulo.id, nuevoArticulo.nombre]
    );

    return nuevoArticulo;
  }

  async update(id: string, entity: Partial<Articulo>): Promise<Articulo> {
    const current = await this.getById(id);
    if (!current) throw new Error(`Articulo con id ${id} no encontrado.`);

    const updated: Articulo = { ...current, ...entity };

    await this.db.runAsync(
      'UPDATE Articulo SET nombre = ?, eliminado = ? WHERE id = ?;',
      [updated.nombre, updated.eliminado ? 1 : 0, id]
    );

    return updated;
  }

  async softDelete(id: string): Promise<void> {
    await this.db.runAsync('UPDATE Articulo SET eliminado = 1 WHERE id = ?;', [id]);
  }

  async delete(id: string): Promise<void> {
    await this.db.runAsync('DELETE FROM Articulo WHERE id = ?;', [id]);
  }
}
