/// Requirements ///
/*
jquery
surveyjs.jquery
colorpicker.js
texthighlighter.js
bootstrap.js
jquery-confirm.js
knockout.js
surveyeditor.js
js.cookie
*/
(function(){
cause = {}
cause.vars = {}
cause.vars.params = {}

// Set base url for application
cause.vars.url = 'http://localhost:4000/api';

// Function to parse query strings into json object

function QueryStringToJSON() {
  var pairs = location.search.slice(1).split('&');
  var result = {};
  pairs.forEach(function(pair) {
      pair = pair.split('=');
      result[pair[0]] = decodeURIComponent(pair[1] || '');
  });
  return result;
}
  // Add query string object to parameters
  var query = QueryStringToJSON();
  // Setting parameters specific to coder interface (surveyjs.html)
  if (query.length) {
    query.length = Number(query.length);
  }
  query.ids=[42]; // Creating empty array for buffer of coded ids
  cause.vars.params.coderId = query.coderId;
  cause.vars.query = query;
  cause.ajax = function(type, path, query) { return $.ajax({
                    type: type,
                    url: cause.vars.url+"/"+path,
                    contentType: "application/json",
                    data: JSON.stringify(query)
                })
              }
})();
