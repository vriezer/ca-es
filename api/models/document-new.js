/*
This is the main schema used for storing and retrieving documents from MongoDB
This schema should,to the extent possible,be used by data from all participating
countries. Missing fields are not a problem,but if additional fields need to be
added,this should also be represented in the schema.
*/
var mongoose   = require('mongoose');
var Schema     = mongoose.Schema;

var DocumentSchema   = new Schema({
      articletype: String,
      byline: String,
      contentid: String,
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
      xupper: String,
      codes: Array,
      computercodes: Array,
      codableBy: String,

});

// Remapping of old MongoDB collection to new (unified) structure

db.collection.aggregate([
 {
  "$project": {
   "doctype": "$srcname",
   "publication_date": "$docdate",
   "text": "$story",
   "category": "$placement",
   "teaser": "$intro",
   "preteaser": "$preintro",
   "title": "$headline",
   "subtitle": "$subheadline",
   "codableBy": "$codableBy",
   "codes": "$codes",
   "byline": "$byline",
   "misc": {
     "articletype": "$articletype",
     "contentid": "$contentid",
     "edition": "$edition",
     "internalid": "$internalid",
     "issue": "$issue",
     "localdate": "$localdate",
     "page": "$page",
     "pdfurl": "$pdfurl",
     "physpart": "$physpart",
     "refarea": "$refarea",
     "srcid": "$srcid",
     "txtid": "$txtid",
     "xupper": "$xupper"
   }
  }
},
{"$out": "remapped" } //Outputting remapped content to "remapped" collection
])
'
// Creating a new explicitly defined index with mapping (named inca)
curl -XPUT 'localhost:9200/inca?pretty' -H 'Content-Type: application/json' -d'
{
    "settings" : {
        "number_of_shards" : 5,
        "number_of_replicas": 0
    },
    "mappings" : {
        "doc": {
            "properties" : {
                "doctype" : { "type" : "keyword" },
                "publication_date" : {"type":"date"},
                "text":{"type":"text",
                          "fields": {
                            "length": {
                              "type":     "token_count",
                              "analyzer": "whitespace"
                            }
                          }},
                "category":{"type":"text"},
                "teaser":{"type":"text",
                          "fields": {
                            "length": {
                              "type":     "token_count",
                              "analyzer": "whitespace"
                            }
                          }},
                "preteaser":{"type":"text",
                          "fields": {
                            "length": {
                              "type":     "token_count",
                              "analyzer": "whitespace"
                            }
                          }},
                "title":{"type":"text",
                          "fields": {
                            "length": {
                              "type":     "token_count",
                              "analyzer": "whitespace"
                            }
                          }},
                "subtitle":{"type":"text",
                          "fields": {
                            "length": {
                              "type":     "token_count",
                              "analyzer": "whitespace"
                            }
                          }},
                "codableBy":{"type":"keyword"},
                "codes":{"type":"object"},
                "reliabilityCodes": {"type": "nested"},
                "byline":{"type":"text"},
                "misc":{"type":"object", "enabled":"false", "dynamic": "false"},
                "country":{"type":"keyword"}
            }
        }
    }
}
'

// Updating the mapping for index "inca"
curl -XPUT 'localhost:9200/inca/_mapping/doc?pretty' -H 'Content-Type: application/json' -d'
{
  "properties" : {
  }
}
'
// Mapping for survey
curl -XPUT 'localhost:9200/surveys?pretty' -H 'Content-Type: application/json' -d'
{
    "settings" : {
        "number_of_shards" : 1,
        "number_of_replicas": 0
    },
    "mappings" : {
        "doc": {
  "properties" : {
    "country": {"type": "keyword"},
    "json": {"type": "text", "index": "false"}
  }
}
}
}
'


//To remove the "codes" variable from all documents in inca
curl -XPOST 'localhost:9200/inca/_update_by_query?pretty' -H 'Content-Type: application/json' -d'
{
  "script": {
    "source": "ctx._source.remove(\"codableBy\")"
  }
}
'

//To set unassigned documents to be codableBy a specific coder

// This requires a two-step process, as update by query updates all documents
// matching the query, and does not allow for a size filter

// So sampling codableBy articles is done by first executing a randomized search
// query, followed by using the ids returned to bulk update those articles with
// the appropriate codableBy value.

curl -XPOST 'localhost:9200/inca/_update_by_query?pretty' -H 'Content-Type: application/json' -d'
{
  "script": {
    "source": "ctx._source.country = \"no\""
  },
  "query": {
          "match_all": {}
      }

}
'


curl -XGET 'localhost:9200/inca/_search?pretty' -H 'Content-Type: application/json' -d'
{
    "_source" : false,
    "from" : 0, "size" : 10,
    "query" : {
        "function_score" : {
          "query": {
          "bool": {
              "must_not": {
                  "exists": {
                      "field": "codableBy"
                  }
              }
          }
      },
  "random_score": { "seed": "42"}
  }
  }
}
'
