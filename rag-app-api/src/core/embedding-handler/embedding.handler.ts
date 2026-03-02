import { BadRequestException, Injectable } from "@nestjs/common";
import { IEmbeddingResponse } from "../constant/models";

@Injectable()
export class EmbeddingService {
    private readonly GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
    private readonly GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/embedding-001:embedContent';
    async embedQuestion(question: string) {
        // return this.ollamaHandler(question);
        // return this.openAiHandler(question);
        return this.geminiHandler(question);
    }

    private async geminiHandler(question: string): Promise<IEmbeddingResponse> {
        try {
            const url =
                'https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent';

            const requestBody = {
                model: 'models/gemini-embedding-001', // ✅ EXACT VALUE
                content: {
                    parts: [{ text: question }],
                },
            };

            console.log('Request URL:', url);
            console.log('Request Body:', JSON.stringify(requestBody));

            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': this.GEMINI_API_KEY,
                },
                body: JSON.stringify(requestBody),
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Gemini ${response.status}: ${errText}`);
            }

            const data = await response.json();

            return {
                question,
                embeddingLength: data.embedding.values.length,
                embedding: data.embedding.values,
            };
        } catch (error) {
            console.error(error);
            throw new BadRequestException(
                `Failed to generate embedding from Gemini: ${error.message}`,
            );
        }
    }
}