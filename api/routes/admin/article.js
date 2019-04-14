const client = require('../../controllers/db');
const params = require('../../controllers/params');
var index = params.index;
module.exports = (req,res) => {
  client.get({
    index: index,
    type: "_doc",
    id: req.body._id
  })
  .then(resp => {
    resp._source._id = resp._id;
    res.json(resp._source);
  })
  .catch(err => res.json({"error": err.toString()}));
}
