// server.js

// BASE SETUP
// =============================================================================

// call the packages we need
var express    = require('express');        // call express
var app        = express();                 // define our app using express
var bodyParser = require('body-parser');
var cors       = require('cors')
var routes     = require('./routes')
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

// Checking if indices for documents and surveys exist, and create them if not
const params = require('./controllers/params');
const client = require('./controllers/db');
var docs = false;
var surveys = false;
client.indices.exists({"index":"hihao"})
.then(resp => docs= resp)
.then(() => client.indices.exists({"index":"surveys"}))
.then(resp => surveys= resp)
.then(() => {
  console.log(docs)
  console.log(surveys)
})


// REGISTER OUR ROUTES -------------------------------
// all of our routes will be prefixed with /api
app.use('/api', routes);

// START THE SERVER
// =============================================================================
app.listen(port);
console.log('Magic happens on port ' + port);
