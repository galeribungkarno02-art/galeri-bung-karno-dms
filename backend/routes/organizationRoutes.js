const express = require('express');
const {
  listManagement,
  getManagementDetail,
  createManagement,
  updateManagement,
  deleteManagement,
  getManagementPhoto,
  getOrganizationStructure,
  createStructureNode,
  updateStructureNode,
  deleteStructureNode,
} = require('../controllers/organizationController');
const { authenticateToken, authorizePermissions } = require('../middleware/authMiddleware');
const { uploadMemberPhoto } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Rute Data Pengurus
router.get('/management', authenticateToken, authorizePermissions('members.view'), listManagement);
router.get('/management/:id', authenticateToken, authorizePermissions('members.view'), getManagementDetail);
router.get('/management/:id/photo', authenticateToken, authorizePermissions('members.view'), getManagementPhoto);
router.post('/management', authenticateToken, authorizePermissions('members.manage'), uploadMemberPhoto.single('photo'), createManagement);
router.put('/management/:id', authenticateToken, authorizePermissions('members.manage'), uploadMemberPhoto.single('photo'), updateManagement);
router.delete('/management/:id', authenticateToken, authorizePermissions('members.manage'), deleteManagement);

// Rute Struktur Organisasi Dinamis
router.get('/structure', authenticateToken, authorizePermissions('members.view'), getOrganizationStructure);
router.post('/structure', authenticateToken, authorizePermissions('members.manage'), createStructureNode);
router.put('/structure/:id', authenticateToken, authorizePermissions('members.manage'), updateStructureNode);
router.delete('/structure/:id', authenticateToken, authorizePermissions('members.manage'), deleteStructureNode);

module.exports = router;
