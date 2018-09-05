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


var query = {"index": "maml","type": "doc", "refresh": true, "scroll_size": 10, "body":
{
  "script" : "ctx._source.updQuery += 1",
  "query": {
    "match_all": {}
  }
}
}
// if (req.body.varVal) {
//   var term = {};
//   term[req.body.varName] = req.body.varVal
//   query.body.query.bool.filter = {"term" : term};
// } else {
// query.body.query.bool.filter = {"exists" : { "field" : req.body.varName }}
// }
// This step could be skipped by using a selectQuery with qty=10000, and
// then updating codableBy and codes.coderId through the bulk update
client.updateByQuery(query)
.then(resp => {
// req.body.qty = resp.updated; // Getting the total number of articles that needs to be recoded
console.log(resp)
})
// .then(qty => {
// //Dividing the total number of articles by the number of coders, rounding up
// qtyCoder = Math.ceil(req.body.qty/req.body.coderId.length)
// var selectQuery = selectForCoding(req);
// var ids = [];
// var bulk = {};
// bulk.body = [];
// bulk.refresh = "wait_for";
// client.search(selectQuery)
// .then(resp => {
//       resp.hits.hits.forEach(function(item) {
//         ids.push(item._id);
//       });
//     // Creating the bulk body
//     req.body.coderId.forEach(function(coder, i){
//       var idslice = ids.slice(qtyCoder*i,qtyCoder*i+qtyCoder)
//       idslice.forEach(function(id){
//         bulk.body.push({update: { _index: index, _type: 'doc', _id: id } });
//         bulk.body.push({ doc: { codableBy: coder}});
//       })
//     })
//     return bulk
//   })
// .then(bulk => client.bulk(bulk))
// .then(resp => res.json(resp))
// .catch(err => res.json({"error": err.toString()}))
// })
// .catch(err => res.json({"error": err.toString()}))
