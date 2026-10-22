import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { Permission } from '@denoor/shared';
import { RequireAnyPermission } from '../common/auth.decorators';

/** Yuklenen dosyalarin durdugu klasor — sunucu bunu statik olarak yayinlar */
export const UPLOAD_DIR = join(process.cwd(), 'uploads');

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_BYTES = 5 * 1024 * 1024;

if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR, { recursive: true });

/**
 * Gorsel yukleme.
 *
 * Fotograflar kafedeki sunucunun diskinde durur; buluta bagimlilik yoktur,
 * internet kesikken de urun gorselleri gorunur. Arayuz gorseli gondermeden
 * once tarayicida kucultur, bu yuzden dosyalar birkac yuz kilobayti gecmez.
 */
@Controller('uploads')
export class UploadsController {
  @Post('image')
  // Kafe menusunu duzenleyen de magaza rafini duzenleyen de gorsel yukler.
  @RequireAnyPermission(Permission.PRODUCT_MANAGE, Permission.STORE_PRODUCT_MANAGE)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: UPLOAD_DIR,
        filename: (_request, file, callback) => {
          const extension = extname(file.originalname).toLowerCase() || '.jpg';
          callback(null, `${Date.now().toString(36)}-${randomBytes(6).toString('hex')}${extension}`);
        },
      }),
      limits: { fileSize: MAX_BYTES },
      fileFilter: (_request, file, callback) => {
        if (!ALLOWED.has(file.mimetype)) {
          callback(new BadRequestException('Yalnizca JPG, PNG, WEBP veya GIF yuklenebilir'), false);
          return;
        }
        callback(null, true);
      },
    }),
  )
  upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Dosya gonderilmedi');
    return {
      url: `/uploads/${file.filename}`,
      size: file.size,
      mimeType: file.mimetype,
    };
  }
}
