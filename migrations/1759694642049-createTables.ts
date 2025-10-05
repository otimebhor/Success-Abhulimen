import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateTables1759694642049 implements MigrationInterface {
    name = 'CreateTables1759694642049'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`leave_requests\` (\`id\` int NOT NULL AUTO_INCREMENT, \`employeeId\` int NOT NULL, \`startDate\` date NOT NULL, \`endDate\` date NOT NULL, \`status\` enum ('PENDING', 'APPROVED', 'REJECTED', 'PENDING_APPROVAL') NOT NULL DEFAULT 'PENDING', \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_085e18a8900c65b66883d2b129\` (\`startDate\`, \`endDate\`), INDEX \`IDX_a9cc5df6df50aed58f4d84aa4f\` (\`status\`), INDEX \`IDX_4eda1468756ca831495e308e40\` (\`employeeId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`employees\` (\`id\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(255) NOT NULL, \`email\` varchar(255) NOT NULL, \`departmentId\` int NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_4edfe103ebf2fcb98dbb582554\` (\`departmentId\`), UNIQUE INDEX \`IDX_765bc1ac8967533a04c74a9f6a\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`departments\` (\`id\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(255) NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`leave_requests\` ADD CONSTRAINT \`FK_4eda1468756ca831495e308e407\` FOREIGN KEY (\`employeeId\`) REFERENCES \`employees\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`employees\` ADD CONSTRAINT \`FK_4edfe103ebf2fcb98dbb582554b\` FOREIGN KEY (\`departmentId\`) REFERENCES \`departments\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`employees\` DROP FOREIGN KEY \`FK_4edfe103ebf2fcb98dbb582554b\``);
        await queryRunner.query(`ALTER TABLE \`leave_requests\` DROP FOREIGN KEY \`FK_4eda1468756ca831495e308e407\``);
        await queryRunner.query(`DROP TABLE \`departments\``);
        await queryRunner.query(`DROP INDEX \`IDX_765bc1ac8967533a04c74a9f6a\` ON \`employees\``);
        await queryRunner.query(`DROP INDEX \`IDX_4edfe103ebf2fcb98dbb582554\` ON \`employees\``);
        await queryRunner.query(`DROP TABLE \`employees\``);
        await queryRunner.query(`DROP INDEX \`IDX_4eda1468756ca831495e308e40\` ON \`leave_requests\``);
        await queryRunner.query(`DROP INDEX \`IDX_a9cc5df6df50aed58f4d84aa4f\` ON \`leave_requests\``);
        await queryRunner.query(`DROP INDEX \`IDX_085e18a8900c65b66883d2b129\` ON \`leave_requests\``);
        await queryRunner.query(`DROP TABLE \`leave_requests\``);
    }

}
