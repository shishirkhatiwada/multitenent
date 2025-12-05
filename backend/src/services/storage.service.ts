import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { env } from '../config/env';

/**
 * Storage Service for handling file uploads to Cloudinary
 */
export class StorageService {
  constructor() {
    // Configure Cloudinary
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
    });
  }

  /**
   * Upload an image to Cloudinary
   * @param file - File buffer or base64 string
   * @param folder - Cloudinary folder path (e.g., 'products', 'stores')
   * @param publicId - Optional custom public ID
   * @returns Upload result with URL and public ID
   */
  async uploadImage(
    file: Buffer | string,
    folder: string = 'products',
    publicId?: string
  ): Promise<{ url: string; publicId: string; secureUrl: string }> {
    try {
      // Convert buffer to base64 if needed
      const fileData = Buffer.isBuffer(file) 
        ? `data:image/jpeg;base64,${file.toString('base64')}`
        : file;

      const uploadOptions: any = {
        folder,
        resource_type: 'image',
        transformation: [
          { width: 1200, height: 1200, crop: 'limit' },
          { quality: 'auto' },
          { fetch_format: 'auto' }
        ]
      };

      if (publicId) {
        uploadOptions.public_id = publicId;
      }

      const result: UploadApiResponse = await cloudinary.uploader.upload(
        fileData,
        uploadOptions
      );

      return {
        url: result.url,
        publicId: result.public_id,
        secureUrl: result.secure_url,
      };
    } catch (error) {
      console.error('Cloudinary upload error:', error);
      throw new Error(`Failed to upload image: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Delete an image from Cloudinary
   * @param publicId - The public ID of the image to delete
   * @returns Deletion result
   */
  async deleteImage(publicId: string): Promise<{ result: string }> {
    try {
      const result = await cloudinary.uploader.destroy(publicId);
      
      if (result.result !== 'ok' && result.result !== 'not found') {
        throw new Error(`Failed to delete image: ${result.result}`);
      }

      return { result: result.result };
    } catch (error) {
      console.error('Cloudinary delete error:', error);
      throw new Error(`Failed to delete image: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate an optimized image URL with transformations
   * @param publicId - The public ID of the image
   * @param options - Transformation options
   * @returns Optimized image URL
   */
  generateOptimizedUrl(
    publicId: string,
    options: {
      width?: number;
      height?: number;
      crop?: string;
      quality?: string | number;
      format?: string;
    } = {}
  ): string {
    try {
      const {
        width = 800,
        height = 800,
        crop = 'limit',
        quality = 'auto',
        format = 'auto',
      } = options;

      return cloudinary.url(publicId, {
        transformation: [
          { width, height, crop },
          { quality },
          { fetch_format: format }
        ],
        secure: true,
      });
    } catch (error) {
      console.error('Error generating optimized URL:', error);
      throw new Error(`Failed to generate optimized URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Upload multiple images
   * @param files - Array of file buffers or base64 strings
   * @param folder - Cloudinary folder path
   * @returns Array of upload results
   */
  async uploadMultipleImages(
    files: (Buffer | string)[],
    folder: string = 'products'
  ): Promise<Array<{ url: string; publicId: string; secureUrl: string }>> {
    try {
      const uploadPromises = files.map(file => this.uploadImage(file, folder));
      return await Promise.all(uploadPromises);
    } catch (error) {
      console.error('Error uploading multiple images:', error);
      throw new Error(`Failed to upload multiple images: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Delete multiple images
   * @param publicIds - Array of public IDs to delete
   * @returns Array of deletion results
   */
  async deleteMultipleImages(publicIds: string[]): Promise<Array<{ result: string }>> {
    try {
      const deletePromises = publicIds.map(publicId => this.deleteImage(publicId));
      return await Promise.all(deletePromises);
    } catch (error) {
      console.error('Error deleting multiple images:', error);
      throw new Error(`Failed to delete multiple images: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
