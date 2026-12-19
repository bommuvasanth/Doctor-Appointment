/**
 * Multer Configuration for File Uploads
 * Handles certificate uploads with validation
 */

import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Allowed file types for certificates
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
];

const ALLOWED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];

// Maximum file size: 5MB
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'uploads', 'certificates');
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp-randomstring-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, ext);
    const sanitizedBaseName = baseName.replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 50);
    cb(null, `${sanitizedBaseName}-${uniqueSuffix}${ext}`);
  },
});

// File filter
const fileFilter = (req, file, cb) => {
  // Check MIME type
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(
      new Error('Invalid file type. Only PDF, JPG, JPEG, and PNG files are allowed.'),
      false
    );
  }

  // Check file extension
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return cb(
      new Error('Invalid file extension. Only .pdf, .jpg, .jpeg, and .png are allowed.'),
      false
    );
  }

  cb(null, true);
};

// Multer upload configuration
export const uploadCertificate = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1, // Single file upload
  },
});

const brandingStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'uploads', 'branding');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `logo-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

export const uploadBrandingLogo = multer({
  storage: brandingStorage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
    };
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes[ext] !== file.mimetype) {
      return cb(new Error('Logo must be a JPEG, PNG, or WebP image.'));
    }
    return cb(null, true);
  },
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
});

const doctorRegistrationStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDirectory = file.fieldname === 'certificate' ? 'certificates' : 'doctors';
    const uploadDir = path.join(__dirname, '..', 'uploads', uploadDirectory);
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const prefix = file.fieldname === 'certificate'
      ? path.basename(file.originalname, path.extname(file.originalname))
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .substring(0, 50)
      : 'doctor';
    cb(null, `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

export const uploadDoctorRegistrationFiles = multer({
  storage: doctorRegistrationStorage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = file.fieldname === 'certificate'
      ? { '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' }
      : file.fieldname === 'profileImage'
        ? { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }
        : {};
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedTypes[ext] || allowedTypes[ext] !== file.mimetype) {
      return cb(new Error(file.fieldname === 'certificate'
        ? 'Certificate must be a PDF, JPEG, or PNG file.'
        : 'Profile photo must be a JPEG, PNG, or WebP image.'));
    }
    return cb(null, true);
  },
  limits: { fileSize: MAX_FILE_SIZE, files: 2 },
});

/**
 * Delete file from filesystem
 * @param {string} filePath - Path to file
 */
export function deleteFile(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (error) {
    console.error('Error deleting file:', error);
  }
}

export function getCertificateFilePath(documentUrl) {
  const prefix = '/uploads/certificates/';
  if (typeof documentUrl !== 'string' || !documentUrl.startsWith(prefix)) {
    throw new Error('Invalid certificate file path');
  }
  const filename = documentUrl.slice(prefix.length);
  if (!filename || filename !== path.basename(filename) || filename.includes('\\')) {
    throw new Error('Invalid certificate file path');
  }
  return path.join(__dirname, '..', 'uploads', 'certificates', filename);
}

/**
 * Get file path from document URL
 * @param {string} documentUrl - URL or path to document
 * @returns {string} - Absolute file path
 */
export function getFilePath(documentUrl) {
  // If it's already an absolute path, return it
  if (path.isAbsolute(documentUrl)) {
    return documentUrl;
  }

  // If it's a relative path, construct absolute path
  return path.join(__dirname, '..', documentUrl);
}

/**
 * Validate file exists
 * @param {string} filePath - Path to file
 * @returns {boolean} - True if file exists
 */
export function fileExists(filePath) {
  try {
    return fs.existsSync(filePath);
  } catch (error) {
    return false;
  }
}
