// server.js

// BASE SETUP
// =============================================================================

// call the packages we need
var express    = require('express');        // call express
var app        = express();                 // define our app using express
var bodyParser = require('body-parser');
var cors       = require('cors')
var elasticsearch = require('elasticsearch');

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

/*
Using cors to set Allow-Origin headers to allow for local access between
NodeJS API and webinterface. This might not be necessary on a production server,
because connections between the webinterface and API will never be local.
*/
const corsOptions = {
  origin: '*'
}
app.use(cors(corsOptions))

app.use(function(req, res, next) {
    res.header("Access-Control-Allow-Origin", '*');
    res.header("Access-Control-Allow-Credentials", true);
    res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS');
    res.header("Access-Control-Allow-Headers", 'Origin,X-Requested-With,Content-Type,Accept,content-type,application/json');
    next();
});

var port = process.env.PORT || 4000;        // set our port

// Setting up the connection to ElasticSearch
var index = "maml"; // setting Elasticsearch index name
var client = new elasticsearch.Client({
  host: 'localhost:9200'
});


// Functions used in ROUTES
// =============================================================================
function cleanArticle(resp,update) { // Serve selected data to coders
  var cleaned = resp.hits.hits[0]._source;
  if (!update) {
    delete cleaned.codes;
  }
  delete cleaned.codableBy;
  delete cleaned.reliabilityCodes;
  delete cleaned.misc;
  cleaned._id = resp.hits.hits[0]._id;
  return cleaned;
}

function selectForCoding(qty,country,minLength) { // Select articles for coding
  var query = {"index": index,"type": "doc","body":
                  {"_source" : false,"size" : qty,"query" :
                    {"function_score" : {"query":
                      {
                        "bool": {
                          "must_not": {"exists": {"field": "codableBy"}},
                          "filter": [{"term":{"country":country}}]
                        }},
                        "random_score": {},
                        "boost_mode": "sum"
                      } }
                  }, "filterPath": [ "hits.hits._id"]
  };
  if (minLength) {
    query.body.query.function_score.query.bool.filter.push(    {
            "script" : {
                "script" : {
                    "source": "doc[\"text.length\"].value+doc[\"title.length\"].value+doc[\"subtitle.length\"].value+doc[\"teaser.length\"].value+doc[\"preteaser.length\"].value > "+minLength+"",
                    "lang": "painless"
                 }
            }
        });
  }
  return query;
}

// ROUTES FOR OUR API
// =============================================================================
var router = express.Router();
router.use(function(req, res, next) {
    // do logging
    // Currently, no logs have been enabled for the production server
    next(); // make sure we go to the next routes and don't stop here
});
// Meta route to conduct custom searches
router.route('/admin/article')
      .put(function(req,res){
        client.get({
          index: index,
          type: 'doc',
          id: req.body._id
        }).then(function (resp) {
            var response = resp._source;
            response._id = resp._id;
            res.json(response);
        }, function (err) {
            console.trace(err);
            res.json(err)
        });
      });

// Update codings
router.route('/update')
      .put(function(req, res) {
        client.update({
                 index: index,
                 type: 'doc',
                 id: req.body.id,
                 body: {
                   script: {
                     // Incredibily long line of code to check various conditions
                     // related to the (non-)existence of codes arrays
                     inline: "if (ctx._source.reliabilityCodes != null && ctx._source.containsKey(\"reliabilityCodes\") && ctx._source.codableBy == \"999\"){ctx._source.reliabilityCodes.add(params.code)} else if (ctx._source.codableBy == \"999\") {ctx._source.reliabilityCodes = [params.code]} else {ctx._source.codes = params.code}",
                   params: { code: req.body.codes }
                   }
                 }
               })
            .then(function (resp) {
                res.json(resp);
            }, function (err) {
                console.trace(err);
                res.json(err);
            });
      });


