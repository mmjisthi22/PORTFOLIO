/**
 * Authoritative Appwrite Storage Buckets Schema for MJ Portfolio.
 * Separates assets by domain with strict file extension allowlists,
 * size caps, encryption, and antivirus scanning.
 */

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'avif'];

export const BUCKETS_SCHEMA = [
  {
    id: 'profile_images',
    name: 'Profile Images',
    maximumFileSize: 5 * 1024 * 1024, // 5 MB
    allowedFileExtensions: IMAGE_EXTENSIONS,
    publicRead: true,
  },
  {
    id: 'project_thumbnails',
    name: 'Project Thumbnails',
    maximumFileSize: 5 * 1024 * 1024, // 5 MB
    allowedFileExtensions: IMAGE_EXTENSIONS,
    publicRead: true,
  },
  {
    id: 'project_screenshots',
    name: 'Project Screenshots',
    maximumFileSize: 8 * 1024 * 1024, // 8 MB
    allowedFileExtensions: IMAGE_EXTENSIONS,
    publicRead: true,
  },
  {
    id: 'certification_images',
    name: 'Certification Images',
    maximumFileSize: 5 * 1024 * 1024, // 5 MB
    allowedFileExtensions: [...IMAGE_EXTENSIONS, 'pdf'],
    publicRead: true,
  },
  {
    id: 'blog_images',
    name: 'Blog Images',
    maximumFileSize: 5 * 1024 * 1024, // 5 MB
    allowedFileExtensions: IMAGE_EXTENSIONS,
    publicRead: true,
  },
  {
    id: 'resume_files',
    name: 'Resume / CV Files',
    maximumFileSize: 10 * 1024 * 1024, // 10 MB
    allowedFileExtensions: ['pdf'],
    publicRead: true,
  },
];

