export enum APP_TYPES {
    ADMIN_PANEL = 1,
    USER_PANEL = 2,
}


export const __AUTH_CONFIG = {
    token_expire: 11,
    refresh_token_expire: '7d',
    secret: 'crystal_visitor_dot_com'
}

export interface IEmbeddingResponse {
    question: string;
    embeddingLength: number;
    embedding: number[];
}

export enum APP_ROLES {
    ADMIN = 1,
    USER = 2
}


export interface VectorChunk {
    id: string;                     // MUST be UUID
    text: string;                   // goes to embedding model
    payload: Record<string, any>;   // goes to vector DB
}