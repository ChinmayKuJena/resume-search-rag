import { Global, Injectable, Logger, OnModuleInit } from '@nestjs/common';

@Injectable()
export class VectorService {
    private readonly logger = new Logger(VectorService.name);
    private readonly baseUrl = process.env.QDRANT_URL!;
    private readonly apiKey = process.env.QDRANT_API_KEY!;

    private async request<T>(
        path: string,
        method: 'GET' | 'POST' | 'PUT' | 'DELETE',
        body?: any,
    ): Promise<T> {
        const res = await fetch(`${this.baseUrl}${path}`, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'api-key': this.apiKey,
            },
            body: body ? JSON.stringify(body) : undefined,
        });

        if (!res.ok) {
            const error = await res.text();
            this.logger.error(`Qdrant error: ${error}`);
            throw new Error(`Qdrant request failed`);
        }

        return res.json();
    }

    /* ---------------- COLLECTION ---------------- */

    async createCollection(
        collection: string,
        vectorSize: number,
    ) {
        try {
            await this.request(
                `/collections/${collection}`,
                'PUT',
                {
                    vectors: {
                        size: vectorSize,
                        distance: 'Cosine',
                    },
                },
            );
        } catch (err) {
            // ignore already exists
        }
    }

    /* ---------------- UPSERT ---------------- */

    async upsert(
        collection: string,
        points: Array<{
            id: any;
            vector: number[];
            payload?: Record<string, any>;
        }>,
    ) {

        const response = await this.request<{
            result?: { collections?: Array<{ name: string }> };
        }>('/collections', 'GET');

        const collections = response?.result?.collections ?? [];

        if (!collections.some(c => c.name === collection)) {
            this.logger.log(`Collection ${collection} does not exist. Creating...`);
            await this.createCollection(collection, points[0].vector.length);
        }


        return this.request(
            `/collections/${collection}/points`,
            'PUT',
            { points },
        );
    }

    /* ---------------- SEARCH ---------------- */

    async search(
        collection: string,
        vector: number[],
        limit = 10,
        filter?: any,
    ) {
        const payload: any = { vector, limit };
        if (filter) payload.filter = filter;

        const res = await this.request<any>(
            `/collections/${collection}/points/search`,
            'POST',
            payload,
        );

        return res.result;
    }

    /* ---------------- DELETE ---------------- */

    async deleteByFilter(
        collection: string,
        filter: any,
    ) {
        return this.request(
            `/collections/${collection}/points/delete`,
            'POST',
            { filter },
        );
    }
}
