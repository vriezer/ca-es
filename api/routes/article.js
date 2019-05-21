const params = require('../controllers/params');
const client = require('../controllers/db');
var index = params.index;

// Cleaning function for articles
function cleanArticle(resp) { // Serve selected data to coders
  var cleaned = resp.hits.hits[0]._source;
  // delete cleaned.codableBy; Serving codableBy, because of sentence coding
  delete cleaned.reliabilityCodes;
  delete cleaned.misc;
  cleaned._id = resp.hits.hits[0]._id;
  //######################################//
  // computerCodes are not served because
  // of issues with storing computerCodes
  // as regular codes during coding
  // Validation coding is not supported!
  //#####################################//

  // Only serve computerCodes on uncoded articles
  // When (manual) codes already exist, by definition, it must be a recoding
  // and the original (manual) codes must be provided.
  // if (cleaned.computerCodes && !cleaned.codes) {
  //   cleaned.codes = cleaned.computerCodes
  // }
  return cleaned;
}

module.exports = (req, res) => {
  var finished = { title: 'No more articles to code', preteaser:'',teaser:'',subtitle:'',text:'',_id:'' };
  var coderQuery = {
    "index": index,
    "type": "_doc",
    "body": {
      "query": {
        "function_score" : {
          "query": {
            "bool": {
              "filter": [
                {
                  "term": {
                    "codableBy": "999"
                  }
                },
                {
                  "term": {
                    "country":req.body.country
                  }
                },
                {
                  "bool": {
                    "must_not": [
                      {
                        "nested": {
                          "path": "reliabilityCodes",
                          "query": {
                            "term": {
                              "reliabilityCodes.coderId": req.body.coderId
                            }
                          }
                        }
                      }
                    ]
                  }
                }
              ],
              "must_not": [
                {
                  "terms": {
                    "_id": req.body.ids
                  }
                },
                {
                  "term": {
                    "codes.coderId": req.body.coderId
                  }
                }
              ]
            }
          },
          "random_score": {},
          "boost_mode": "sum"
        }
      }
    }
  };
  // Using a count to determine if there are any intercoder reliability
  // documents left, to avoid executing multiple queries
  client.count(coderQuery)
  .then(resp => {
    var ir = resp.count;
    // Setting size to limit actual queries to 1 doc
    coderQuery.body.size = 1;
    // Checking wheter an intercoder reliability document should be served
    if (ir === 0) {
      coderQuery.body.query.function_score.query.bool.filter[0].term.codableBy = req.body.coderId;
    }
  })
  .then(resp => client.search(coderQuery))
  .then(resp => {
        if (resp.hits.total.value > 0) {
          res.json(cleanArticle(resp))
        } else {
          res.json(finished);
        }
    })
  .catch(err => res.json({"error": err.toString()}));
}
