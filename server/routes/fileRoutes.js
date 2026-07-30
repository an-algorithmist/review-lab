const express = require('express');
const { downloadZipFile } = require('../controllers/fileController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/download/zip/:projectId', protect, downloadZipFile);

module.exports = router;
