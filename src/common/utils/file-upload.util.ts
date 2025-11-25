// src/common/utils/file-upload.util.ts
import { BadRequestException } from '@nestjs/common';
import { diskStorage } from 'multer';
import { extname } from 'path';

export const createMulterOptions = (
  destination: string,
  prefixName: string,
) => {
  return {
    storage: diskStorage({
      destination: destination, // Folder tujuan (bisa dinamis)
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname);
        // Format nama file: prefix-timestamp-random.jpg
        cb(null, `${prefixName}-${uniqueSuffix}${ext}`);
      },
    }),
    limits: { fileSize: 2 * 1024 * 1024 }, // Limit 2MB
    fileFilter: (req: any, file: any, cb: any) => {
      if (!file.mimetype.match(/\/(jpg|jpeg|png)$/)) {
        return cb(
          new BadRequestException(
            'Hanya file gambar (jpg/png) yang diperbolehkan!',
          ),
          false,
        );
      }
      cb(null, true);
    },
  };
};
