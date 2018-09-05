cause.editor = function(){
  var ajax = cause.ajax;
  var params = cause.vars.params
  var url = cause.vars.url
  var query = cause.vars.query
  var survey = {}
   function initEditor() {
   var editorOptions = {
    // show the embeded survey tab. It is hidden by default
    showEmbededSurveyTab : false,
    // hide the test survey tab. It is shown by default
    showTestSurveyTab : true,
    // hide the JSON text editor tab. It is shown by default
    showJSONEditorTab : true,
    // show the "Options" button menu. It is hidden by default
    showOptions: true
   };
   // pass the editorOptions into the constructor. It is an optional parameter.

   //add a property to the base question class and as result to all questions
   Survey.JsonObject.metaData.addProperty("checkbox", {
           name: "marking:itemvalues"});

   survey = new SurveyEditor.SurveyEditor("surveyEditorContainer", editorOptions);
   //Add all countries question into toolbox
   survey.toolbox.addItem({
       name: "textMarking",
       isCopied: false,
       iconName: "icon-checkbox",
       title: "Text marking",
       json: {
         "type": "checkbox",
         "name": "question1",
         "title": "Did you mark all required variables in the text?",
         "isRequired": true,
         "choices": [
         "Yes"
         ],
         "marking": [
         {
          "type": "itemvalue",
          "value": "#D9534F",
          "text": "red"
         },
         {
          "type": "itemvalue",
          "value": "#5CB85C",
          "text": "green"
         },
         {
          "type": "itemvalue",
          "value": "#5BC0DE",
          "text": "blue"
         }
        ]
       }
       });
       // Set fixed question name for word marking
       survey.onQuestionAdded.add(function (sender, options) {
           var q = options.question;
           if (q.marking) {
             q.name = "mark";
           }
       });
   //    Hide name on html questions
       survey.onCanShowProperty.add(function(sender, options){
        if(options.obj.marking) {
           options.canShow = options.property.name != "name";
          }
        });
      setSurveyList();
   }

   function setSurveyList(id) {
     $('#countrySelect').empty();
     $('#sv_title').empty();
     $("#sv_delete").confirm({
          confirm: function(button) {
            if ($("#countrySelect").find('option:selected').val()) {
              var id = $("#countrySelect").find('option:selected').val()
              query.survey = id;
              ajax("DELETE","survey",query)
                .done((res) => {
                    if (res.result === "deleted") {
                          alert("Survey deleted sucessfully")
                          setSurveyList();
                    } else {
                      alert("Survey with title "+id+" could not be deleted");
                    }
                  })
                .fail((res) => alert("Server error: Survey was not deleted successfully"))
            } else {
              alert("No surveys to delete, create one first!");
            }
          },
          cancel: function(button) {
          },
          confirmButton: "Yes",
          cancelButton: "No",
          post: false,
          confirmButtonClass: "btn-danger",
          cancelButtonClass: "btn-success",
          dialogClass: "modal-dialog modal-lg",
          text: "Are you sure you want to delete the current survey?",
          title: "Confirmation required", // Bootstrap classes for large modal
      });
      $("#countrySelect").on("change", function () {
        var id = $(this).find('option:selected').val()
        query.survey=id;
        $('#sv_title').val(id);

        ajax("PUT","survey",query)
          .done((res) => {
              if (res.pages) {
                survey.text = JSON.stringify(res);
              } else {
                alert("Server error: Survey could not be loaded");
              }
          })
          .fail(() => alert("Server error: Survey could not be loaded"))
      });
     //Setting this callback will make visible the "Save" button
     survey.saveSurveyFunc = function() {
         var id = $('#sv_title').val()
         query.survey = id;
         query.json = JSON.parse(survey.text);
         console.log(id);
         ajax("POST","survey",query)
           .done((res) => {
             if (res.result) {
               alert("Survey "+res.result+" sucessfully");
               setSurveyList(id);
             } else {
               alert("Survey not saved successfully");
             }
           })
           .fail(() => alert("Survey not saved successfully"))
     }
     ajax("PUT","surveys",query)
       .done((res) => {
           if (res.hits) {
             $.each(res.hits.hits, function(i, option) {
                     $('#countrySelect').append($('<option/>').attr("value", option._id).text(option._id));
                 })
           }
           if (id) {
             $('#countrySelect option[value="'+id+'"]').attr('selected', true)
           }
           $("#countrySelect").change();
       })
       .fail(() => alert("Server error: Surveys could not be retreived from server"))
   };
   return {
     init: initEditor
   }
}();
