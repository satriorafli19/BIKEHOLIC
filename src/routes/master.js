const router = require('express').Router();
const controller = require('../controllers/masterController');
const motorImage = require('../controllers/motorImageController');
const { permission } = require('../middlewares/permission');
const { upload } = require('../middlewares/upload');

router.get('/motor/:id/gambar', permission('motor.view'), motorImage.image);

for (const [entity, actions] of Object.entries(controller)) {
  router.get(`/${entity}`, permission(`${entity}.view`), actions.index);
  router.get(`/${entity}/create`, permission(`${entity}.create`), actions.create);
  router.post(`/${entity}`, permission(`${entity}.create`), upload.single('gambar'), actions.store);
  router.get(`/${entity}/:id/edit`, permission(`${entity}.update`), actions.edit);
  router.post(`/${entity}/:id/update`, permission(`${entity}.update`), upload.single('gambar'), actions.update);
  router.post(`/${entity}/:id/delete`, permission(`${entity}.delete`), actions.destroy);
}

module.exports = router;
