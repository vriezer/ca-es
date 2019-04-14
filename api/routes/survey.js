const params = require('../controllers/params');
const client = require('../controllers/db');
var index = params.index;

module.exports = {
  put: function(req, res) {
    client.get({
      index: 'surveys',
      type: "_doc",
      id: req.body.survey
    })
    .then(resp => res.json(JSON.parse(resp._source.json)))
    .catch(err => res.json({"error": err.toString()}));
  },
  post: function(req, res) {
      // Stringifying JSON for easy storage
      req.body.json = JSON.stringify(req.body.json);
      client.index({
        index: 'surveys',
        type: "_doc",
        id: req.body.survey,
        body: {
          "country": req.body.country,
          "json": req.body.json
        }
      })
      .then(resp => res.json(resp))
      .catch(err => res.json({"error": err.toString()}));
  },
  delete: function(req, res) {
      client.delete({
        index: 'surveys',
        type: "_doc",
        id: req.body.survey
    })
    .then(resp => res.json(resp))
    .catch(err => res.json({"error": err.toString()}));
  }
}
