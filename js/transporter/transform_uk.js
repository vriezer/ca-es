function transform(msg) {
  // ERRO[3417] Can't unmarshal document (invalid character '"' in literal null (expecting 'u'))  file="da_merged.json"

  data = msg.data; // Saving message data as temporary object
  delete msg.data; // Removing the original data object for total remapping
  msg.data = {}; // Creating a new data object for the update mapping
  msg.data.doctype = data.doctype;
  msg.data.publication_date = data.publication_date;
  msg.data.text = data.text;
  msg.data.category = data.category;
  msg.data.title = data.title;
  msg.data.byline = data.byline;
  msg.data.misc = {
    "suspicious": data.suspicious
  };
  msg.data.country = "uk"; // Setting the required country variable
  msg.ns = "doc"; // Setting namespace to _type "doc" for ES
  delete data; // Cleaning up temporary data variable
  return msg
}
