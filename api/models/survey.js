/*
This is the main schema used for storing and retrieving documents from MongoDB
This schema should, to the extent possible, be used by data from all participating
countries. Missing fields are not a problem, but if additional fields need to be
added, this should also be represented in the schema.
*/
var mongoose   = require('mongoose');
var Schema     = mongoose.Schema;

var SurveySchema   = new Schema({
      country: String,
      title: String,
      active: Number,
      update: Number,
      json: Object
});

module.exports = SurveySchema;
