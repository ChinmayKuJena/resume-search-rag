import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { BadRequestException, Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class UploadService {
    private readonly s3: S3Client;
    private readonly bucket = process.env.AWS_BUCKET_NAME!;
    constructor() {
        this.s3 = new S3Client({
            region: process.env.AWS_REGION,
            endpoint: process.env.S3_ENDPOINT || undefined,
            credentials: {
                accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
            },
            forcePathStyle: true, // REQUIRED for MinIO
        });
    }
    // async onApplicationBootstrap() {
    //     console.log(await this.getSignedDownloadUrl('test-user/user-Abhishek_Sen_Resume.pdf'))
    // }


    /* ---------- UPLOAD ---------- */
    async uploadBuffer(
        file: Express.Multer.File, user: any
    ) {
        try {
            const user_name = user.user_id || 'backend-user';
            const fileName = `user-${(file.originalname)}`;
            const fielPath = `${user_name}/${fileName}`;
            const command = new PutObjectCommand({
                Bucket: this.bucket,
                Key: fielPath,
                Body: file.buffer,
                ContentType: file.mimetype,
                // ACL: 'public-read',
            });

            await this.s3.send(command);

            return {
                // url: `https://${this.bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${fielPath}`,
                key: fielPath
            };
        } catch (error) {
            console.log(error)
            throw new BadRequestException('Failed to upload file.');
        }
    }

    /* ---------- DOWNLOAD ---------- */
    async getObject(key: string) {
        try {
            const response = await this.s3.send(
                new GetObjectCommand({
                    Bucket: this.bucket,
                    Key: key,
                })
            );

            return response.Body; // stream
        } catch {
            throw new BadRequestException("Failed to fetch file from S3");
        }
    }

    async getSignedDownloadUrl(key: string, expiresIn: number = 3600) {
        try {
            const command = new GetObjectCommand({
                Bucket: this.bucket,
                Key: key,
                ResponseContentDisposition: `attachment; filename="resume-${key}"`,
            });

            const signedUrl = await getSignedUrl(this.s3, command, { expiresIn });
            return signedUrl;
        } catch {
            throw new BadRequestException("Failed to generate signed URL");
        }
    }
}
