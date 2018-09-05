cause.info = function(){
  var survey = {};
  var coders = {};
  var json = null;
  var ajax = cause.ajax;
  var params = cause.vars.params
  var url = cause.vars.url
  var query = cause.vars.query
  function sleep(time) {
    return new Promise((resolve) => setTimeout(resolve, time));
  }
  function setInfo(sv) {
    $('#coderinfo').empty();
    if (sv) {
      json = sv;
    }
    ajax("PUT","coders",query)
      .done((res) => { if (res.aggregations) {
          coders = res.aggregations.coders.buckets.map(function (obj) {
            return obj.key;
          });
          coders.sort();
          json.pages[0].elements[0].choices=coders
        }
      })
      .fail(() => alert("Server error: List of coders could not be retrieved"))
    .then(() => {
      $.each(coders, function(i, option) {
        query.coderId = option;
        if (option != "999") {
          ajax("PUT","codercount", query)
            .done((count) => {
              var coderstats = '<p>Coder '+option+':<br>'+count.coded+'/'+count.total+' documents coded. '+count.remaining+' ('+count.irRemaining+') remaining.</p>';
              $("#coderinfo").append(coderstats);
            })
            .fail(() => alert("Server error: Could not determine the number of remaining articles to code "))
        } else {
          ajax("PUT","codercount", query)
            .done((count) => {
              var coderstats = '<p>Coder '+option+':<br>'+count.total/2+' documents assigned as intercoder reliability documents</p>';
              $("#coderinfo").append(coderstats);
            })
            .fail(() => alert("Server error: Could not determine the number of remaining articles to code "))
        }
      })
      survey = cause.basefns.surveyInit(params, submit);
    })
    .then(() => {
      $('#container').animate({ // Eye-candy
        opacity: 1
      }, 100);
    })
  }

  function submit() {
    var data = {};
    data.codes = survey.data;
    if (data.codes["coderId-Comment"]) {
      data.codes.coderId[data.codes.coderId.length-1] = data.codes["coderId-Comment"];
    }
    data.codes.country = query.country;
    if (data.codes.varNameComp) {
      data.codes.varName = data.codes.varNameComp;
    }
    if (data.codes.minLengthComp) {
      data.codes.minLength = data.codes.minLengthComp
    }
    ajax("PUT","admin/codable", data.codes)
      .done((res) => {
        if (res.timed_out === false || res.errors === false) {
          sleep(1100).then(() => {
              setInfo();
          });
        } else {
          alert(JSON.stringify(res));
        }
      })
      .fail(() => alert("Server error: Coder queue(s) could not be updated"))
    $('#container').animate({opacity: 0}, 100);
  }
return {
  setPage: setInfo
}
}();
