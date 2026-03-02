import { BadRequestException, Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { APP_ROLES, VectorChunk } from 'src/core/constant/models';
import { EmbeddingService } from 'src/core/embedding-handler/embedding.handler';
import { ServiceHelper } from 'src/core/helpers/db.helpers';
import { extractTextFromPDF } from 'src/core/helpers/pdf.helper';
import { VectorService } from 'src/core/vector-handler/vector.handler';
import { UploadService } from 'src/upload/upload.service';
import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from "uuid";

@Injectable()
export class ResumesService {
    private logger = new Logger(ResumesService.name);
    constructor(
        private _db: DataSource,
        private _uploadService: UploadService,
        private _embeddingService: EmbeddingService,
        private _vectorDb: VectorService
    ) { }

    async uploadResume(
        file: Express.Multer.File,
        user_id: string,
        user_name: string
    ) {
        const checkLimit = await ServiceHelper.executeFunction(
            this._db,
            'func_check_resume_limit',
            { user_id }
        );
        const result = ServiceHelper.toResult(checkLimit);
        if (!result) {
            throw new BadRequestException("Resume upload limit reached");
        }
        const s3key = (await this._uploadService.uploadBuffer(file, { user_name })).key;
        this.resumeProcessingPipeline(file.buffer, user_id, s3key).then(() => { });
        return { message: "Resume upload initiated successfully" };
    }
    private async resumeProcessingPipeline(
        file: Buffer,
        user_id: string,
        s3key: string
    ) {
        const extractedText = await extractTextFromPDF(file);
        const structuredJson = await this.jsonBuilderUsingAi(extractedText);

        /* ---------- STORE IN POSTGRES ---------- */
        const payload = {
            pdf_key: s3key,
            other_info: structuredJson,
        };

        const dbResult = await ServiceHelper.executeFunction(
            this._db,
            'func_manage_resume',
            {
                payload,
                user_id,
                role_id: APP_ROLES.USER,
            }
        );

        const resumeId =
            ServiceHelper.dbFunctionToResult(dbResult).data.resume_id;

        /* ---------- BUILD VECTOR CHUNKS ---------- */
        const vectorChunks = this.buildVectorChunks(
            resumeId,
            structuredJson
        );

        if (!vectorChunks.length) return;

        /* ---------- EMBED + UPSERT (BATCH) ---------- */
        const points: any[] = [];

        for (const chunk of vectorChunks) {
            try {
                const embeddingResult =
                    await this._embeddingService.embedQuestion(chunk.text);

                points.push({
                    id: chunk.id,
                    vector: embeddingResult.embedding,
                    payload: {
                        ...chunk.payload,
                        text: chunk.text,
                        user_id,
                        resume_id: resumeId,
                    },
                });
            } catch (err) {
                // do NOT fail whole resume for one bad chunk
                this.logger.error(
                    `Failed to embed chunk ${chunk.id}`,
                    err
                );
            }
        }

        if (!points.length) return;

        /* ---------- UPSERT TO QDRANT ---------- */
        await this._vectorDb.upsert(
            'resumes',
            points
        );

        this.logger.log(
            `Resume ${resumeId} indexed with ${points.length} vectors`
        );
    }


    private async jsonBuilderUsingAi(resumeText: string) {
        const response = await fetch(process.env.GROQ_API_URL!, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: "llama-3.1-8b-instant",
                temperature: 0,
                messages: [
                    {
                        role: "system",
                        content: `
You are a resume parser.
Return ONLY valid JSON.
Do not include markdown, comments, or explanations.
If data is missing, return empty string or empty array.
`,
                    },
                    {
                        role: "user",
                        content: `
Extract resume data in EXACT JSON format:

{
  "personal_info": {
    "name": "",
    "email": "",
    "phone": "",
    "location": "",
    "linkedin": "",
    "github": ""
  },
  "education_info": [],
  "work_experience_info": [],
  "skills": []
}

Resume text:
"""
${resumeText}
"""
`,
                    },
                ],
            }),
        });

        if (!response.ok) {
            throw new InternalServerErrorException(await response.text());
        }

        const data = await response.json();

        try {
            return JSON.parse(data.choices[0].message.content);
        } catch {
            throw new InternalServerErrorException("Invalid JSON returned by Groq");
        }
    }

    buildVectorChunks(
        attachmentId: string,
        parsedResume: any
    ): VectorChunk[] {
        const chunks: VectorChunk[] = [];

        /* -------- SKILLS -------- */
        if (parsedResume.skills?.length) {
            chunks.push({
                id: uuidv4(), // ✅ valid Qdrant ID
                text: `Skills include ${parsedResume.skills.join(", ")}.`,
                payload: {
                    attachment_id: attachmentId,
                    chunk_type: "skills",
                    skills: parsedResume.skills,
                },
            });
        }

        /* -------- EXPERIENCE (one per job) -------- */
        parsedResume.work_experience_info?.forEach((exp: any) => {
            chunks.push({
                id: uuidv4(), // ✅ valid Qdrant ID
                text: `Worked as ${exp.position} at ${exp.company}. ${exp.description}`,
                payload: {
                    attachment_id: attachmentId,
                    chunk_type: "experience",
                    company: exp.company,
                    position: exp.position,
                    location: exp.location,
                },
            });
        });

        /* -------- EDUCATION -------- */
        parsedResume.education_info?.forEach((edu: any) => {
            chunks.push({
                id: uuidv4(), // ✅ valid Qdrant ID
                text: `${edu.degree} in ${edu.field_of_study} from ${edu.university}.`,
                payload: {
                    attachment_id: attachmentId,
                    chunk_type: "education",
                    degree: edu.degree,
                    field_of_study: edu.field_of_study,
                },
            });
        });

        return chunks;
    }

    async searchResumes(
        query: string,
        user_id?: string,
        limit: number = 10
    ) {
        // Embed the search query
        const embeddingResult = await this._embeddingService.embedQuestion(query);

        // Build filter for vector search
        const filter: any = {};
        if (user_id) {
            filter.must = [
                {
                    key: "user_id",
                    match: { value: user_id }
                }
            ];
        }

        // Search vector database
        const searchResults = await this._vectorDb.search(
            'resumes',
            embeddingResult.embedding,
            limit,
            Object.keys(filter).length > 0 ? filter : undefined
        );

        // Handle empty search results
        if (!searchResults || searchResults.length === 0) {
            return {
                query,
                total_results: 0,
                results: []
            };
        }

        // Extract unique resume IDs
        const resumeIds = Array.from(
            new Set(
                searchResults
                    .map((result: any) => result?.payload?.resume_id)
                    .filter(id => id !== undefined && id !== null)
            )
        );

        // If no valid resume IDs, return search results without metadata
        if (resumeIds.length === 0) {
            return {
                query,
                total_results: searchResults.length,
                results: searchResults.map((result: any) => ({
                    score: result.score,
                    chunk_type: result.payload?.chunk_type,
                    matched_text: result.payload?.text,
                    metadata: {},
                }))
            };
        }

        // Fetch resume metadata from PostgreSQL
        const resumeMetadata = await ServiceHelper.executeFunction(
            this._db,
            'func_get_resume_metadata',
            { payload: { resume_ids: resumeIds } }
        );

        const metadataMap = new Map();
        const metadataResult = ServiceHelper.dbFunctionToResult(resumeMetadata);

        if (metadataResult.data?.resumes) {
            metadataResult.data.resumes.forEach((resume: any) => {
                metadataMap.set(resume.resume_id, resume);
            });
        }

        // Combine vector search results with metadata
        const results = searchResults.map((result: any) => {
            const metadata = metadataMap.get(result.payload?.resume_id);
            return {
                resume_id: result.payload?.resume_id,
                score: result.score,
                chunk_type: result.payload?.chunk_type,
                matched_text: result.payload?.text,
                metadata: metadata || {},
            };
        });

        return {
            query,
            total_results: results.length,
            results
        };
    }
}
