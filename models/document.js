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
