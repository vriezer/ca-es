const params = require('../controllers/params');
const client = require('../controllers/db');
var index = params.index;

module.exports = (req, res) => {
  var query = {
    index: index,
    type: "_doc",
    id: req.body.id,
    body: {
     script: {
       // Incredibily long line of code to check various conditions
       // related to the (non-)existence of codes arrays
       inline: "if (ctx._source.reliabilityCodes != null && ctx._source.containsKey(\"reliabilityCodes\") && ctx._source.codableBy == \"999\"){ctx._source.reliabilityCodes.add(params.code)} else if (ctx._source.codableBy == \"999\") {ctx._source.reliabilityCodes = [params.code]} else {ctx._source.codes = params.code}",
     params: { code: req.body.codes }
     }
    }
  };
  client.update(query)
    .then(resp => res.json(resp))
    .catch(err => res.json({"error": err.toString()}));
}
