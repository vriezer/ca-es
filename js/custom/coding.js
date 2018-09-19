cause.coding = function(){
  var count = {};
  var marks = false;
  var survey = {};
  var coders = {}
  var ajax = cause.ajax;
  var params = cause.vars.params
  var url = cause.vars.url
  var query = cause.vars.query
  var colors = false;
  var sentence = false;
  var dep_rel = false;
// Function to populate html with article content and update coded ids list and count
function articleInit(doc) {
  if (query.actorSentiment && doc.computerCodes) {
    // Sampling a random actor, then a random sentence from that actor
    var randomactor = Math.floor(Math.random() * doc.computerCodes.actorDetail.length);
    var sentences = doc.computerCodes.actorDetail[randomactor].text;
    var randomsentence = Math.floor(Math.random() * sentences.length);
    doc.text = sentences[randomsentence]
    sentence = doc.text;
    dep_rel = doc.computerCodes.actorDetail[randomactor].dep_rel[randomsentence]
    doc.title = ""
    doc.subtitle = ""
    doc.teaser = ""
    doc.preteaser = ""
    doc.text = doc.text.replace(new RegExp("(.*?)HLTRUD(.*?)(\\s|$)", 'g'),
      '$1 <span class="btn-warning"> $2 </span>');
  }
  $('#txt-count').empty(); // Clearing all elements
  $('#txt-meta').empty();
  $('#txt-title').empty();
  $('#txt-subtitle').empty();
  $('#txt-intro').empty();
  $('#txt-body').empty();
  // Setting remaining articles to code
  // If the number of remaining articles has not been retrieved yet, do so
  // Only retrieve # remaining articles from the server once
  if (!count.coded) {
    ajax("PUT","codercount", query)
      .done((res) => {count = res
        $('#txt-count').text(count.coded+'/'+count.total+' documents coded. '+count.remaining+' remaining');
        count.coded += 1; // Adding one coded article per refresh
        count.remaining -= 1; // Removing one remaining article per refresh
      })
      .fail(() => alert("Server error: Could not determine the number of remaining articles to code "))
  } else {
    $('#txt-count').text(count.coded+'/'+count.total+' documents coded. '+count.remaining+' remaining');
    count.coded += 1; // Adding one coded article per refresh
    count.remaining -= 1; // Removing one remaining article per refresh
  }
  $('#txt-meta').text('ID: '+doc._id+'   Publication date: '+new Date(doc.publication_date).toLocaleDateString());
  var introlength = 0;
  if (doc.title) {
    introlength += doc.title.split(' ').length;
    $('#txt-title').text(doc.title);
  }
  if (doc.subtitle) {
    introlength += doc.subtitle.split(' ').length;
    $('#txt-subtitle').text(doc.subtitle);
  }
  if (doc.preteaser) {
    introlength += doc.preteaser.split(' ').length;
    $('#txt-intro').append(doc.preteaser);
  }
  if (doc.teaser) {
    introlength += doc.teaser.split(' ').length;
    $('#txt-intro').append(" "+doc.teaser);
  }
  if (doc.text) {
    var length = introlength+doc.text.split(' ').length;
  } else {
    var length = introlength;
  }
  // Cut off articles at maximum number of words
  if (length > query.length) {
    if (introlength < query.length) {
      var bodyLength = query.length - introlength;
      var regex = "^(([\\s\\S]*?\\ ){0," + bodyLength + "}[\\s\\S]*?[.!?])\\s+?" //Note the double backslash
      //var regex = "^(([\\s\\S]*?\\ ){" + bodyLength + "}[^.]*).*";
      var reg = new RegExp(regex, "gm");
      $('#txt-body').html(reg.exec(doc.text+" . ")[1]);
    }
  } else {
    $('#txt-body').html(doc.text);
  }
      /*Adding whitspaces at the start of every element because of highlighting quirks*/
  $("#txtwrap").html($("#txtwrap").html().replace(/>/gi, '> '));
}

function markInit(marks) {
  /*Setting up ColorPicker and TextHighlighter elements
  To highlight words at start of element, or after <br>
  begin selecting a little bit more to the left, so that the cursor is regular
  instead of text-select*/
      var hltr = new TextHighlighter(document.getElementById('txtwrap'));
      if (!colors) {
        $( ".color-picker" ).empty();
        colors = new ColorPicker(document.querySelector('.color-picker'),marks);
        colors.onColorChange(function (color) {
            hltr.setColor(color);
        });
      }



      /*Preventing triple-click selection of paragraphs in article text
      (because it messes up the text marking)*/
        var txtwrap = document.getElementById('txtwrap');
        txtwrap.addEventListener('mousedown', function(e){
            if (e.detail > 2){
                e.preventDefault();
            }
        });
      /* Remove existing highlights on single-click
      After removal normalize all highlightable elements to remove empty text nodes*/
        $("#txtwrap").on("click", ".highlighted", function() {
          $(this).contents().unwrap();
          document.getElementById("txt-title").normalize()
          document.getElementById("txt-subtitle").normalize()
          document.getElementById("txt-intro").normalize()
          document.getElementById("txt-body").normalize()
        });
}

// Setting up the page
function setCoding() {
  ajax("PUT","coders",query)
    .done((res) => { if (res.aggregations) {
        coders = res.aggregations.coders.buckets.map(function (obj) {
          return obj.key;
        });
        coders.sort();
      }
    })
    .fail(() => alert("Server error: List of coders could not be retrieved"))
  .then(() => {
    if (!query.country || !query.coderId|| !query.survey || !query.length) {
      alert("Url parameters missing, coder interface will not work!")
    } else if (!coders.includes(query.coderId)) {
      alert("Error: Coder id not found, please provide an existing coder id");
    } else {
      // Getting the number of articles remaining to be coded
      // This is only done once, and at each setPage() the remaining number of articles
      // is decreased by 1 (see above)
      ajax("PUT","coding",query)
        .done((res) => {
          // Keeping a cache of already coded article ids to allow ES some time to update
          // index and not keep serving the same article over and over again
          query.ids.push(res._id);
          // Saving article id for later use (on submit)
          params._id = res._id;
          if (res.codes) {
            params.codes = res.codes;
          }
          // Maximum length of id list is 10
          if (query.ids.length > 9) {
            query.ids.shift();
          }
          // Setting article elements
          articleInit(res);
        })
        .fail(() => alert("Server error: Article could not be loaded"))
      .then(() => {
        survey = cause.basefns.surveyInit(params, submit);
        if (survey.getQuestionByName("mark") != null) {
          marks = survey.getQuestionByName("mark").marking
          markInit(marks);
        }
      })
      .then(() => {
        $('#container').animate({ // Eye-candy
          opacity: 1
        }, 100);
        params.start = (new Date()).getTime(); /* Getting start time of coding process*/
      })

    }
  })
}

function submit() {
  var end = new Date();
  var data = {};
  data.codes = survey.data;
  data.id = params._id;
  data.codes.coderId = params.coderId;
  data.codes.timeSpent = (end.getTime() - params.start)/ 1000 | 0;
  data.codes.timeCoded = end.toISOString();
  if (marks) {
    delete data.codes.mark
    marks.forEach(function (item) {
      var marks = $('.'+item.value.slice(1)).map(function(){
        return $(this).text();
        }).get().join('|');
      if (marks.length != 0) {
        data.codes['marking_'+item.text] = marks;
      }
    });
  }
  if (sentence) {
    data.codes.sentence = sentence
    data.codes.dep_rel = dep_rel
  }
  ajax("PUT","update",data)
    .done((res) => {
        if (res.result === "updated") {
          setCoding();
        } else {
          alert("Server error: Document could not be updated");
        }
    })
    .fail(() => alert("Server error: Document could not be updated"))
  $('#container').animate({opacity: 0}, 100);
}

return {
  setPage: setCoding
}
}();
