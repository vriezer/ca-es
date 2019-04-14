const client = require('../../controllers/db');
const params = require('../../controllers/params');
var index = params.index;
var irClear = (country) => {
  return {
     "index": index,
     "type": "_doc",
     "body": {
       "script": {
         "source": "ctx._source.remove(\"reliabilityCodes\"); ctx._source.remove(\"codableBy\")"
       },
       "query": {
         "bool": {
           "filter": [{"term":{"country":country}},
              {"term": {"codableBy": "999"}}]
         }
       }
    }
  };
};
module.exports = (req,res) => {
  // Associated queries for route
  // Removing all IR codes for country
  if (req.body.irDelete === true) {
    client.updateByQuery(irClear(req.body.country))
      .then(resp => {
        client.indices.refresh({
          "index": index
        });
        res.json(resp);
      })
      .catch(err => res.json({"error": err.toString()}));
  }
}
