const params = require('../controllers/params');
const client = require('../controllers/db');
var index = params.index;

module.exports = (req, res) => {
  var query = {
    "index": index,
    "type": "_doc",
    "body": {
      "size": 0,
      "query": {
        "bool": {
          "filter":[{
            "term":{
              "country":req.body.country
            }
          }]
        }
      },
      "aggs": {
        "coders": {
          "terms": {
            "field": "codableBy", "size": 500
          }
        }
      }
    }, "filterPath": [ "aggregations.coders.buckets.key"]
  }
  client.search(query)
  .then(resp => res.json(resp))
  .catch(err => res.json({"error": err.toString()}))
}
