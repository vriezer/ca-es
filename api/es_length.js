GET /maml/_search
{
  "query": {
      "bool" : {
          "filter" : {
              "script" : {
                  "script" : {
                      "source": """
                        long text = 0;
                        long title = 0;
                        long teaser = 0;
                        long preteaser = 0;
                        long subtitle = 0;
                        if (doc[\"text.length\"].size() > 0) {
                          text = doc[\"text.length\"].value;
                        }
                        if (doc[\"title.length\"].size() > 0) {
                          title = doc[\"title.length\"].value;
                        }
                        if (doc[\"subtitle.length\"].size() > 0) {
                          subtitle = doc[\"subtitle.length\"].value;
                        }
                        if (doc[\"teaser.length\"].size() > 0) {
                          teaser = doc[\"teaser.length\"].value;
                        }
                        if (doc[\"preteaser.length\"].size() > 0) {
                          preteaser = doc[\"preteaser.length\"].value;
                        }
                        return text+title+subtitle+teaser+preteaser <= 30;
                      """,
                      "lang": "painless"
                   }
              }
          }
      }
  }
}
