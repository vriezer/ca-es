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
function cleanArticle(resp) { // Serve selected data to coders
  var cleaned = resp.hits.hits[0]._source;
  delete cleaned.codableBy;
  delete cleaned.reliabilityCodes;
  delete cleaned.misc;
  cleaned._id = resp.hits.hits[0]._id;
  if (cleaned.computerCodes) {
    cleaned.codes = cleaned.computerCodes
  }
  return cleaned;
}

function selectForCoding(req) { // Select articles for coding
  var query = {"index": index,"type": "doc","body":
                  {"_source" : false,"size" : req.body.qty,"query" :
                    {"function_score" : {"query":
                      {
                        "bool": {
                          "must_not": {"exists": {"field": "codableBy"}},
                          "filter": [{"term":{"country":req.body.country}}]
                        }},
                        "random_score": {},
                        "boost_mode": "sum"
                      } }
                  }, "filterPath": [ "hits.hits._id"]
  };
  if (req.body.minLength) { // Only select articles that have at least x words in them
    query.body.query.function_score.query.bool.filter.push(    {
            "script" : {
                "script" : {
                    "source": "doc[\"text.length\"].value+doc[\"title.length\"].value+doc[\"subtitle.length\"].value+doc[\"teaser.length\"].value+doc[\"preteaser.length\"].value > "+req.body.minLength+"",
                    "lang": "painless"
                 }
            }
        });
  } // If type of coding is not regular (but recoding or validation),
  //only select articles that match specific variables or values.
  if (req.body.codingType != '0' && req.body.varName) {
    if (req.body.varVal) {
      var term = {};
      term[req.body.varName] = req.body.varVal
      query.body.query.function_score.query.bool.filter.push(
        {"term": term}
      );
    } else {
      query.body.query.function_score.query.bool.filter.push(
        {"exists": {"field": req.body.varName}}
      );
    }
  }
  return query;
}

function deleteQuery (country,id) {
  var query = {
         "index": index,
         "type": 'doc',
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
      }
      return query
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

// Get lists of human- and computer-coded variables
router.route('/admin/codervars')
      .get(function(req,res){
        client.indices.getMapping({
          index: index
        }).then(resp => {
            resp = Object.keys(resp[index].mappings.doc.properties.codes.properties)
            .map(function(e) {return 'codes.' + e})
            resp.forEach(function(name,i){
              resp[i] = {"name": name}
            });
            res.json(resp)
          })
          .catch(err => res.json({"error": err.toString()}))
      });
router.route('/admin/computervars')
      .get(function(req,res){
        client.indices.getMapping({
          index: index
        }).then(resp => {
            resp = Object.keys(resp[index].mappings.doc.properties.computerCodes.properties)
            .map(function(e) {return 'computerCodes.' + e})
            resp.forEach(function(name,i){
              resp[i] = {"name": name}
            });
            res.json(resp)
          })
          .catch(err => res.json({"error": err.toString()}))
      });

// Update codings one article at a time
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
            .then(resp => res.json(resp))
            .catch(err => res.json({"error": err.toString()}))
      });


// Putting/deleting articles in/from coder queue
router.route('/admin/codable')