// Putting/deleting articles in/from coder queue
router.route('/admin/codable')
.put(function(req,res){
  if (req.body.delete === true) {
    // Allowing updates for multiple coders in one go
    req.body.coderId.forEach(function(coderId) {
      client.updateByQuery({
               index: index,
               type: 'doc',
               body: {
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
                     "filter": [{"term":{"country":req.body.country}},
                        {"term": {"codableBy": coderId}}]
                   }
                 }
              }
             })
             .then(function (resp1) {
                 client.indices.refresh({
                   "index": index
                 }).then(function (resp2) {
                     res.json(resp1);
                 }, function (err2) {
                     console.trace(err2.message);
                     res.json(err2)
                 });
             }, function (err1) {
                 console.trace(err1);
                 res.json(err1);
             });
          });
  } else {
    if (req.body.minLength) {
      selectQuery = selectForCoding(req.body.qty,req.body.country,req.body.minLength);
    } else {
      selectQuery = selectForCoding(req.body.qty,req.body.country);
    }
    // Getting a randomized selection of document _id's
    req.body.coderId.forEach(function(coderId) {
      client.search(selectQuery).then(function (resp) {
          if (resp.hits) {
            var bulk = {};
            bulk.body = [];
            bulk.refresh = "wait_for";
            // Constructing a bulk update to set codableBy for those documents
            resp.hits.hits.forEach(function(item) {
              bulk.body.push({update: { _index: index, _type: 'doc', _id: item._id } });
              bulk.body.push({ doc: { codableBy: coderId}});
            });
                client.bulk(bulk).then(function (out) {
                    res.json(out);
                }, function (err1) {
                    console.trace(err1.message);
                    res.json(err1)
                });
          } else {
            res.json('{"message": "No more articles to be selected for coder '+coderId+'"}');
          }

      }, function (err) {
          console.trace(err.message);
          res.json(err)
      });
    });
  }
})

// Get list of unique coders for country
router.route('/coders')
      .put(function(req,res){
        client.search(
          {"index": index,"type": "doc","body":
              {
                "size": 0,
                "query":
                {"bool": {"filter":[{"term":{"country":req.body.country}}]}},
                "aggs": {"coders": {"terms": { "field": "codableBy", "size": 500}}}
            }, "filterPath": [ "aggregations.coders.buckets.key"]
          }
        ).then(function (resp) {
            res.json(resp);
        }, function (err) {
            console.trace(err.message);
            res.json(err)
        });
      });


// Get a document to code, based on coderId and country
// Intercoder reliability documents are served first, then regular documents
router.route('/coding')
    .put(function(req, res) {
      var finished = { title: 'No more articles to code', preteaser:'',teaser:'',subtitle:'',text:'',_id:'' };
      var coderQuery = {"index": index,"type": "doc","body":
      {"query":
      {"function_score" : {"query":
      {
        "bool": {"filter": [{"term":{"codableBy": "999"}},
                  {"term":{"country":req.body.country}},
                  {"bool": {"must_not": [
                    {"nested": {"path": "reliabilityCodes","query": {"term": {"reliabilityCodes.coderId": req.body.coderId}}}}]}}
                  ],
                "must_not": [{"terms": {"_id": req.body.ids}},
                {"term":{"codes.coderId": req.body.coderId}}
              ]
              }
            },
              "random_score": {},
              "boost_mode": "sum"
           }
        }
}};
      // Using a count to determine if there are any intercoder reliability
      // documents left, to avoid executing multiple queries
      client.count(coderQuery).then(function (resp) {
        var ir = resp.count;
        // Setting size to limit actual queries to 1 doc
        coderQuery.body.size = 1;
        if (ir === 0) {
          coderQuery.body.query.function_score.query.bool.filter[0].term.codableBy = req.body.coderId;
          client.search(coderQuery).then(function (resp) {
              if (resp.hits.total > 0) {
                res.json(cleanArticle(resp))
              } else {
                res.json(finished);
              }
          }, function (err) {
              console.trace(err.message);
              res.json(err)
          })
        }
        // Proto-code for updating existing codes, currently not used
        //else if (req.body.update) {
        //   coderQuery.body.query.function_score.query.bool.filter[0].term.codableBy = req.body.coderId;
        //   coderQuery.body.query.function_score.query.bool.filter[2] = coderQuery.body.query.function_score.query.bool.must_not[1];
        //   coderQuery.body.query.function_score.query.bool.must_not.pop();
        //   client.search(coderQuery).then(function (resp) {
        //       if (resp.hits.total > 0) {
        //         res.json(cleanArticle(resp,req.body.update))
        //       } else {
        //         res.json(finished);
        //       }
        //   }, function (err) {
        //       console.trace(err.message);
        //       res.json(err)
        //   })
        // }

        else {
          // If IR docs remain, serve these first
          client.search(coderQuery).then(function (resp) {
              if (resp.hits.total > 0) {
                res.json(cleanArticle(resp))
              } else {
                res.json(finished);
              }
          }, function (err) {
              console.trace(err.message);
              res.json(err)
          })
        }
      }, function (err) {
          console.trace(err.message);
          res.json(err);
      });
  })

