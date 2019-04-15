const client = require('../../controllers/db');
const params = require('../../controllers/params')
var index = params.index;
// Nested function to allow reuse for both computerCodes and regular codes
module.exports = type => {
  return (req, res) => {
    client.indices.getMapping({
      index: index
    })
    .then(resp => {
      resp = Object.keys(resp[index].mappings._doc.properties[type].properties)
      .map(function(e) {return type+'.' + e})
      resp.forEach(function(name,i){
        resp[i] = {"name": name}
      });
      res.json(resp)
    })
    .catch(err => res.json({"error": err.toString()}))
  }
}
