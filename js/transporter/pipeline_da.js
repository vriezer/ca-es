var source = file({
  "uri": "file://da_merged.json"
})

var sink = elasticsearch({
  "uri": "http://localhost:9200/maml"
  // "timeout": "10s", // defaults to 30s
  // "aws_access_key": "ABCDEF", // used for signing requests to AWS Elasticsearch service
  // "aws_access_secret": "ABCDEF" // used for signing requests to AWS Elasticsearch service
  // "parent_id": "elastic_parent" // defaults to "elastic_parent" parent identifier for Elasticsearch
})
// Set "test" to actual collection to be copied to ES
t.Source("source", source, "/.*/").Transform(goja({"filename":"transform_da.js"})).Save("sink", sink)
