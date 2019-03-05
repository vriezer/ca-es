#!/bin/sh
export LC_ALL=en_US.utf8
DOW=$(date +%a)
BASE=/home/2917550/db_backup
DATA=/var/www/ca-es/admin/data
# sudo systemctl stop nginx &&
for c in be dk nl no uk; # Country codes based on ISO3166-1 (but used in lowercase)
do
  if [ -f $BASE/${c}/$DOW.esdump ]; then
    rm $BASE/${c}/$DOW.esdump
  fi
  elasticdump   --input=http://localhost:9200/maml   --output=$BASE/${c}/$DOW.esdump  --type=data   --headers='{"Content-Type": "application/json"}' --searchBody='{"query":{  "bool":{    "filter":[{      "term":{        "country":"'${c}'"        }      },      {"bool":{        "should": [{          "exists": {            "field": "codes"            }          },         {"nested": {             "path": "reliabilityCodes",             "query": {                 "bool": {                     "filter": [                          {                             "exists": {                                 "field": "reliabilityCodes"                             }                         }                     ]                 }             }          }          }          ]        }      }      ]    }   } }' &&

rsync -e 'ssh -p 2200' -avzp $BASE/${c}/$DOW.esdump xbian@84.210.4.235:/media/home/db_backup/${c}
# tr '\n' ',\n' < $BASE/${c}/$DOW.esdump > $DATA/${c}-coded.json &&
# sed -i '1s/^/[\n/; $ s/.$//; $s/$/\n]/'  $DATA/${c}-coded.json &&
# jsonexport $DATA/${c}-coded.json > $DATA/${c}-coded.csv
done
# sudo systemctl start nginx
exit 0

# Change the following to get elasticdump to work with ES 6.x
# path: /usr/lib/node_modules/elasticdump/lib/transports/elasticsearch.js
# var scrollRequest = {
#   'uri': self.base.host + '/_search' + '/scroll?scroll=' + self.parent.options.scrollTime,
#   'method': 'GET',
#   'body':  JSON.stringify({"scroll_id" : self.lastScrollId})
# }

# Change the following in jsonexport to get duplicate output for every coder
# that has coded an intercoder reliability article
# path: /usr/lib/node_modules/jsonexport/bin/jsonexport.js
#.pipe(jsonexport({"fillGaps": true}))

# To restore backups, first write back the master backup, followed by the backup
# containing the coded articles
# To do so, only swap the --input and --output variables, and remove --searchBody

# Use this command for a full-fleged backup of all data for a country
#  elasticdump   --input=http://localhost:9200/maml   --output=/home/2917550/db_backup/no.master.esdump  --type=data   --headers='{"Content-Type": "application/json"}' --searchBody='{"query":{  "bool":{    "filter":[{      "term":{        "country":"no"        }      }]    }   } }'
# 
#
# elasticdump \
#   --input=http://localhost:9200/maml \
#   --type=data \
#   --limit=1000 \
#   --fileSize = 500mb \
#   --output=$ \
#   | pigz --best > /home/2917550/data.json.gz
