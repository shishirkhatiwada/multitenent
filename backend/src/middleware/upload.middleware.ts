import multer from 'multer';

/**
 * Multer configuration for handling file uploads
 * Files are stored in memory as buffers for direct upload to Cloudinary
 */

// Configure multer to store files in memory
const storage = multer.memoryStorage();

// File filter to accept only images
const fileFilter = (_req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Accept only image files
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'));
  }
};

// Create multer upload instance
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max file size
  },
});

// Middleware for single file upload
export const uploadSingle = upload.single('image');

// Middleware for multiple file uploads
export const uploadMultiple = upload.array('images', 10); // Max 10 images
