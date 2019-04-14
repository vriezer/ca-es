const params = require('../controllers/params');
const client = require('../controllers/db');
var index = params.index;

module.exports = (req, res) => {
  var countQuery = {
    "index": index,
    "type": "_doc",
    "body": {
      "query": {
        "bool": {
          "filter": [
            {
              "term": {
                "codableBy": req.body.coderId
              }
            },
            {
              "term": {
                "country":req.body.country
              }
            }
          ]
        }
      }
    }
  };
  var codedQuery = {
    "index": index,
    "type": "_doc",
    "body": {
      "query": {
        "bool": {
          "filter": [
            {
              "term": {
                "country":req.body.country
              }
            },
            {
              "term": {
                "codes.coderId": req.body.coderId
              }
            }
          ]
        }
      }
    }
  };
  var irQuery = {
    "index": index,
    "type": "_doc",
    "body": {
      "query": {
        "bool": {
          "filter": [
            {
              "nested": {
                "path": "reliabilityCodes",
                "query": {
                  "term": {
                    "reliabilityCodes.coderId": req.body.coderId
                  }
                }
              }
            },
            {
              "term": {
                "country":req.body.country
              }
            }
          ]
        }
      }
    }
  };
  var coderTotal = 0;
  var irTotal = 0;
  var coded = 0;
  var irCoded = 0;
  client.count(countQuery)
  .then(resp => {
    coderTotal = resp.count;
    countQuery.body.query.bool.filter[0].term.codableBy = "999";
  })
  .then(() => client.count(countQuery))
  .then(resp => irTotal = resp.count)
  .then(() => client.count(codedQuery))
  .then(resp => coded = resp.count)
  .then(() => client.count(irQuery))
  .then(resp => {
          irCoded = resp.count;
          var result = {
            "total": coderTotal+irTotal,
            "coded": coded+irCoded,
            "remaining": coderTotal+irTotal-coded-irCoded,
            "irRemaining": irTotal-irCoded
          }
          res.json(result);
  })
  .catch(err => res.json({"error": err.toString()}));
}
