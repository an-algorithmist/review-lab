const express = require('express');
const {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject
} = require('../controllers/projectController');
const { protect, student } = require('../middlewares/authMiddleware');
const multer = require('multer');
const path = require('path');
const { directories } = require('../services/storageService');

const router = express.Router();

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, directories.projects);
  },
  filename(req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `zipFile-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/zip' ||
      file.mimetype === 'application/x-zip-compressed' ||
      file.originalname.toLowerCase().endsWith('.zip')) {
    return cb(null, true);
  }
  return cb(new Error('Invalid file type. Only zip files are allowed.'), false);
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024
  }
});

// Set up routes
router.route('/')
  .get(protect, getProjects)
  .post(
    protect, 
    student,
    upload.single('zipFile'),
    createProject
  );

router.route('/:id')
  .get(protect, getProject)
  .put(protect, updateProject)
  .delete(protect, deleteProject);

// IDE routes
const ideController = require('./ideRoutes');
router.use('/', ideController);

module.exports = router;