// Get the number of coded/remaining articles per coder
router.route('/codercount')
        .put(function(req, res) {
          var countQuery = {"index": index,"type": "doc","body": {"query":
                            {"bool": {"filter":[{"term":{"codableBy": req.body.coderId}},
                                      {"term":{"country":req.body.country}}]
                            } }
                          } }
          var codedQuery = {"index": index,"type": "doc","body": {"query":
                            {"bool": {"filter": [{"term":{"country":req.body.country}},
                                      {"term": {"codes.coderId": req.body.coderId}}
                                      ] } }
                            } }
          var irQuery = {"index": index,"type": "doc","body": {"query":
          {"bool": {"filter": [
            {"nested": {"path": "reliabilityCodes","query": {"term": {"reliabilityCodes.coderId": req.body.coderId}}}}]}}
          }}
          client.count(countQuery).then(function (resp) {
            var coderTotal = resp.count;
            countQuery.body.query.bool.filter[0].term.codableBy = "999";
            client.count(countQuery).then(function (resp) {
              var irTotal = resp.count;
              client.count(codedQuery).then(function (resp) {
                var coded = resp.count;
                client.count(irQuery).then(function (resp) {
                  var irCoded = resp.count;
                  result = {"total": coderTotal+irTotal, "coded": coded+irCoded,
                  "remaining": coderTotal+irTotal-coded-irCoded,
                  "irRemaining": irTotal-irCoded}
                  res.json(result);
                }, function (err) {
                    console.trace(err.message);
                    res.json(err);
                });
              }, function (err) {
                  console.trace(err.message);
                  res.json(err);
              });

            }, function (err) {
                console.trace(err.message);
                res.json(err);
            });
          }, function (err) {
              console.trace(err.message);
              res.json(err);
          });
      })

// Get list of survey JSONs
router.route('/surveys')
  .put(function(req,res){
    client.search({"index": "surveys","type": "doc","body":
                    {"_source" : false,"from" : 0, "size" : 1000,"query" :
                      {"bool": {"filter": [{"term":{"country": req.body.country}}]}}
              },"filterPath": [ "hits.hits._id"]
    }).then(function (resp) {
      res.json(resp)
    }, function (err) {
        console.trace(err.message);
        res.json(err)
    });
  })

// CRUD operations for surveys
router.route('/survey')
// PUT is only used for retrieving an existing survey
.put(function(req, res) {
  client.get({index: 'surveys',type: 'doc',id: req.body.survey
  }).then(function (resp) {
      parsed = JSON.parse(resp._source.json);
      res.json(parsed);
  }, function (err) {
      console.trace(err.message);
      res.json(err)
  })
})
  .post(function(req, res) {
    // Stringifying JSON for easy storage
    req.body.json = JSON.stringify(req.body.json);
    client.index({index: 'surveys',type: 'doc',id: req.body.survey,body:
                  {"country": req.body.country,"json": req.body.json}
    }).then(function (resp) {
        res.json(resp);
    }, function (err) {
        console.trace(err.message);
        res.json(err)
    });
  })
// Obviously, deletes a survey
  .delete(function(req, res) {
    client.delete({index: 'surveys',type: 'doc',id: req.body.survey
  }).then(function (resp) {
        res.json(resp);
    }, function (err) {
        console.trace(err.message);
        res.json(err)
    });
    });

// REGISTER OUR ROUTES -------------------------------
// all of our routes will be prefixed with /api
app.use('/api', router);

// START THE SERVER
// =============================================================================
app.listen(port);
console.log('Magic happens on port ' + port);


// UNUSED CODE
// =============================================================================
// var jsonexport = require('jsonexport');     // For generating csv files
// var JSONStream = require('JSONStream')

// IR documents are no longer served randomly, creates overly complex process
// for serving out documents
// function getRandomIntInclusive(min, max) {
//   min = Math.ceil(min);
//   max = Math.floor(max);
//   return Math.floor(Math.random() * (max - min + 1)) + min; // Max and min inclusive
// }

//var staticint = 2; // Defines the static value against which to check randint
//var maxint = 2; // Defines the maximum range of randint, from 1 to maxint inclusive
// configure app to use bodyParser()
// this will let us get the data from a POST
