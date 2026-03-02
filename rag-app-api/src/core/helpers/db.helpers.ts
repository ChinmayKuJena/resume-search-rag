import { BadRequestException, NotFoundException } from "@nestjs/common"
import { DataSource } from "typeorm";

export interface IServiceResult {
    data: any;
    message: string;
    status: boolean;
}
export const __MSG_CONFIG = {
    generic_error: 'Error in processing request'
}
export class ServiceHelper {

    public static async executeFunction<T = any>(
        ds: DataSource,
        functionName: string,
        params: Record<string, any> = {}
    ): Promise<T> {
        const paramKeys = Object.keys(params);

        // Build placeholders like $1, $2, $3 ...
        const placeholders = paramKeys.map((_, i) => `$${i + 1}`).join(", ");

        // Extract values in order
        const values = paramKeys.map((key) => {
            const val = params[key];
            return typeof val === "object" ? JSON.stringify(val) : val;
        });

        const sql = `SELECT ${functionName}(${placeholders}) as result`;

        const results = await ds.query<any[]>(sql, values);

        return results as T;
    }

    public static dbFunctionToResult(results: any[]) {
        if (results && results.length > 0) {
            const result = results[0].result
            return this.toServiceResult(result)
        }
        else {
            throw new BadRequestException({
                status: false,
                message: 'Error in processing request'
            } as IServiceResult)
        }
    }

    public static toServiceResult(result: IServiceResult) {
        if (result.status) {
            return result
        }
        else {
            throw new BadRequestException(result)
        }
    }

    public static toResult(results: any[], errorMessage: string = __MSG_CONFIG.generic_error) {
        // console.log(results);

        if (results && results.length > 0 && results[0].result !== null) {
            return results[0].result
        }
        else {
            throw new BadRequestException({ message: errorMessage })
        }
    }
}