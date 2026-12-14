const router = require('express').Router();
const controller = require('../controllers/rbacController');
const userController = require('../controllers/userController');
const { permission } = require('../middlewares/permission');

router.get('/users', permission('user.view'), userController.index);
router.get('/users/create', permission('user.create'), userController.create);
router.post('/users', permission('user.create'), userController.store);
router.get('/users/:id/edit', permission('user.update'), userController.edit);
router.post('/users/:id/update', permission('user.update'), userController.update);
router.post('/users/:id/delete', permission('user.delete'), userController.destroy);
router.get('/users/:id/roles', permission('user.assign_role'), userController.roles);
router.post('/users/:id/roles', permission('user.assign_role'), userController.saveRoles);

router.get('/matrix', permission('role.update'), controller.matrixIndex);
router.get('/roles', permission('role.view'), controller.listRoles);
router.get('/roles/create', permission('role.create'), controller.createRole);
router.post('/roles', permission('role.create'), controller.storeRole);
router.get('/roles/:id/edit', permission('role.update'), controller.editRole);
router.post('/roles/:id/update', permission('role.update'), controller.updateRole);
router.post('/roles/:id/delete', permission('role.delete'), controller.destroyRole);
router.get('/roles/:id/permissions', permission('role.update'), controller.matrix);
router.post('/roles/:id/permissions', permission('role.update'), controller.saveMatrix);

router.get('/permissions', permission('permission.view'), controller.listPermissions);
router.get('/permissions/create', permission('permission.create'), controller.createPermission);
router.post('/permissions', permission('permission.create'), controller.storePermission);
router.post('/permissions/:id/delete', permission('permission.delete'), controller.destroyPermission);

module.exports = router;
