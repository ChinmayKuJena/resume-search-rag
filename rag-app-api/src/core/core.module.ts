import { Module, Global } from '@nestjs/common';
import { VectorService } from './vector-handler/vector.handler';
import { EmbeddingService } from './embedding-handler/embedding.handler';

@Global() // 👈 IMPORTANT
@Module({
    providers: [VectorService, EmbeddingService],
    exports: [VectorService, EmbeddingService],
})
export class CoreModule { }
