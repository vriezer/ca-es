cause.coderinfoSurvey = (url) => {
var survey = {
  "pages": [
  {
   "name": "page1",
   "elements": [
    {
     "type": "checkbox",
     "name": "coderId",
     "title": "Coder ID:",
     "isRequired": true,
     "hasOther": true,
     "colCount": 4
    },
    {
     "type": "boolean",
     "name": "delete",
     "title": "Delete all remaining uncoded articles from this/these coder's queue(s)",
     "defaultValue": "false",
     "isRequired": true
    },
    {
     "type": "radiogroup",
     "name": "codingType",
     "visibleIf": "{delete} != 'true'",
     "title": "Select the type of coding you want to assign",
     "isRequired": true,
     "choices": [
      {
       "value": "0",
       "text": "Regular coding"
      },
      {
       "value": "1",
       "text": "Recode existing human coding"
      },
      {
       "value": "2",
       "text": "Validate computer coding"
      }
     ],
     "colCount": 3
    },
    {
     "type": "text",
     "name": "qty",
     "visibleIf": "{delete} != 'true' and {codingType} != '1'",
     "title": "Number of articles to add for coding:",
     "isRequired": true,
     "inputType": "number"
    },
    {
     "type": "text",
     "name": "minLength",
     "visible": false,
     "visibleIf": "{delete} != 'true' and {codingType} = '0'",
     "title": "Define minimum length of articles in words (including title and intro):",
     "inputType": "number"
    },
    {
     "type": "dropdown",
     "name": "varName",
     "visible": false,
     "visibleIf": "{delete} != 'true' and {codingType} = '1'",
     "title": "Select the variable that should be recoded",
     "isRequired": true,
     "choicesByUrl": {
      "url": url+"/admin/codervars",
      "valueName": "name"
     }
    },
    {
     "type": "dropdown",
     "name": "varNameComp",
     "visible": false,
     "visibleIf": "{delete} != 'true' and {codingType} = '2'",
     "title": "Select the variable that should be validated",
     "isRequired": true,
     "choicesByUrl": {
      "url": url+"/admin/computervars",
      "valueName": "name"
     }
    },
    {
     "type": "text",
     "name": "varVal",
     "visible": false,
     "visibleIf": "{delete} != 'true' and ({codingType} = '1' or {codingType} = '2')",
     "title": "Define the variable value that should be recoded (optional)"
    },
    {
     "type": "text",
     "name": "minLengthComp",
     "visible": false,
     "visibleIf": "{delete} != 'true' and {codingType} = '2'",
     "title": "Define minimum length of articles in words (including title and intro):",
     "inputType": "number"
    }
   ]
  }
  ],
  "showCompletedPage": false
  }
}
