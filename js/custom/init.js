cause.basefns = function(){
  var ajax = cause.ajax;
  var query = cause.vars.query;
  var url = cause.vars.url;
  var json = {};
  // Set default bootstrap theme
  var defaultTheme = 'superhero'
  // Setting bootstrap themes
  var themes = {
     "cerulean": "//bootswatch.com/3/cerulean/bootstrap.min.css",
     "cosmo": "//bootswatch.com/3/cosmo/bootstrap.min.css",
     "cyborg": "//bootswatch.com/3/cyborg/bootstrap.min.css",
     "darkly": "//bootswatch.com/3/darkly/bootstrap.min.css",
     "flatly": "//bootswatch.com/3/flatly/bootstrap.min.css",
     "journal": "//bootswatch.com/3/journal/bootstrap.min.css",
     "lumen": "//bootswatch.com/3/lumen/bootstrap.min.css",
     "paper": "//bootswatch.com/3/paper/bootstrap.min.css",
     "readable": "//bootswatch.com/3/readable/bootstrap.min.css",
     "sandstone": "//bootswatch.com/3/sandstone/bootstrap.min.css",
     "simplex": "//bootswatch.com/3/simplex/bootstrap.min.css",
     "slate": "//bootswatch.com/3/slate/bootstrap.min.css",
     "solar": "//bootswatch.com/3/solar/bootstrap.min.css",
     "spacelab": "//bootswatch.com/3/spacelab/bootstrap.min.css",
     "superhero": "//bootswatch.com/3/superhero/bootstrap.min.css",
     "united": "//bootswatch.com/3/united/bootstrap.min.css",
     "yeti": "//bootswatch.com/3/yeti/bootstrap.min.css"
  }

  // Set theme based on cookie value, if exists, otherwise set default theme
  if(Cookies.get('themeName') != null) {
    var themeName = Cookies.get('themeName');

  } else {
    var themeName = defaultTheme

  }

  // Jquery function to add theme links, and set/update cookie when changing theme
  $(function() {
     var themesheet = $('<link href="' + themes[themeName] + '" rel="stylesheet" />');
     themesheet.appendTo('head');
     $('.theme-link').click(function() {
        var themeurl = themes[$(this).attr('data-theme')];
        themesheet.attr('href', themeurl);
        Cookies.set('themeName', $(this).attr('data-theme'));
     });
  });
      // Function for survey init
      // When type is coding, param is doc
      // When type is queue, param is coders
      function surveyInit(params,submit) {
        /*Setting up the surveyJS instance*/
        Survey.defaultBootstrapMaterialCss.navigationButton = "btn btn-success";
        Survey.Survey.cssType = "bootstrapmaterial";
        // Required code for initializing custom text marking question
        Survey.JsonObject.metaData.addProperty("checkbox", {
                name: "marking:itemvalues"});
        var survey = new Survey.Model(json);
        survey.onComplete.add(function(survey, options) {
          submit();
      });
        $("#surveyContainer").Survey({
            model:survey
        });
        // Load any existing codings into current survey, so these existing codes are
        // visible to the coder
        if (params.codes) {
          survey.data = params.codes;
        }
        return survey
      }
      function pageInit(type) {
        ajax("PUT","survey",query)
          .done((res) => {
              if (res.pages) {
                json = res;
                // Checking if in coding or coderinfo mode
                cause[type].setPage(json);
              } else {
                alert("Survey not found!");
              }
          })
          .fail(() => alert("Server error: Survey could not be loaded"));
      }

  return {
    surveyInit: surveyInit,
    init: pageInit
  }
}();
