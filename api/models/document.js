/*
This is the main schema used for storing and retrieving documents from MongoDB
This schema should, to the extent possible, be used by data from all participating
countries. Missing fields are not a problem, but if additional fields need to be
added, this should also be represented in the schema.
*/

var mongoose     = require('mongoose');
var Schema       = mongoose.Schema;

var DocumentSchema   = new Schema({
      articletype: String,
      byline: String,
      coded: Number,
      contentid: String,
      dataset: Number,
      dayofweek: String,
      docdate: String,
      edition: String,
      headline: String,
      internalid: String,
      intro: String,
      issue: String,
      localdate: String,
      page: String,
      pdfurl: String,
      physpart: String,
      placement: String,
      preintro: String,
      refarea: String,
      srcid: String,
      srcname: String,
      story: String,
      subheadline: String,
      txtid: String,
      uuid: String,
      xupper: String,
      codes: Array,
      computercodes: Array,

}, {collection: 'subset'});

module.exports = mongoose.model('Document', DocumentSchema);
