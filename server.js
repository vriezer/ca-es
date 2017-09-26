// server.js

// BASE SETUP
// =============================================================================

// call the packages we need
var express    = require('express');        // call express
var app        = express();                 // define our app using express
var bodyParser = require('body-parser');
var cors       = require('cors')

var staticint = 2;
var maxint = 2;
var dataset = 1;
// configure app to use bodyParser()
// this will let us get the data from a POST
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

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


var port = process.env.PORT || 3000;        // set our port

var mongoose   = require('mongoose');
mongoose.connect('mongodb://localhost:27017/documents', {useMongoClient: true});

var Document  = require('./models/document');
// ROUTES FOR OUR API
// =============================================================================
var router = express.Router();              // get an instance of the express Router

router.use(function(req, res, next) {
    // do logging
    console.log('Something is happening.');
    next(); // make sure we go to the next routes and don't stop here
});

// test route to make sure everything is working (accessed at GET http://localhost:8080/api)
router.get('/', function(req, res) {
    res.json({ message: 'hooray! welcome to our api!' });
});

// more routes for our API will happen here

// on routes that end in /bears
// ----------------------------------------------------
// router.route('/docs')
//
// 	// create a bear (accessed at POST http://localhost:8080/bears)
// 	.post(function(req, res) {
//
// 		var document = new Document();		// create a new instance of the Bear model
// 		document.srcname = req.body.srcname;  // set the bears name (comes from the request)
//
// 		document.save(function(err) {
// 			if (err)
// 				res.send(err);
//
// 			res.json({ message: 'Bear created!' });
// 		});
//
//
// 	})
//
// 	// get all the bears (accessed at GET http://localhost:8080/api/bears)
// 	.get(function(req, res) {
// 		Document.find(function(err, docs) {
// 			if (err)
// 				res.send(err);
//
// 			res.json(docs);
// 		});
// });
//
// // on routes that end in /bears/:bear_id
// // ----------------------------------------------------
router.route('/docs/:doc_id')
//
    // get the bear with that id (accessed at GET http://localhost:8080/api/bears/:bear_id)
    .get(function(req, res) {
        Document.findById(req.params.doc_id, function(err, doc) {
            if (err)
                res.send(err);
            res.json(doc);
        });
    })
    // update the bear with this id (accessed at PUT http://localhost:8080/api/bears/:bear_id)
    .put(function(req, res) {

        // use our bear model to find the bear we want
        Document.findById(req.params.doc_id, function(err, doc) {

            if (err) {
                res.json({ message: 'Query error, please inform the administrator at erik.devries@uis.no', error: 1 });
            } else if (req.body && doc) { // only update if value is present
              doc.codes.push(req.body);  // update the bears info
              doc.coded = 2;
              doc.save(function(err) {
                  if (err)
                      res.json({ message: 'Document not successfully saved, please inform the administrator at erik.devries@uis.no', success: 2 });

                  res.json({ message: 'Document updated!', error: 0 });
              });
            } else {
              res.json({ message: 'Document doesn\'t exist or request body empty, please inform the administrator at erik.devries@uis.no', error: 3 });
            }
        });
    });

    // on routes that end in /bears/:bear_id
    // ----------------------------------------------------
function getRandomIntInclusive(min, max) {
  min = Math.ceil(min);
  max = Math.floor(max);
  return Math.floor(Math.random() * (max - min + 1)) + min; //The maximum is inclusive and the minimum is inclusive
}

    router.route('/docs/coder/:coder_id')

        // get the bear with that id (accessed at GET http://localhost:8080/api/bears/:bear_id)
        .get(function(req, res) {
          var randint = getRandomIntInclusive(1,maxint);
          if(randint == staticint) {
            Document.findOne(
              {
                $and: [
                       { 'dataset' : dataset },
                       { 'reliability' : 1 },
                       { "codes.CoderID": { $ne : req.params.coder_id }}
                     ]
              }, function(err, doc) {
                if (err) {
                    res.send(err);
                } else if (doc) {
                    res.json(doc);
                    doc.coded = 1;
                    doc.save();

                } else {
                  Document.findOne(
                    {
                     $and: [
                            { 'dataset' : dataset },
                            { 'coded' : 0 },
                            { 'reliability': { $ne: 1 } }
                          ]
                    }, function(err, doc) {
                      if (err) {
                          res.send(err);
                      } else if (doc) {
                          res.json(doc);
                          doc.coded = 1;
                          doc.save();

                      } else {
                          res.json({ headline: 'No more articles to code' });
                      }
                  })
                }
            });
          } else {
            Document.findOne(
              {
               $and: [
                      { 'dataset' : dataset },
                      { 'coded' : 0 },
                      { 'reliability': { $ne: 1 } }
                    ]
              }, function(err, doc) {
                if (err) {
                    res.send(err);
                } else if (doc) {
                    res.json(doc);
                    doc.coded = 1;
                    doc.save();

                } else {
                  Document.findOne(
                    {
                      $and: [
                             { 'dataset' : dataset },
                             { 'reliability' : 1 },
                             { "codes.CoderID": { $ne : req.params.coder_id }}
                           ]
                    }, function(err, doc) {
                      if (err) {
                          res.send(err);
                      } else if (doc) {
                          res.json(doc);
                          doc.coded = 1;
                          doc.save();

                      } else {
                          res.json({ headline: 'No more articles to code' });
                      }
                  })
                }
            });

          }
        })

// REGISTER OUR ROUTES -------------------------------
// all of our routes will be prefixed with /api
app.use('/api', router);

// START THE SERVER
// =============================================================================
app.listen(port);
console.log('Magic happens on port ' + port);
