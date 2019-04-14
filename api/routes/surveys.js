const params = require('../controllers/params');
const client = require('../controllers/db');
var index = params.index;

module.exports = (req, res) => {
  client.search({
    "index": "surveys",
    "type": "_doc",
    "body": {
      "_source" : false,
      "from" : 0,
      "size" : 1000,
      "query" : {
        "bool": {
          "filter": [
            {
              "term": {
                "country": req.body.country
              }
            }
          ]
        }
      }
    },
    "filterPath": ["hits.hits._id"]
  })
  .then(resp =>  res.json(resp))
  .catch(err => res.json({"error": err.toString()}));
}
