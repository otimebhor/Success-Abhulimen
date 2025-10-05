import { Department } from "../entities/department";
import { BaseRepository } from "./baseRepository";


export class DepartmentRepository extends BaseRepository<Department> {
  constructor() {
    super(Department);
  }

  async findEmployeesByDepartment(departmentId: number, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    console.log('departmentId', departmentId)
    return this.repository
      .createQueryBuilder('department')
      .leftJoinAndSelect('department.employees', 'employee')
      .where('department.id = :departmentId', { departmentId })
      .getOne();
  }



    async findByName(name: string): Promise<Department | null> {
      return this.repository.findOne({ where: { name } });
    }
}