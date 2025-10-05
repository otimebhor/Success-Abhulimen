import { FindManyOptions, FindOneOptions, Repository, EntityTarget, ObjectLiteral } from "typeorm";
import { AppDataSource } from "../config/database";

export abstract class BaseRepository<T extends ObjectLiteral> {
  protected repository: Repository<T>;

  constructor(entity: EntityTarget<T>) {
    this.repository = AppDataSource.getRepository<T>(entity);
  }

  async findById(id: number): Promise<T | null> {
    return this.repository.findOne({ where: { id } } as any);
  }

  async findAll(options?: FindManyOptions<T>): Promise<T[]> {
    return this.repository.find(options);
  }

  async create(data: Partial<T> | Partial<T>[]) {
    const entity = this.repository.create(data as any);
    return this.repository.save(entity as any);
  }

  async update(id: number, data: Partial<T>): Promise<T | null> {
    await this.repository.update(id, data as any);
    return this.findById(id);
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.repository.delete(id);
    return result.affected !== 0;
  }
}