.put(function(req,res){
  if (req.body.delete === true) { // Removing uncoded articles from coder queue
    // Does not work when recoding existing articles
    // Allowing updates for multiple coders in one go
    req.body.coderId.forEach(function(coderId) {
      client.updateByQuery(deleteQuery(req.body.country, coderId))
            .then(resp => {
              client.indices.refresh({
                "index": index
              })
              res.json(resp);
            })
            .catch(err => res.json({"error": err.toString()}))
           });
    // Removing existing codableBy and codes.coderId markings when recoding articles
  } else if (req.body.codingType === '1') {
      var query = {"index": index,"type": "doc", "refresh": true, "body":
      {
        "script": {
          "source": "ctx._source.codes.remove(\"coderId\"); ctx._source.remove(\"codableBy\")",
          "lang": "painless"
        },
        "query": {
          "bool": {
            "must_not": {"exists": {"field": "computerCodes"}},
            "filter": {}
          }
        }
      }
    }
      if (req.body.varVal) {
        var term = {};
        term[req.body.varName] = req.body.varVal
        query.body.query.bool.filter = {"term" : term};
    } else {
      query.body.query.bool.filter = {"exists" : { "field" : req.body.varName }}
    }
    // This step could be skipped by using a selectQuery with qty=10000, and
    // then updating codableBy and codes.coderId through the bulk update
    client.updateByQuery(query)
    .then(resp => {
      req.body.qty = resp.updated; // Getting the total number of articles that needs to be recoded
    })
    .then(qty => {
      //Dividing the total number of articles by the number of coders, rounding up
      qtyCoder = Math.ceil(req.body.qty/req.body.coderId.length)
      var selectQuery = selectForCoding(req);
      var ids = [];
      var bulk = {};
      bulk.body = [];
      bulk.refresh = "wait_for";
      client.search(selectQuery)
      .then(resp => {
            resp.hits.hits.forEach(function(item) {
              ids.push(item._id);
            });
          // Creating the bulk body
          req.body.coderId.forEach(function(coder, i){
            var idslice = ids.slice(qtyCoder*i,qtyCoder*i+qtyCoder)
            idslice.forEach(function(id){
              bulk.body.push({update: { _index: index, _type: 'doc', _id: id } });
              bulk.body.push({ doc: { codableBy: coder}});
            })
          })
          return bulk
        })
      .then(bulk => client.bulk(bulk))
      .then(resp => res.json(resp))
      .catch(err => res.json({"error": err.toString()}))
    })
    .catch(err => res.json({"error": err.toString()}))
} else {
  req.body.qty = Math.ceil(req.body.qty*req.body.coderId.length);
  qtyCoder = Math.ceil(req.body.qty/req.body.coderId.length)
  var selectQuery = selectForCoding(req);
  var ids = [];
  var bulk = {};
  bulk.body = [];
  bulk.refresh = "wait_for";
  client.search(selectQuery)
  .then(resp => {
        resp.hits.hits.forEach(function(item) {
          ids.push(item._id);
        });
      req.body.coderId.forEach(function(coder, i){
        var idslice = ids.slice(qtyCoder*i,qtyCoder*i+qtyCoder)
        idslice.forEach(function(id){
          bulk.body.push({update: { _index: index, _type: 'doc', _id: id } });
          bulk.body.push({ doc: { codableBy: coder}});
        })
      })
      return bulk
    })
  .then(bulk => client.bulk(bulk))
  .then(resp => res.json(resp))
  .catch(err => res.json({"error": err.toString()}))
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
    )
    .then(resp => res.json(resp))
    .catch(err => res.json({"error": err.toString()}))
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
            if (resp.hits.total > 0) {
              res.json(cleanArticle(resp))
            } else {
              res.json(finished);
            }
        })
      .catch(err => res.json({"error": err.toString()}))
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
          var coderTotal = 0;
          var irTotal = 0;
          var coded = 0;
          var irCoded = 0;
          client.count(countQuery)
          .then(resp => {
            coderTotal = resp.count;
            countQuery.body.query.bool.filter[0].term.codableBy = "999";
          })
          .then(resp => client.count(countQuery))
          .then(resp =>  {irTotal = resp.count;})
          .then(resp => client.count(codedQuery))
          .then(resp =>  {coded = resp.count;})
          .then(resp => client.count(irQuery))
          .then(resp => {
                  irCoded = resp.count;
                  var result = {"total": coderTotal+irTotal, "coded": coded+irCoded,
                  "remaining": coderTotal+irTotal-coded-irCoded,
                  "irRemaining": irTotal-irCoded}
                  res.json(result);
          })
          .catch(err => res.json({"error": err.toString()}))
      })

// Get list of survey JSONs
router.route('/surveys')
  .put(function(req,res){
    client.search({"index": "surveys","type": "doc","body":
                    {"_source" : false,"from" : 0, "size" : 1000,"query" :
                      {"bool": {"filter": [{"term":{"country": req.body.country}}]}}
              },"filterPath": [ "hits.hits._id"]
    })
    .then(resp =>  res.json(resp))
    .catch(err => res.json({"error": err.toString()}))
  })

// CRUD operations for surveys
router.route('/survey')
// PUT is only used for retrieving an existing survey
.put(function(req, res) {
  client.get({index: 'surveys',type: 'doc',id: req.body.survey})
  .then(resp => {
      parsed = JSON.parse(resp._source.json);
      res.json(parsed);
  })
  .catch(err => res.json({"error": err.toString()}))
})

.post(function(req, res) {
    // Stringifying JSON for easy storage
    req.body.json = JSON.stringify(req.body.json);
    client.index({index: 'surveys',type: 'doc',id: req.body.survey,body:
                  {"country": req.body.country,"json": req.body.json}
    })
    .then(resp => res.json(resp))
    .catch(err => res.json({"error": err.toString()}))
  })

// Obviously, deletes a survey
.delete(function(req, res) {
    client.delete({index: 'surveys',type: 'doc',id: req.body.survey
  })
  .then(resp => res.json(resp))
  .catch(err => res.json({"error": err.toString()}))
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
