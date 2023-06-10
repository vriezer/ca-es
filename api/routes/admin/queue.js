const client = require('../../controllers/db');
const params = require('../../controllers/params');
var index = params.index;

// Function for generating bulk updates
var bulk = (req, resp, qtyCoder) => {
  var ids = [];
  var bulk = {};
  bulk.body = [];
  bulk.refresh = "wait_for";
  resp.hits.hits.forEach(function(item) {
    ids.push(item._id);
  });
  // Creating the bulk body
  req.body.coderId.forEach(function(coder, i){
    var idslice = ids.slice(qtyCoder*i,qtyCoder*i+qtyCoder);
    idslice.forEach(function(id){
      bulk.body.push({update: { _index: index, _type: "_doc", _id: id } });
      bulk.body.push({ doc: { codableBy: coder}});
    });
  });
  return bulk;
};

// Associated queries for route
var clear = (country,id) => {
  return {
     "index": index,
     "type": "_doc",
     "body": {
       "script": {
         "source": "ctx._source.remove(\"codableBy\")"
       },
       "query": {
         "bool": {
           "must_not": [{"exists": {"field": "codes"}},
           {"nested": {
              "path": "reliabilityCodes",
              "query": {
                  "bool": {
                      "must": [ // Must is inverted by must_not above
                          { // So checking that reliabilityCodes does NOT exist
                              "exists": {
                                  "field": "reliabilityCodes"
                              }
                          }
                      ]
                  }
              }
          }
        }
         ],
           "filter": [{"term":{"country":country}},
              {"term": {"codableBy": id}}]
         }
       }
    }
  };
};

var recode = (req) => {
        var query = {
    "index": index,
    "type": "_doc",
    "slices": 1,
    "timeout": "4m",
    "refresh": true,
    "body": {
      "script": {
        "source": "ctx._source.codes.remove(\"coderId\"); ctx._source.remove(\"codableBy\")",
        "lang": "painless"
      },
      "query": {
        "bool": {
          "filter": [{"term":{"country":req.body.country}}]
        }
      }
    }
  }
  if (req.body.varVal) {
    var term = {};
    term[req.body.varName] = req.body.varVal
    query.body.query.bool.filter.push({"term" : term});
  } else {
    query.body.query.bool.filter.push({"exists" : { "field" : req.body.varName }})
  }
  return query;
};

var code = (req) => {
  var query = {
    "index": index,
    "type": "_doc",
    "body": {
      "_source": false,
      "size": req.body.qty,
      "query": {
        "function_score": {
          "query": {
            "bool": {
              "must_not": {
                "exists": {
                  "field": "codableBy"
                }
              },
              "filter": [{
                "term": {
                  "country":req.body.country
                }
              }]
            }
          },
          "random_score": {},
          "boost_mode": "sum"
        }
      }
    },
    "filterPath": ["hits.hits._id"]
  };
  if (req.body.minLength) { // Only select articles that have at least x words in them
    query.body.query.function_score.query.bool.filter.push({
      "script": {
        "script": {
          "source": "doc[\"text.length\"].value+doc[\"title.length\"].value+doc[\"subtitle.length\"].value+doc[\"teaser.length\"].value+doc[\"preteaser.length\"].value > "+req.body.minLength+"",
          "lang": "painless"
        }
      }
    });
  } // If type of coding is not regular (but recoding or validation),
  //only select articles that match specific variables or values.
  if (req.body.codingType != '0' && req.body.varName) {
    if (req.body.varVal) {
      var wildcard = {};
      wildcard[req.body.varName+'.keyword'] = req.body.varVal
      query.body.query.function_score.query.bool.filter.push(
        {"wildcard": wildcard}
      );
    } else {
      query.body.query.function_score.query.bool.filter.push(
        {"exists": {"field": req.body.varName}}
      );
    }
  }
  return query;
};

module.exports = (req,res) => {

  // Removing uncoded articles from coder queue
  // Does not work when recoding existing articles
  // Allowing updates for multiple coders in one go
  if (req.body.delete === true) {

    req.body.coderId.forEach(function(coderId) {
      client.updateByQuery(clear(req.body.country, coderId))
        .then(resp => {
          client.indices.refresh({
            "index": index
          });
          res.json(resp);
        })
        .catch(err => res.json({"error": err.toString()}));
    });

  // Removing existing codableBy and codes.coderId markings when recoding articles
  } else if (req.body.codingType === '1') {
    // Resetting articles to be recoded
    var qtyCoder = null;
    client.updateByQuery(recode(req))
    //Dividing the total number of recodable articles by the number of coders
    .then(resp => {
      qtyCoder = Math.ceil(resp.updated/req.body.coderId.length)
      req.body.qty = resp.updated
    })
    // Assigining the now unassigned articles to coders for recoding
    .then(() => client.search(code(req)))
    .then(resp => client.bulk(bulk(req, resp, qtyCoder)))
    .then(resp => res.json(resp))
    .catch(err => res.json({"error": err.toString()}));
  } else {
    // Setting the amount of articles per coder
    var qtyCoder = req.body.qty;
    // Calculating the total number of articles to be selected for coding
    req.body.qty = Math.ceil(req.body.qty*req.body.coderId.length);
    client.search(code(req))
    .then(resp => client.bulk(bulk(req, resp, qtyCoder)))
    .then(resp => res.json(resp))
    .catch(err => res.json({"error": err.toString()}))
  }
}
