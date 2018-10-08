// ROUTES FOR OUR API
// =============================================================================
const express = require('express');
const params = require('./controllers/params');

// Loading functions for specific routes
const articleEdit = require('./routes/admin/article');
const codingvars = require('./routes/admin/codingvars');
const queue = require('./routes/admin/queue');
const irreset = require('./routes/admin/irreset');
const update = require('./routes/update');
const coders = require('./routes/coders');
const articleRead = require('./routes/article');
const counts = require('./routes/counts');
const surveys = require('./routes/surveys');
const survey = require('./routes/survey');

var router = express.Router();

// Meta route to conduct custom searches
router.route('/admin/article').put(articleEdit);

// Get lists of human- and computer-coded variables
router.route('/admin/codervars').get(codingvars(params.codervars));
router.route('/admin/computervars').get(codingvars(params.computervars));

// Putting/deleting articles in/from coder queue
router.route('/admin/codable').put(queue);

// Resetting IR articles/removing IR codes
router.route('/admin/irreset').delete(irreset);

// Update codings one article at a time
router.route('/update').put(update);

// Get list of unique coders for country
router.route('/coders').put(coders);

// Get a document to code, based on coderId and country
// Intercoder reliability documents are served first, then regular documents
router.route('/coding').put(articleRead);

// Get the number of coded/remaining articles per coder
router.route('/codercount').put(counts);

// Get list of survey JSONs
router.route('/surveys').put(surveys);

// CRUD operations for surveys
router.route('/survey')
// PUT is only used for retrieving an existing survey
  .put(survey.put)
  .post(survey.post)
  .delete(survey.delete);

module.exports = router;
